import { createServerFn } from "@tanstack/react-start";
import { getRequestIP, getRequestHeader } from "@tanstack/react-start/server";

export const ROOM_TTL_MINUTES = 10;
const MAX_DEVICES = 2;
const JOIN_WINDOW_SECONDS = 60;
const MAX_JOIN_ATTEMPTS = 20;
const MAX_FAILED_ATTEMPTS = 8;

export type RoomInfo = {
  code: string;
  expiresAt: string;
  deviceCount: number;
  status: string;
};

export type JoinResult =
  | { ok: true; room: RoomInfo; deviceToken: string }
  | { ok: false; reason: "invalid" | "not_found" | "expired" | "full" | "rate_limited" | "error" };

/** Server-issued device credential; proves which device is making a request. */
function newDeviceToken(): string {
  const buf = new Uint8Array(24);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

function isValidCode(code: unknown): code is string {
  return typeof code === "string" && /^[0-9]{4}$/.test(code);
}

/** Cryptographically secure 4-digit code (1000-9999) via rejection sampling. */
function secureRoomCode(): string {
  const buf = new Uint32Array(1);
  const range = 9000;
  const limit = Math.floor(0xffffffff / range) * range;
  let value = 0;
  do {
    crypto.getRandomValues(buf);
    value = buf[0] ?? limit;
  } while (value >= limit);
  return String(1000 + (value % range));
}

function clientKey(): string {
  const ip =
    getRequestIP({ xForwardedFor: true }) ?? getRequestHeader("cf-connecting-ip") ?? "unknown";
  return ip.slice(0, 120);
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const getIceServers = createServerFn({ method: "GET" }).handler(async () => {
  const stun = process.env["STUN_URL"] ?? "stun:stun.l.google.com:19302";
  const servers: RTCIceServer[] = [
    {
      urls: stun
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    },
  ];

  const turnUrl = process.env["TURN_URL"];
  const turnUser = process.env["TURN_USERNAME"];
  const turnCredential = process.env["TURN_CREDENTIAL"];
  if (turnUrl && turnUser && turnCredential) {
    servers.push({
      urls: turnUrl
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      username: turnUser,
      credential: turnCredential,
    });
  }
  return { iceServers: servers, hasTurn: Boolean(turnUrl && turnUser && turnCredential) };
});

export const createRoom = createServerFn({ method: "POST" }).handler(
  async (): Promise<JoinResult> => {
    const db = await admin();
    await db.rpc("cleanup_expired_rooms");

    for (let attempt = 0; attempt < 12; attempt++) {
      const code = secureRoomCode();
      const deviceToken = newDeviceToken();
      const expiresAt = new Date(Date.now() + ROOM_TTL_MINUTES * 60_000).toISOString();
      const { data, error } = await db
        .from("rooms")
        .insert({
          code,
          expires_at: expiresAt,
          status: "waiting",
          device_count: 1,
          host_token: deviceToken,
        })
        .select("code, expires_at, device_count, status")
        .single();

      if (!error && data) {
        return {
          ok: true,
          deviceToken,
          room: {
            code: data.code,
            expiresAt: data.expires_at,
            deviceCount: data.device_count,
            status: data.status,
          },
        };
      }
      if (error && error.code !== "23505") {
        console.error("createRoom failed", error.message);
        return { ok: false, reason: "error" };
      }
    }
    return { ok: false, reason: "error" };
  },
);

export type RoomLookupResult =
  | { ok: true; room: RoomInfo; isHost: boolean; signalingTopic: string }
  | { ok: false; reason: "not_found" | "expired" | "error" };

export const getRoom = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string; deviceToken: string }) => {
    if (!isValidCode(data?.code)) throw new Error("Invalid room code");
    return { code: data.code, deviceToken: String(data.deviceToken ?? "") };
  })
  .handler(async ({ data }): Promise<RoomLookupResult> => {
    const db = await admin();
    if (data.deviceToken.length < 16) return { ok: false, reason: "not_found" };
    const { data: authorized, error: authError } = await db.rpc("device_room_transition", {
      p_code: data.code,
      p_token: data.deviceToken,
      p_action: "reclaim",
    });
    if (authError) return { ok: false, reason: "error" };
    if (!authorized) return { ok: false, reason: "not_found" };
    const { data: room, error } = await db
      .from("rooms")
      .select("code, expires_at, device_count, status, host_token, guest_token")
      .eq("code", data.code)
      .maybeSingle();

    if (error) return { ok: false, reason: "error" };
    if (!room) return { ok: false, reason: "not_found" };
    if (
      !room.host_token ||
      (room.host_token !== data.deviceToken && room.guest_token !== data.deviceToken)
    ) {
      return { ok: false, reason: "not_found" };
    }
    if (new Date(room.expires_at).getTime() < Date.now()) return { ok: false, reason: "expired" };
    // The four-digit code stays convenient pairing, not the signaling secret.
    // Only an authorized device receives this unguessable per-room capability.
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(room.host_token));
    const signalingTopic = `dropcode-${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")}`;
    return {
      ok: true,
      isHost: room.host_token === data.deviceToken,
      signalingTopic,
      room: {
        code: room.code,
        expiresAt: room.expires_at,
        deviceCount: room.device_count,
        status: room.status,
      },
    };
  });

export const joinRoom = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string }) => ({ code: String(data?.code ?? "").trim() }))
  .handler(async ({ data }): Promise<JoinResult> => {
    if (!isValidCode(data.code)) return { ok: false, reason: "invalid" };

    const db = await admin();
    const key = clientKey();
    const since = new Date(Date.now() - JOIN_WINDOW_SECONDS * 1000).toISOString();

    await db
      .from("join_attempts")
      .delete()
      .lt("attempted_at", new Date(Date.now() - 3_600_000).toISOString());
    const [{ count }, { count: failedCount }] = await Promise.all([
      db
        .from("join_attempts")
        .select("id", { count: "exact", head: true })
        .eq("client_key", key)
        .gte("attempted_at", since),
      db
        .from("join_attempts")
        .select("id", { count: "exact", head: true })
        .eq("client_key", key)
        .eq("success", false)
        .gte("attempted_at", since),
    ]);

    if ((count ?? 0) >= MAX_JOIN_ATTEMPTS || (failedCount ?? 0) >= MAX_FAILED_ATTEMPTS) {
      return { ok: false, reason: "rate_limited" };
    }

    const { data: room } = await db
      .from("rooms")
      .select("code, expires_at, device_count, status")
      .eq("code", data.code)
      .maybeSingle();

    if (!room) {
      await db.from("join_attempts").insert({ client_key: key, success: false });
      return { ok: false, reason: "not_found" };
    }
    if (room.status === "closing") {
      // A pending unload-leave: the room is seconds from disappearing, so do
      // not hand out a fresh slot into a doomed room.
      await db.from("join_attempts").insert({ client_key: key, success: false });
      return { ok: false, reason: "not_found" };
    }
    if (new Date(room.expires_at).getTime() < Date.now()) {
      await db.from("join_attempts").insert({ client_key: key, success: false });
      return { ok: false, reason: "expired" };
    }
    if (room.device_count >= MAX_DEVICES) {
      await db.from("join_attempts").insert({ client_key: key, success: false });
      return { ok: false, reason: "full" };
    }

    const deviceToken = newDeviceToken();
    const { data: updated, error: updateError } = await db
      .from("rooms")
      .update({ device_count: room.device_count + 1, status: "paired", guest_token: deviceToken })
      .eq("code", data.code)
      .lt("device_count", MAX_DEVICES)
      .eq("status", "waiting")
      .is("host_pending_at", null)
      .is("guest_pending_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("code, expires_at, device_count, status")
      .maybeSingle();

    if (updateError || !updated) {
      await db.from("join_attempts").insert({ client_key: key, success: false });
      return { ok: false, reason: "full" };
    }

    await db.from("join_attempts").insert({ client_key: key, success: true });
    return {
      ok: true,
      deviceToken,
      room: {
        code: updated.code,
        expiresAt: updated.expires_at,
        deviceCount: updated.device_count,
        status: updated.status,
      },
    };
  });

export const leaveRoom = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string; deviceToken: string }) => ({
    code: String(data?.code ?? "").trim(),
    deviceToken: String(data?.deviceToken ?? ""),
  }))
  .handler(async ({ data }) => {
    const db = await admin();
    const { leaveRoomWithToken } = await import("./rooms.server");
    return leaveRoomWithToken(db, data.code, data.deviceToken);
  });

/**
 * Cancel a pending unload-leave. Called by the room page on load: a browser
 * refresh fires the page-hide leave, then the reloaded page proves its device
 * token here within the grace window, restoring the room to its prior state.
 */
export const reclaimRoom = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string; deviceToken: string }) => ({
    code: String(data?.code ?? "").trim(),
    deviceToken: String(data?.deviceToken ?? ""),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isValidCode(data.code) || data.deviceToken.length < 16) return { ok: false };

    const db = await admin();
    const { data: reclaimed, error } = await db.rpc("device_room_transition", {
      p_code: data.code,
      p_token: data.deviceToken,
      p_action: "reclaim",
    });
    return { ok: !error && reclaimed === true };
  });
