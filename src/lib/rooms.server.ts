/**
 * Shared leave-room logic. Authorization: the server-issued device token
 * proves which device is leaving — a client cannot claim a role or free
 * another device.
 *
 * Grace mode is used by the tab-close/page-hide keepalive endpoint: it marks
 * the room "closing" for a short window instead of applying the leave at once,
 * because a browser page-hide cannot distinguish a real tab close from a
 * refresh. The room page re-asserts its token on load (reclaimRoom) to cancel
 * the pending leave; the scheduled cleanup finalizes real closures.
 */
export async function leaveRoomWithToken(
  db: {
    rpc: (
      name: "device_room_transition",
      args: { p_code: string; p_token: string; p_action: string },
    ) => PromiseLike<{ data: boolean | null; error: unknown }>;
  },
  code: string,
  deviceToken: string,
  opts?: { grace?: boolean },
): Promise<{ ok: boolean }> {
  if (!/^[0-9]{4}$/.test(code) || deviceToken.length < 16) return { ok: false };

  // Row locking and credential checks happen together in the database, not
  // in a read-then-write sequence that could free a replacement guest's slot.
  const { data, error } = await db.rpc("device_room_transition", {
    p_code: code,
    p_token: deviceToken,
    p_action: opts?.grace ? "grace" : "leave",
  });
  return { ok: !error && data === true };
}
