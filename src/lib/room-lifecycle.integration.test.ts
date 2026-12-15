import { test } from "node:test";
import assert from "node:assert/strict";
import { randomInt, randomBytes } from "node:crypto";

// Integration tests use isolated test rooms; no existing room is modified.
const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const enabled = Boolean(url && key);

async function request(path: string, method = "GET", body?: unknown) {
  if (!url || !key) throw new Error("Private test backend configuration is required");
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  if (!key.startsWith("sb_")) headers["Authorization"] = `Bearer ${key}`;
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.ok(response.ok, `Test backend returned ${response.status}`);
  return response.status === 204 ? null : response.json();
}

async function withRoom(check: (code: string, host: string, guest: string) => Promise<void>) {
  const host = randomBytes(24).toString("hex");
  const guest = randomBytes(24).toString("hex");
  let code = "";
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = String(randomInt(1000, 10000));
    if ((await request(`rooms?code=eq.${candidate}`)).length) continue;
    await request("rooms", "POST", {
      code: candidate,
      host_token: host,
      guest_token: guest,
      device_count: 2,
      status: "paired",
      expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
    });
    code = candidate;
    break;
  }
  assert.ok(code, "Allocated an isolated test room");
  try {
    await check(code, host, guest);
  } finally {
    await request(`rooms?code=eq.${code}`, "DELETE");
  }
}

const transition = (code: string, token: string, action: string) =>
  request("rpc/device_room_transition", "POST", { p_code: code, p_token: token, p_action: action });

test(
  "15-second grace accepts fresh reclaim and rejects reclaim older than 15 seconds",
  { skip: !enabled },
  async () => {
    await withRoom(async (code, host) => {
      assert.equal(await transition(code, host, "grace"), true);
      assert.equal(await transition(code, host, "reclaim"), true);
      await request(`rooms?code=eq.${code}`, "PATCH", {
        host_pending_at: new Date(Date.now() - 16_000).toISOString(),
        status: "closing",
      });
      assert.equal(await transition(code, host, "reclaim"), false);
    });
  },
);

test(
  "simultaneous device refreshes preserve both pending slots and restore two-device membership",
  { skip: !enabled },
  async () => {
    await withRoom(async (code, host, guest) => {
      assert.deepEqual(
        await Promise.all([transition(code, host, "grace"), transition(code, guest, "grace")]),
        [true, true],
      );
      const [pending] = await request(`rooms?code=eq.${code}`);
      assert.ok(pending?.host_pending_at && pending.guest_pending_at);
      assert.deepEqual(
        await Promise.all([transition(code, host, "reclaim"), transition(code, guest, "reclaim")]),
        [true, true],
      );
      const [active] = await request(`rooms?code=eq.${code}`);
      assert.equal(active?.device_count, 2);
      assert.equal(active?.status, "paired");
      assert.equal(active?.host_pending_at, null);
      assert.equal(active?.guest_pending_at, null);
    });
  },
);

test(
  "abandoned guest cleanup releases only the guest and preserves an active host",
  { skip: !enabled },
  async () => {
    await withRoom(async (code, _host, guest) => {
      await request(`rooms?code=eq.${code}`, "PATCH", {
        guest_pending_at: new Date(Date.now() - 16_000).toISOString(),
        status: "closing",
      });
      await request("rpc/cleanup_expired_rooms", "POST", {});
      const [active] = await request(`rooms?code=eq.${code}`);
      assert.equal(active?.device_count, 1);
      assert.equal(active?.guest_token, null);
      assert.equal(active?.status, "waiting");
      assert.equal(await transition(code, guest, "leave"), false);
    });
  },
);

test("expired rooms reject their legitimate device credentials", { skip: !enabled }, async () => {
  await withRoom(async (code, host) => {
    await request(`rooms?code=eq.${code}`, "PATCH", {
      expires_at: new Date(Date.now() - 1000).toISOString(),
    });
    assert.equal(await transition(code, host, "reclaim"), false);
  });
});
