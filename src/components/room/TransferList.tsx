import { Button } from "@/components/Button";
import { formatBytes, formatSpeed } from "@/lib/format";
import type { TransferItem, TransferStatus } from "@/lib/transfer";

const statusLabel: Record<TransferStatus, string> = {
  queued: "Queued",
  connecting: "Connecting",
  sending: "Sending…",
  receiving: "Receiving…",
  completed: "Completed",
  cancelled: "Cancelled",
  failed: "Failed",
};

const statusTone: Record<TransferStatus, string> = {
  queued: "text-muted-foreground",
  connecting: "text-muted-foreground",
  sending: "text-primary",
  receiving: "text-primary",
  completed: "text-success",
  cancelled: "text-warning",
  failed: "text-destructive",
};

function percent(item: TransferItem) {
  if (item.size === 0) return item.status === "completed" ? 100 : 0;
  return Math.min(100, Math.round((item.transferred / item.size) * 100));
}

type Props = {
  transfers: TransferItem[];
  onCancel: (id: string) => void;
  onClearFinished: () => void;
};

export function TransferList({ transfers, onCancel, onClearFinished }: Props) {
  const active = transfers.filter((item) => item.status === "sending" || item.status === "receiving" || item.status === "queued");
  const totalBytes = transfers.reduce((sum, item) => sum + item.size, 0);
  const doneBytes = transfers.reduce((sum, item) => sum + item.transferred, 0);
  const overall = totalBytes > 0 ? Math.min(100, Math.round((doneBytes / totalBytes) * 100)) : 0;
  const finishedCount = transfers.length - active.length;

  return (
    <section className="panel p-5" aria-labelledby="transfers-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="transfers-heading" className="text-base font-semibold">
          Transfers
        </h2>
        {finishedCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearFinished}>
            Clear completed
          </Button>
        )}
      </div>

      {transfers.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nothing transferred yet.</p>
      ) : (
        <>
          {active.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Overall progress</span>
                <span>{overall}%</span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface"
                role="progressbar"
                aria-valuenow={overall}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall transfer progress"
              >
                <div className="h-full rounded-full bg-secondary transition-[width] duration-200" style={{ width: `${overall}%` }} />
              </div>
            </div>
          )}

          <ul className="mt-4 flex flex-col gap-3">
            {transfers.map((item) => {
              const value = percent(item);
              const busy = item.status === "sending" || item.status === "receiving" || item.status === "queued";
              return (
                <li key={item.id} className="rounded-xl border border-border bg-surface/50 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatBytes(item.size)} · {item.direction === "send" ? "Sending" : "Receiving"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.status === "completed" && item.downloadUrl && (
                        <a
                          className="btn-base btn-ghost min-h-9 px-3 text-sm hover:text-foreground"
                          href={item.downloadUrl}
                          download={item.name}
                        >
                          Save
                        </a>
                      )}
                      {busy && (
                        <Button variant="ghost" size="sm" onClick={() => onCancel(item.id)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>

                  <div
                    className="mt-3 h-2 overflow-hidden rounded-full bg-background"
                    role="progressbar"
                    aria-valuenow={value}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${item.name} progress`}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-200 ${
                        item.status === "failed" ? "bg-destructive" : item.status === "completed" ? "bg-success" : "bg-primary"
                      }`}
                      style={{ width: `${value}%` }}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
                    <span className={statusTone[item.status]}>{statusLabel[item.status]}</span>
                    <span className="text-muted-foreground">
                      {value}% · {formatBytes(item.transferred)} of {formatBytes(item.size)}
                      {busy ? ` · ${formatSpeed(item.speed)}` : ""}
                    </span>
                  </div>
                  {item.error && <p className="mt-1 text-xs text-destructive">{item.error}</p>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
