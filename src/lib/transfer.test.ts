import assert from "node:assert/strict";
import { test } from "node:test";
import { createTransferEngine, MAX_FILE_SIZE, type TransferItem } from "./transfer";

class MockDataChannel extends EventTarget {
  binaryType = "arraybuffer";
  bufferedAmountLowThreshold = 0;
  bufferedAmount = 0;
  readyState = "open";
  sent: string[] = [];

  send(data: string | ArrayBuffer) {
    if (typeof data === "string") this.sent.push(data);
  }

  message(data: string | ArrayBuffer) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

function createHarness() {
  const channel = new MockDataChannel();
  const updates: TransferItem[][] = [];
  const errors: string[] = [];
  const engine = createTransferEngine(channel as unknown as RTCDataChannel, {
    onTransfers: (items) => updates.push(items),
    onMessage: () => undefined,
    onError: (message) => errors.push(message),
  });
  return { channel, engine, errors, updates };
}

function latestItem(updates: TransferItem[][], id: string) {
  return updates.at(-1)?.find((item) => item.id === id);
}

function startFile(channel: MockDataChannel, id: string, size: number) {
  channel.message(
    JSON.stringify({
      t: "file-start",
      id,
      name: "sample.bin",
      size,
      mime: "application/octet-stream",
    }),
  );
}

test("rejects incoming files larger than the supported 4 GB limit", () => {
  const { channel, engine, errors, updates } = createHarness();

  startFile(channel, "oversized", MAX_FILE_SIZE + 1);

  assert.equal(latestItem(updates, "oversized")?.status, "failed");
  assert.equal(errors.length, 1);
  assert.deepEqual(
    channel.sent.map((frame) => JSON.parse(frame)),
    [{ t: "cancel", id: "oversized" }],
  );
  engine.dispose();
});

test("rejects binary data that exceeds the declared incoming file size", () => {
  const { channel, engine, errors, updates } = createHarness();

  startFile(channel, "too-many-bytes", 1);
  channel.message(new Uint8Array([1, 2]).buffer);

  assert.equal(latestItem(updates, "too-many-bytes")?.status, "failed");
  assert.equal(errors.length, 1);
  engine.dispose();
});

test("marks a short incoming file as failed instead of completed", () => {
  const { channel, engine, errors, updates } = createHarness();

  startFile(channel, "short-file", 2);
  channel.message(new Uint8Array([1]).buffer);
  channel.message(JSON.stringify({ t: "file-end", id: "short-file" }));

  assert.equal(latestItem(updates, "short-file")?.status, "failed");
  assert.equal(errors.length, 1);
  engine.dispose();
});

test("accepts a complete incoming file with the exact declared byte count", () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const anchor = {
    href: "",
    download: "",
    rel: "",
    click: () => undefined,
    remove: () => undefined,
  };
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => anchor, body: { appendChild: () => undefined } },
  });

  try {
    const { channel, engine, updates } = createHarness();
    startFile(channel, "complete-file", 2);
    channel.message(new Uint8Array([1, 2]).buffer);
    channel.message(JSON.stringify({ t: "file-end", id: "complete-file" }));

    assert.equal(latestItem(updates, "complete-file")?.status, "completed");
    engine.dispose();
  } finally {
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", originalDocument);
    } else {
      Reflect.deleteProperty(globalThis, "document");
    }
  }
});
