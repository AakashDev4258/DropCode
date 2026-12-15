import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { leaveRoomWithToken } from "./rooms.server";

describe("device departure authorization", () => {
  test("malformed code never reaches a privileged operation", async () => {
    let calls = 0;
    const db = {
      rpc: async () => {
        calls++;
        return { data: true, error: null };
      },
    };
    assert.deepEqual(await leaveRoomWithToken(db, "123", "a".repeat(48)), { ok: false });
    assert.equal(calls, 0);
  });
  test("unauthorized device cannot announce another device's leave", async () => {
    const db = { rpc: async () => ({ data: false, error: null }) };
    assert.deepEqual(await leaveRoomWithToken(db, "4827", "forged-device-token"), { ok: false });
  });
  test("page hide requests grace rather than freeing the slot", async () => {
    let action = "";
    const db = {
      rpc: async (_: string, args: { p_action: string }) => {
        action = args.p_action;
        return { data: true, error: null };
      },
    };
    assert.deepEqual(await leaveRoomWithToken(db, "4827", "a".repeat(48), { grace: true }), {
      ok: true,
    });
    assert.equal(action, "grace");
  });
  test("failed database departure is not reported as success", async () => {
    const db = { rpc: async () => ({ data: null, error: { message: "unavailable" } }) };
    assert.deepEqual(await leaveRoomWithToken(db, "4827", "a".repeat(48)), { ok: false });
  });
});
