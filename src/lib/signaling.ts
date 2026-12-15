import { supabase } from "@/integrations/supabase/standalone";
import type { RealtimeChannel } from "@supabase/supabase-js";

/**
 * Signaling only: SDP offers/answers and ICE candidates.
 * File contents and messages never pass through here.
 */
export type SignalPayload =
  | { kind: "hello"; from: string }
  | { kind: "offer"; from: string; sdp: RTCSessionDescriptionInit }
  | { kind: "answer"; from: string; sdp: RTCSessionDescriptionInit }
  | { kind: "ice"; from: string; candidate: RTCIceCandidateInit }
  | { kind: "bye"; from: string };

export type Signaling = {
  channel: RealtimeChannel;
  send: (payload: SignalPayload) => void;
  close: () => void;
};

export function createSignaling(
  topic: string,
  selfId: string,
  onSignal: (payload: SignalPayload) => void,
  onStatus: (status: "joined" | "error" | "closed") => void,
  onPeerLeave: () => void,
): Signaling {
  const channel = supabase.channel(topic, {
    config: { broadcast: { self: false }, presence: { key: selfId } },
  });

  channel.on("broadcast", { event: "signal" }, ({ payload }) => {
    const signal = payload as SignalPayload;
    if (!signal || signal.from === selfId) return;
    onSignal(signal);
  });

  channel.on("presence", { event: "leave" }, ({ key }) => {
    if (key !== selfId) onPeerLeave();
  });

  channel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      void channel.track({ joinedAt: Date.now() });
      onStatus("joined");
    } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      onStatus("error");
    } else if (status === "CLOSED") {
      onStatus("closed");
    }
  });

  return {
    channel,
    send(payload: SignalPayload) {
      void channel.send({ type: "broadcast", event: "signal", payload });
    },
    close() {
      void supabase.removeChannel(channel);
    },
  };
}
