import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

import { Button } from "@/components/Button";
import { ConnectionBadge } from "@/components/room/ConnectionBadge";
import { formatClock } from "@/lib/format";
import type { ConnectionState } from "@/hooks/useDropRoom";

type Props = {
  code: string;
  joinUrl: string;
  secondsLeft: number | null;
  state: ConnectionState;
};

export function RoomCodePanel({ code, joinUrl, secondsLeft, state }: Props) {
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  // The QR encodes an absolute URL that only the browser knows, so render it
  // after hydration — the server would otherwise render different QR modules
  // and React would log a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const copy = async (what: "link" | "code") => {
    const text = what === "link" ? joinUrl : code;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="room-code-heading">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h1 id="room-code-heading" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
            Room code
          </h1>
          <p className="code-plate mt-3 px-5 py-4 font-mono text-4xl font-bold tracking-[0.35em] tabular-nums sm:text-5xl">
            {code}
          </p>

          <div className="mt-4">
            <ConnectionBadge state={state} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => void copy("link")}>
              {copied === "link" ? "Link copied" : "Copy link"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void copy("code")}>
              {copied === "code" ? "Code copied" : "Copy code"}
            </Button>
          </div>

          {secondsLeft !== null && (
            <p className="mt-3 text-xs text-muted-foreground">
              {secondsLeft > 0
                ? `Code expires in ${formatClock(secondsLeft)}`
                : "This code has expired — a connected transfer keeps working."}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="rounded-2xl bg-foreground p-3">
            {mounted ? (
              <QRCodeSVG value={joinUrl} size={132} level="M" bgColor="#ffffff" fgColor="#000000" />
            ) : (
              <div aria-hidden className="h-[132px] w-[132px] bg-background" />
            )}
          </div>
          <p className="text-xs text-muted-foreground">Scan to join</p>
        </div>
      </div>
    </section>
  );
}
