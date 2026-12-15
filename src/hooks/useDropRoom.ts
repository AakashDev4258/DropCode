import { useCallback, useEffect, useRef, useState } from "react";

import { createSignaling, type SignalPayload, type Signaling } from "@/lib/signaling";
import {
  createTransferEngine,
  type ChatMessage,
  type TransferEngine,
  type TransferItem,
} from "@/lib/transfer";
import { getIceServers, leaveRoom } from "@/lib/rooms.functions";

export type ConnectionState =
  "preparing" | "waiting" | "connecting" | "connected" | "peer-left" | "failed";

const CONNECT_TIMEOUT_MS = 30_000;
const HELLO_INTERVAL_MS = 2000;

type Options = {
  code: string;
  signalingTopic: string;
  isHost: boolean;
  enabled: boolean;
  deviceToken: string | null;
};

export function useDropRoom({ code, signalingTopic, isHost, enabled, deviceToken }: Options) {
  const [state, setState] = useState<ConnectionState>("preparing");
  const [transfers, setTransfers] = useState<TransferItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [usingRelay, setUsingRelay] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const engineRef = useRef<TransferEngine | null>(null);
  const signalRef = useRef<Signaling | null>(null);
  const selfIdRef = useRef<string>("");
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteReadyRef = useRef(false);
  const offerInFlightRef = useRef(false);
  const connectedRef = useRef(false);
  const restartedRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setInterval>[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => clearInterval(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    if (!enabled || !code || !deviceToken || !signalingTopic) return;
    if (typeof RTCPeerConnection === "undefined") {
      setState("failed");
      setNotice(
        "This browser doesn't support peer-to-peer connections. Try Chrome, Edge, Safari or Firefox.",
      );
      return;
    }

    let cancelled = false;
    selfIdRef.current = crypto.randomUUID();

    const attachChannel = (channel: RTCDataChannel) => {
      const engine = createTransferEngine(channel, {
        onTransfers: (items) => setTransfers(items),
        onMessage: (message) => setMessages((prev) => [...prev, message]),
        onError: (message) => setNotice(message),
      });
      engineRef.current = engine;

      channel.addEventListener("open", () => {
        connectedRef.current = true;
        setState("connected");
        setNotice(null);
      });
      channel.addEventListener("close", () => {
        engine.failAllActive("Connection closed before the transfer finished");
        if (!cancelled && connectedRef.current) setState("peer-left");
      });
      channel.addEventListener("error", () => {
        engine.failAllActive("Data channel error");
      });
    };

    const start = async () => {
      let iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
      try {
        const config = await getIceServers();
        if (config.iceServers.length > 0) iceServers = config.iceServers;
      } catch {
        // Fall back to the default STUN server.
      }
      if (cancelled) return;

      const pc = new RTCPeerConnection({ iceServers, iceCandidatePoolSize: 4 });
      pcRef.current = pc;

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          signalRef.current?.send({
            kind: "ice",
            from: selfIdRef.current,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === "failed") {
          if (!restartedRef.current) {
            restartedRef.current = true;
            try {
              pc.restartIce();
            } catch {
              /* older browsers */
            }
            setNotice("Network changed — reconnecting…");
          } else {
            setState("failed");
            setNotice(
              "Unable to establish a peer connection. Please try again or check your network.",
            );
          }
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          void pc
            .getStats()
            .then((stats) => {
              stats.forEach((report) => {
                if (report.type === "candidate-pair" && report.state === "succeeded") {
                  const local = stats.get(report.localCandidateId);
                  if (local?.candidateType === "relay") setUsingRelay(true);
                }
              });
            })
            .catch(() => undefined);
        }
        if (pc.connectionState === "failed") {
          setState("failed");
          setNotice(
            "Unable to establish a peer connection. Please try again or check your network.",
          );
        }
        if (pc.connectionState === "disconnected" && connectedRef.current) {
          setNotice("Peer connection interrupted — trying to recover…");
        }
      };

      pc.ondatachannel = (event) => attachChannel(event.channel);

      if (isHost) {
        attachChannel(pc.createDataChannel("dropcode", { ordered: true }));
      }

      const flushIce = async () => {
        const queued = pendingIceRef.current;
        pendingIceRef.current = [];
        for (const candidate of queued) {
          try {
            await pc.addIceCandidate(candidate);
          } catch {
            /* stale candidate */
          }
        }
      };

      const makeOffer = async () => {
        if (offerInFlightRef.current || connectedRef.current) return;
        offerInFlightRef.current = true;
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          signalRef.current?.send({ kind: "offer", from: selfIdRef.current, sdp: offer });
        } catch {
          setState("failed");
          setNotice("Couldn't start the connection. Please try again.");
        } finally {
          offerInFlightRef.current = false;
        }
      };

      const handleSignal = async (signal: SignalPayload) => {
        try {
          switch (signal.kind) {
            case "hello":
              if (isHost && !connectedRef.current) {
                setState((prev) => (prev === "connected" ? prev : "connecting"));
                await makeOffer();
              }
              break;
            case "offer": {
              if (isHost) return;
              setState((prev) => (prev === "connected" ? prev : "connecting"));
              await pc.setRemoteDescription(signal.sdp);
              remoteReadyRef.current = true;
              await flushIce();
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              signalRef.current?.send({ kind: "answer", from: selfIdRef.current, sdp: answer });
              break;
            }
            case "answer": {
              if (!isHost) return;
              if (pc.signalingState !== "have-local-offer") return;
              await pc.setRemoteDescription(signal.sdp);
              remoteReadyRef.current = true;
              await flushIce();
              break;
            }
            case "ice": {
              if (!remoteReadyRef.current) {
                pendingIceRef.current.push(signal.candidate);
                return;
              }
              await pc.addIceCandidate(signal.candidate);
              break;
            }
            case "bye": {
              engineRef.current?.failAllActive("The other device left");
              setState("peer-left");
              break;
            }
          }
        } catch {
          setNotice("Connection handshake problem — retrying…");
        }
      };

      const signaling = createSignaling(
        signalingTopic,
        selfIdRef.current,
        (signal) => void handleSignal(signal),
        (status) => {
          if (status === "error") {
            setState("failed");
            setNotice("Lost contact with the pairing service. Check your network and try again.");
          }
          if (status === "joined" && !connectedRef.current) {
            setState((prev) => (prev === "connected" ? prev : isHost ? "waiting" : "connecting"));
            signaling.send({ kind: "hello", from: selfIdRef.current });
          }
        },
        () => {
          if (connectedRef.current) {
            engineRef.current?.failAllActive("The other device left");
            setState("peer-left");
          }
        },
      );
      signalRef.current = signaling;

      if (!isHost) {
        const helloTimer = setInterval(() => {
          if (connectedRef.current) {
            clearInterval(helloTimer);
            return;
          }
          signaling.send({ kind: "hello", from: selfIdRef.current });
        }, HELLO_INTERVAL_MS);
        timersRef.current.push(helloTimer);

        const timeout = setTimeout(() => {
          if (!connectedRef.current && !cancelled) {
            setState("failed");
            setNotice(
              "Unable to establish a peer connection. Please try again or check your network.",
            );
          }
        }, CONNECT_TIMEOUT_MS);
        timersRef.current.push(timeout as unknown as ReturnType<typeof setInterval>);
      } else {
        setState((prev) => (prev === "connected" ? prev : "waiting"));
      }
    };

    void start();

    const handleUnload = () => {
      signalRef.current?.send({ kind: "bye", from: selfIdRef.current });
      // Tab close: a server-function call would be aborted mid-flight, so use
      // a keepalive fetch to the leave endpoint (authorized by device token).
      if (deviceToken) {
        void fetch("/api/public/leave", {
          method: "POST",
          headers: { "content-type": "application/json" },
          // Grace mode: a page-hide can be a refresh, not a close, so the room
          // is only marked "closing"; the room page re-asserts the token on
          // load to cancel it.
          body: JSON.stringify({ code, deviceToken, grace: true }),
          keepalive: true,
        }).catch(() => undefined);
      }
    };
    window.addEventListener("pagehide", handleUnload);

    return () => {
      cancelled = true;
      clearTimers();
      window.removeEventListener("pagehide", handleUnload);
      signalRef.current?.send({ kind: "bye", from: selfIdRef.current });
      signalRef.current?.close();
      signalRef.current = null;
      engineRef.current?.dispose();
      engineRef.current = null;
      pcRef.current?.close();
      pcRef.current = null;
      connectedRef.current = false;
      if (deviceToken) {
        void leaveRoom({ data: { code, deviceToken } }).catch(() => undefined);
      }
    };
  }, [code, signalingTopic, isHost, enabled, deviceToken, clearTimers]);

  const sendFiles = useCallback((files: File[]) => {
    if (!engineRef.current) {
      setNotice("Wait until the other device is connected.");
      return;
    }
    engineRef.current.addFiles(files);
  }, []);

  const sendText = useCallback((body: string) => {
    if (!engineRef.current) {
      setNotice("Wait until the other device is connected.");
      return false;
    }
    return engineRef.current.sendText(body);
  }, []);

  const cancelTransfer = useCallback((id: string) => engineRef.current?.cancel(id), []);
  const clearFinished = useCallback(() => engineRef.current?.clearFinished(), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    state,
    transfers,
    messages,
    notice,
    usingRelay,
    sendFiles,
    sendText,
    cancelTransfer,
    clearFinished,
    dismissNotice,
  };
}
