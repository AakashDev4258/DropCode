import type { ConnectionState } from "@/hooks/useDropRoom";

const copy: Record<ConnectionState, { label: string; tone: string }> = {
  preparing: { label: "Preparing…", tone: "bg-muted text-muted-foreground" },
  waiting: { label: "Waiting for another device…", tone: "bg-muted text-muted-foreground" },
  connecting: { label: "Connecting…", tone: "bg-warning/15 text-warning" },
  connected: { label: "Connected — peer to peer", tone: "bg-success/15 text-success" },
  "peer-left": { label: "The other device left", tone: "bg-warning/15 text-warning" },
  failed: { label: "Connection failed", tone: "bg-destructive/15 text-destructive" },
};

export function ConnectionBadge({ state }: { state: ConnectionState }) {
  const { label, tone } = copy[state];
  const pulsing = state === "waiting" || state === "connecting" || state === "preparing";

  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${tone}`}
      role="status"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full bg-current ${pulsing ? "animate-pulse" : ""}`}
      />
      {label}
    </p>
  );
}
