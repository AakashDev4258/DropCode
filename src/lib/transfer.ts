/**
 * WebRTC DataChannel transfer engine.
 * Files are chunked and streamed directly peer-to-peer with backpressure.
 * Nothing here ever touches a server.
 */

export const CHUNK_SIZE = 64 * 1024; // 64 KB
const BUFFER_HIGH = 8 * 1024 * 1024; // pause sending above 8 MB buffered
const BUFFER_LOW = 1 * 1024 * 1024; // resume below 1 MB buffered
const PROGRESS_INTERVAL = 140; // ms between UI updates
const MAX_TRANSFER_ID_LENGTH = 128;
const MAX_FILE_NAME_LENGTH = 1024;
const MAX_MIME_LENGTH = 256;
export const MAX_FILE_SIZE = 4 * 1024 * 1024 * 1024; // 4 GB safety limit

export type TransferStatus =
  | "queued"
  | "connecting"
  | "sending"
  | "receiving"
  | "completed"
  | "cancelled"
  | "failed";

export type TransferItem = {
  id: string;
  name: string;
  size: number;
  mime: string;
  direction: "send" | "receive";
  status: TransferStatus;
  transferred: number;
  speed: number;
  error?: string;
  downloadUrl?: string;
};

export type ChatMessage = {
  id: string;
  body: string;
  mine: boolean;
  at: number;
};

type Control =
  | { t: "text"; id: string; body: string }
  | { t: "file-start"; id: string; name: string; size: number; mime: string }
  | { t: "file-end"; id: string }
  | { t: "cancel"; id: string };

type Handlers = {
  onTransfers: (items: TransferItem[]) => void;
  onMessage: (message: ChatMessage) => void;
  onError: (message: string) => void;
};

function newId(): string {
  return crypto.randomUUID();
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createTransferEngine(channel: RTCDataChannel, handlers: Handlers) {
  channel.binaryType = "arraybuffer";
  channel.bufferedAmountLowThreshold = BUFFER_LOW;

  const items = new Map<string, TransferItem>();
  const order: string[] = [];
  const queue: { id: string; file: File }[] = [];
  const cancelled = new Set<string>();

  let pumping = false;
  let disposed = false;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let incoming: {
    id: string;
    chunks: Uint8Array<ArrayBuffer>[];
    received: number;
    expectedSize: number;
    lastTick: number;
    lastBytes: number;
  } | null = null;

  function snapshot(): TransferItem[] {
    return order.map((id) => items.get(id)!).filter(Boolean).map((item) => ({ ...item }));
  }

  function emit(force = false) {
    if (disposed) return;
    if (force) {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      handlers.onTransfers(snapshot());
      return;
    }
    if (flushTimer) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      handlers.onTransfers(snapshot());
    }, PROGRESS_INTERVAL);
  }

  function put(item: TransferItem) {
    if (!items.has(item.id)) order.push(item.id);
    items.set(item.id, item);
  }

  function patch(id: string, changes: Partial<TransferItem>) {
    const current = items.get(id);
    if (!current) return;
    items.set(id, { ...current, ...changes });
  }

  function send(control: Control) {
    if (channel.readyState !== "open") throw new Error("Connection is not open");
    channel.send(JSON.stringify(control));
  }

  function failIncoming(id: string, reason: string) {
    const active = incoming?.id === id ? incoming : null;
    if (active) incoming = null;
    const item = items.get(id);
    if (item) {
      patch(id, {
        status: "failed",
        transferred: active?.received ?? item.transferred,
        speed: 0,
        error: reason,
      });
    }
    try {
      send({ t: "cancel", id });
    } catch {
      /* peer already gone */
    }
    handlers.onError(reason);
    emit(true);
  }

  function failFileStart(control: Extract<Control, { t: "file-start" }>, reason: string) {
    const id = typeof control.id === "string" ? control.id : "";
    if (id.length > 0 && id.length <= MAX_TRANSFER_ID_LENGTH) {
      if (items.has(id)) {
        if (incoming?.id === id) {
          failIncoming(id, reason);
          return;
        }
        try {
          send({ t: "cancel", id });
        } catch {
          /* peer already gone */
        }
        handlers.onError(reason);
        emit(true);
        return;
      }
      const size =
        typeof control.size === "number" && Number.isSafeInteger(control.size) && control.size >= 0
          ? Math.min(control.size, MAX_FILE_SIZE)
          : 0;
      put({
        id,
        name: typeof control.name === "string" ? control.name.slice(0, MAX_FILE_NAME_LENGTH) : "Incoming file",
        size,
        mime: typeof control.mime === "string" ? control.mime.slice(0, MAX_MIME_LENGTH) : "application/octet-stream",
        direction: "receive",
        status: "failed",
        transferred: 0,
        speed: 0,
        error: reason,
      });
      try {
        send({ t: "cancel", id });
      } catch {
        /* peer already gone */
      }
    }
    handlers.onError(reason);
    emit(true);
  }

  function isValidFileStart(control: Extract<Control, { t: "file-start" }>): boolean {
    return (
      typeof control.id === "string" &&
      control.id.length > 0 &&
      control.id.length <= MAX_TRANSFER_ID_LENGTH &&
      typeof control.name === "string" &&
      control.name.length <= MAX_FILE_NAME_LENGTH &&
      typeof control.mime === "string" &&
      control.mime.length <= MAX_MIME_LENGTH &&
      Number.isSafeInteger(control.size) &&
      control.size >= 0 &&
      control.size <= MAX_FILE_SIZE
    );
  }

  async function drainBuffer() {
    if (channel.bufferedAmount <= BUFFER_HIGH) return;
    await new Promise<void>((resolve) => {
      const done = () => {
        channel.removeEventListener("bufferedamountlow", done);
        resolve();
      };
      channel.addEventListener("bufferedamountlow", done, { once: true });
      // Safety net in case the event is missed.
      setTimeout(done, 3000);
    });
  }

  async function sendFile(id: string, file: File) {
    patch(id, { status: "sending", transferred: 0, speed: 0 });
    emit(true);
    send({ t: "file-start", id, name: file.name, size: file.size, mime: file.type || "application/octet-stream" });

    let offset = 0;
    let lastTick = performance.now();
    let lastBytes = 0;

    while (offset < file.size) {
      if (cancelled.has(id)) {
        send({ t: "cancel", id });
        patch(id, { status: "cancelled", speed: 0 });
        emit(true);
        return;
      }
      if (channel.readyState !== "open") throw new Error("Connection lost");

      const slice = file.slice(offset, Math.min(offset + CHUNK_SIZE, file.size));
      const buffer = await slice.arrayBuffer();
      await drainBuffer();
      if (channel.readyState !== "open") throw new Error("Connection lost");
      channel.send(buffer);
      offset += buffer.byteLength;

      const now = performance.now();
      if (now - lastTick >= PROGRESS_INTERVAL || offset >= file.size) {
        const speed = ((offset - lastBytes) * 1000) / Math.max(1, now - lastTick);
        lastTick = now;
        lastBytes = offset;
        patch(id, { transferred: offset, speed });
        emit();
      }
    }

    send({ t: "file-end", id });
    patch(id, { status: "completed", transferred: file.size, speed: 0 });
    emit(true);
  }

  async function pump() {
    if (pumping) return;
    pumping = true;
    try {
      while (queue.length > 0 && !disposed) {
        const job = queue.shift()!;
        if (cancelled.has(job.id)) {
          patch(job.id, { status: "cancelled" });
          emit(true);
          continue;
        }
        try {
          await sendFile(job.id, job.file);
        } catch (error) {
          patch(job.id, {
            status: "failed",
            speed: 0,
            error: error instanceof Error ? error.message : "Transfer failed",
          });
          emit(true);
          handlers.onError(`Couldn't send ${job.file.name}. ${error instanceof Error ? error.message : ""}`.trim());
        }
        await wait(0);
      }
    } finally {
      pumping = false;
    }
  }

  function handleControl(control: Control) {
    switch (control.t) {
      case "text":
        handlers.onMessage({ id: control.id, body: control.body, mine: false, at: Date.now() });
        break;
      case "file-start": {
        if (!isValidFileStart(control)) {
          failFileStart(control, "The other device sent invalid file details.");
          break;
        }
        if (incoming) {
          failIncoming(incoming.id, "A new file started before the previous transfer finished.");
        }
        if (items.has(control.id)) {
          failFileStart(control, "The other device reused a file transfer ID.");
          break;
        }
        put({
          id: control.id,
          name: control.name,
          size: control.size,
          mime: control.mime,
          direction: "receive",
          status: "receiving",
          transferred: 0,
          speed: 0,
        });
        incoming = {
          id: control.id,
          chunks: [],
          received: 0,
          expectedSize: control.size,
          lastTick: performance.now(),
          lastBytes: 0,
        };
        emit(true);
        break;
      }
      case "file-end": {
        if (!incoming || incoming.id !== control.id) return;
        if (incoming.received !== incoming.expectedSize) {
          failIncoming(control.id, "The received file was incomplete and could not be verified.");
          return;
        }
        const item = items.get(control.id);
        const blob = new Blob(incoming.chunks, { type: item?.mime || "application/octet-stream" });
        const url = URL.createObjectURL(blob);
        patch(control.id, {
          status: "completed",
          transferred: incoming.received,
          speed: 0,
          downloadUrl: url,
        });
        incoming = null;
        emit(true);
        if (item) triggerDownload(url, item.name);
        break;
      }
      case "cancel": {
        if (incoming && incoming.id === control.id) incoming = null;
        const existing = items.get(control.id);
        if (existing && existing.status !== "completed") {
          const changes: Partial<TransferItem> = { status: "cancelled", speed: 0 };
          if (existing.direction === "receive") changes.error = "Cancelled by sender — file is incomplete";
          patch(control.id, changes);
        }
        cancelled.add(control.id);
        emit(true);
        break;
      }
    }
  }

  function onChannelMessage(event: MessageEvent) {
    if (typeof event.data === "string") {
      try {
        handleControl(JSON.parse(event.data) as Control);
      } catch {
        // Ignore malformed control frames.
      }
      return;
    }
    if (!incoming) return;
    if (!(event.data instanceof ArrayBuffer)) {
      failIncoming(incoming.id, "The other device sent invalid file data.");
      return;
    }
    if (event.data.byteLength > incoming.expectedSize - incoming.received) {
      failIncoming(incoming.id, "The other device sent more file data than it declared.");
      return;
    }
    const chunk: Uint8Array<ArrayBuffer> = new Uint8Array(event.data as ArrayBuffer).slice();
    incoming.chunks.push(chunk);
    incoming.received += chunk.byteLength;

    const now = performance.now();
    if (now - incoming.lastTick >= PROGRESS_INTERVAL) {
      const speed = ((incoming.received - incoming.lastBytes) * 1000) / Math.max(1, now - incoming.lastTick);
      incoming.lastTick = now;
      incoming.lastBytes = incoming.received;
      patch(incoming.id, { transferred: incoming.received, speed });
      emit();
    }
  }

  channel.addEventListener("message", onChannelMessage);

  return {
    addFiles(files: File[]) {
      let added = 0;
      for (const file of files) {
        if (file.size > MAX_FILE_SIZE) {
          handlers.onError(`${file.name} is too large (limit 4 GB).`);
          continue;
        }
        const id = newId();
        put({
          id,
          name: file.name,
          size: file.size,
          mime: file.type || "application/octet-stream",
          direction: "send",
          status: "queued",
          transferred: 0,
          speed: 0,
        });
        queue.push({ id, file });
        added++;
      }
      if (added > 0) {
        emit(true);
        void pump();
      }
    },
    sendText(body: string) {
      const trimmed = body.trim();
      if (!trimmed) return false;
      try {
        const id = newId();
        send({ t: "text", id, body: trimmed.slice(0, 20_000) });
        handlers.onMessage({ id, body: trimmed.slice(0, 20_000), mine: true, at: Date.now() });
        return true;
      } catch {
        handlers.onError("Message not sent — the connection is closed.");
        return false;
      }
    },
    cancel(id: string) {
      const item = items.get(id);
      if (!item || item.status === "completed") return;
      cancelled.add(id);
      if (item.direction === "receive") {
        if (incoming && incoming.id === id) incoming = null;
        try {
          send({ t: "cancel", id });
        } catch {
          /* peer already gone */
        }
        patch(id, { status: "cancelled", speed: 0, error: "Cancelled — file is incomplete" });
        emit(true);
        return;
      }
      if (item.status === "queued") {
        patch(id, { status: "cancelled", speed: 0 });
        emit(true);
      }
      // An in-flight send stops on the next chunk boundary.
    },
    clearFinished() {
      for (const id of [...order]) {
        const item = items.get(id);
        if (!item) continue;
        if (item.status === "completed" || item.status === "cancelled" || item.status === "failed") {
          if (item.downloadUrl) URL.revokeObjectURL(item.downloadUrl);
          items.delete(id);
          order.splice(order.indexOf(id), 1);
        }
      }
      emit(true);
    },
    failAllActive(reason: string) {
      for (const id of order) {
        const item = items.get(id);
        if (!item) continue;
        if (item.status === "sending" || item.status === "receiving" || item.status === "queued") {
          patch(id, { status: "failed", speed: 0, error: reason });
        }
      }
      queue.length = 0;
      incoming = null;
      emit(true);
    },
    dispose() {
      disposed = true;
      channel.removeEventListener("message", onChannelMessage);
      if (flushTimer) clearTimeout(flushTimer);
      for (const item of items.values()) {
        if (item.downloadUrl) URL.revokeObjectURL(item.downloadUrl);
      }
      items.clear();
      order.length = 0;
      queue.length = 0;
    },
  };
}

export type TransferEngine = ReturnType<typeof createTransferEngine>;

function triggerDownload(url: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
