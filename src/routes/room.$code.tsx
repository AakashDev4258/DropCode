import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/Button";
import { Footer } from "@/components/Footer";
import { Wordmark } from "@/components/Wordmark";
import { FileDropZone } from "@/components/room/FileDropZone";
import { RoomCodePanel } from "@/components/room/RoomCodePanel";
import { TextShare } from "@/components/room/TextShare";
import { TransferList } from "@/components/room/TransferList";
import { useDropRoom } from "@/hooks/useDropRoom";
import { getRoom } from "@/lib/rooms.functions";

const title = "DropCode room — pair and transfer";
const description =
  "Share the 4-digit code or QR with the second device, then send files and text directly between the two browsers.";

export const Route = createFileRoute("/room/$code")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    host: search["host"] === true || search["host"] === "true",
  }),
  component: RoomPage,
});

type RoomCheck =
  | { status: "checking" }
  | { status: "ok"; expiresAt: string; isHost: boolean; signalingTopic: string }
  | { status: "gone"; reason: string };

const goneCopy: Record<string, string> = {
  not_found: "This room no longer exists.",
  expired: "This room has expired.",
  invalid: "That room code isn't valid.",
  error: "We couldn't load this room.",
  full: "This room already has two devices.",
  rate_limited: "Too many attempts — please wait a moment.",
};

function RoomPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();

  const [check, setCheck] = useState<RoomCheck>({ status: "checking" });
  const [now, setNow] = useState(() => Date.now());
  const [deviceToken, setDeviceToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem(`dropcode-token-${code}`);
    setDeviceToken(token);
    if (!token) {
      setCheck({ status: "gone", reason: "not_found" });
      return;
    }
    getRoom({ data: { code, deviceToken: token } })
      .then((result) => {
        if (!active) return;
        setCheck(
          result.ok
            ? {
                status: "ok",
                expiresAt: result.room.expiresAt,
                isHost: result.isHost,
                signalingTopic: result.signalingTopic,
              }
            : { status: "gone", reason: result.reason },
        );
      })
      .catch(() => active && setCheck({ status: "gone", reason: "error" }));
    return () => {
      active = false;
    };
  }, [code]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Authorization, deadline-checked reclaim, and role selection complete before
  // opening signaling; a URL's host flag is never trusted as device identity.
  const room = useDropRoom({
    code,
    isHost: check.status === "ok" && check.isHost,
    signalingTopic: check.status === "ok" ? check.signalingTopic : "",
    enabled: check.status === "ok",
    deviceToken,
  });

  const joinUrl = useMemo(() => {
    if (typeof window === "undefined") return `/?join=${code}`;
    return `${window.location.origin}/?join=${code}`;
  }, [code]);

  const secondsLeft =
    check.status === "ok" ? Math.floor((new Date(check.expiresAt).getTime() - now) / 1000) : null;
  const transfersDisabled = room.state !== "connected";

  if (check.status === "gone") {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="px-5 py-6">
          <Wordmark />
        </header>
        <main className="flex flex-1 items-center justify-center px-5">
          <div className="panel w-full max-w-md p-6 text-center">
            <h1 className="text-xl font-semibold">{goneCopy[check.reason] ?? goneCopy["error"]}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Rooms last 10 minutes and hold two devices.
            </p>
            <Button className="mt-6" onClick={() => void navigate({ to: "/" })}>
              Start a new room
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-5 py-6">
        <Wordmark />
        <Link to="/" className="btn-base btn-ghost min-h-9 px-3 text-sm hover:text-foreground">
          Leave room
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-10">
        <div className="flex flex-col gap-4">
          <RoomCodePanel
            code={code}
            joinUrl={joinUrl}
            secondsLeft={secondsLeft}
            state={room.state}
          />

          {room.notice && (
            <div
              className="flex items-start justify-between gap-3 rounded-xl border border-border bg-warning/10 px-4 py-3 text-sm text-warning"
              role="alert"
            >
              <p>{room.notice}</p>
              <button
                type="button"
                onClick={room.dismissNotice}
                className="shrink-0 rounded-md text-xs underline"
                aria-label="Dismiss message"
              >
                Dismiss
              </button>
            </div>
          )}

          {room.state === "failed" && (
            <div className="panel p-5">
              <h2 className="text-base font-semibold">Connection couldn't be established</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Some networks block direct device-to-device connections. Try again, switch both
                devices to the same Wi-Fi, or use mobile data.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => window.location.reload()}>Try again</Button>
                <Button variant="secondary" onClick={() => void navigate({ to: "/" })}>
                  New room
                </Button>
              </div>
            </div>
          )}

          {room.state === "peer-left" && (
            <div className="panel p-5">
              <h2 className="text-base font-semibold">The other device disconnected</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Completed files are still available below. Start a new room to reconnect.
              </p>
              <Button className="mt-4" onClick={() => void navigate({ to: "/" })}>
                New room
              </Button>
            </div>
          )}

          {room.usingRelay && (
            <p className="text-xs text-muted-foreground">
              Direct connection wasn't possible, so traffic is going through a relay server.
            </p>
          )}

          <TextShare messages={room.messages} disabled={transfersDisabled} onSend={room.sendText} />
          <FileDropZone disabled={transfersDisabled} onFiles={room.sendFiles} />
          <TransferList
            transfers={room.transfers}
            onCancel={room.cancelTransfer}
            onClearFinished={room.clearFinished}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
