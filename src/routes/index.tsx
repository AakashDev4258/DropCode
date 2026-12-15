import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/Button";
import { Footer } from "@/components/Footer";
import { Wordmark } from "@/components/Wordmark";
import { createRoom, joinRoom } from "@/lib/rooms.functions";

const title = "DropCode — Share files directly between devices";
const description =
  "Create a room, pair two devices with a 4-digit code or QR, then send files and text peer-to-peer. No login, no cloud upload.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { join?: string } => {
    const raw = search["join"];
    if (typeof raw !== "string" && typeof raw !== "number") return {};
    const digits = String(raw).replace(/\D/g, "").slice(0, 4);
    return digits ? { join: digits } : {};
  },
  component: Home,
});

const failureCopy: Record<string, string> = {
  invalid: "Enter the 4-digit code shown on the other device.",
  not_found: "No room with that code. Check the digits and try again.",
  expired: "That room has expired. Ask the other device to create a new one.",
  full: "That room already has two devices connected.",
  rate_limited: "Too many attempts. Wait a minute and try again.",
  error: "Something went wrong. Please try again.",
};

function Home() {
  const navigate = useNavigate();
  const { join } = Route.useSearch();
  const [code, setCode] = useState(join ?? "");
  const [mode, setMode] = useState<"idle" | "join">(join ? "join" : "idle");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (join) {
      setCode(join);
      setMode("join");
    }
  }, [join]);

  const handleCreate = async () => {
    setBusy("create");
    setError(null);
    try {
      const result = await createRoom();
      if (!result.ok) {
        setError(failureCopy[result.reason] ?? failureCopy["error"]!);
        return;
      }
      sessionStorage.setItem(`dropcode-token-${result.room.code}`, result.deviceToken);
      await navigate({ to: "/room/$code", params: { code: result.room.code }, search: { host: true } });
    } catch {
      setError("Couldn't reach the service. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async () => {
    if (!/^[0-9]{4}$/.test(code)) {
      setError(failureCopy["invalid"]!);
      return;
    }
    setBusy("join");
    setError(null);
    try {
      const result = await joinRoom({ data: { code } });
      if (!result.ok) {
        setError(failureCopy[result.reason] ?? failureCopy["error"]!);
        return;
      }
      sessionStorage.setItem(`dropcode-token-${result.room.code}`, result.deviceToken);
      await navigate({ to: "/room/$code", params: { code: result.room.code }, search: { host: false } });
    } catch {
      setError("Couldn't reach the service. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-5 py-6">
        <Wordmark asLink={false} />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-10">
        <div className="w-full max-w-md">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">
            <span className="text-foreground">DROP</span>
            <span className="text-primary">Code</span>
          </h1>
          <p className="mt-3 text-lg text-foreground/90">Share files directly between devices.</p>
          <p className="mt-2 text-sm text-muted-foreground">No login • No cloud upload • Peer-to-peer</p>

          <div className="panel mt-8 p-5 sm:p-6">
            {mode === "idle" ? (
              <div className="flex flex-col gap-3">
                <Button size="lg" onClick={() => void handleCreate()} disabled={busy !== null}>
                  {busy === "create" ? "Creating room…" : "Create Room"}
                </Button>
                <Button size="lg" variant="secondary" onClick={() => setMode("join")} disabled={busy !== null}>
                  Join Room
                </Button>
              </div>
            ) : (
              <form
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleJoin();
                }}
              >
                <label htmlFor="room-code" className="text-sm font-medium">
                  Room code
                </label>
                <input
                  id="room-code"
                  className="field text-center font-mono text-2xl tracking-[0.4em] tabular-nums"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={4}
                  placeholder="0000"
                  autoFocus
                  value={code}
                  onChange={(event) => {
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 4));
                    setError(null);
                  }}
                />
                <Button size="lg" type="submit" disabled={busy !== null || code.length !== 4}>
                  {busy === "join" ? "Joining…" : "Join Room"}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setMode("idle");
                    setError(null);
                  }}
                  disabled={busy !== null}
                >
                  Back
                </Button>
              </form>
            )}

            {error && (
              <p className="mt-4 rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>

          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Rooms last 10 minutes and hold two devices. The 4-digit code is for easy pairing — it is not strong
            authentication, so only share it with the person next to you.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
