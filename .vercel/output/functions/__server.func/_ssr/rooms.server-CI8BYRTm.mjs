//#region node_modules/.nitro/vite/services/ssr/assets/rooms.server-CI8BYRTm.js
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var rooms_server_exports = /* @__PURE__ */ __exportAll({ leaveRoomWithToken: () => leaveRoomWithToken });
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
async function leaveRoomWithToken(db, code, deviceToken, opts) {
	if (!/^[0-9]{4}$/.test(code) || deviceToken.length < 16) return { ok: false };
	const { data, error } = await db.rpc("device_room_transition", {
		p_code: code,
		p_token: deviceToken,
		p_action: opts?.grace ? "grace" : "leave"
	});
	return { ok: !error && data === true };
}
//#endregion
export { rooms_server_exports as n, leaveRoomWithToken as t };
