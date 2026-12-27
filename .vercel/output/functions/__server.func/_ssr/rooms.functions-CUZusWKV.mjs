import { a as TSS_SERVER_FUNCTION, l as createServerFn } from "./createServerFn-DDDJMFWM.mjs";
import { n as getRequestIP$1, t as getRequestHeader } from "./request-response-DbOUurvW.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/rooms.functions-CUZusWKV.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var ROOM_TTL_MINUTES = 10;
var MAX_DEVICES = 2;
var JOIN_WINDOW_SECONDS = 60;
var MAX_JOIN_ATTEMPTS = 20;
var MAX_FAILED_ATTEMPTS = 8;
/** Server-issued device credential; proves which device is making a request. */
function newDeviceToken() {
	const buf = /* @__PURE__ */ new Uint8Array(24);
	crypto.getRandomValues(buf);
	return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}
function isValidCode(code) {
	return typeof code === "string" && /^[0-9]{4}$/.test(code);
}
/** Cryptographically secure 4-digit code (1000-9999) via rejection sampling. */
function secureRoomCode() {
	const buf = /* @__PURE__ */ new Uint32Array(1);
	const range = 9e3;
	const limit = Math.floor(4294967295 / range) * range;
	let value = 0;
	do {
		crypto.getRandomValues(buf);
		value = buf[0] ?? limit;
	} while (value >= limit);
	return String(1e3 + value % range);
}
function clientKey() {
	return (getRequestIP$1({ xForwardedFor: true }) ?? getRequestHeader("cf-connecting-ip") ?? "unknown").slice(0, 120);
}
async function admin() {
	const { supabaseAdmin } = await import("./client.server-KzwUIAkW.mjs");
	return supabaseAdmin;
}
var getIceServers_createServerFn_handler = createServerRpc({
	id: "16a906ac443e1b62c9f0dea6b58f0e7a72450464af7076f54e483ac229842c8c",
	name: "getIceServers",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => getIceServers.__executeServer(opts));
var getIceServers = createServerFn({ method: "GET" }).handler(getIceServers_createServerFn_handler, async () => {
	const servers = [{ urls: (process.env["STUN_URL"] ?? "stun:stun.l.google.com:19302").split(",").map((s) => s.trim()).filter(Boolean) }];
	const turnUrl = process.env["TURN_URL"];
	const turnUser = process.env["TURN_USERNAME"];
	const turnCredential = process.env["TURN_CREDENTIAL"];
	if (turnUrl && turnUser && turnCredential) servers.push({
		urls: turnUrl.split(",").map((s) => s.trim()).filter(Boolean),
		username: turnUser,
		credential: turnCredential
	});
	return {
		iceServers: servers,
		hasTurn: Boolean(turnUrl && turnUser && turnCredential)
	};
});
var createRoom_createServerFn_handler = createServerRpc({
	id: "6a56a1959ab0c01348361c8afd3f81642ccaed0e6f7386bdeffc960904161e74",
	name: "createRoom",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => createRoom.__executeServer(opts));
var createRoom = createServerFn({ method: "POST" }).handler(createRoom_createServerFn_handler, async () => {
	const db = await admin();
	await db.rpc("cleanup_expired_rooms");
	for (let attempt = 0; attempt < 12; attempt++) {
		const code = secureRoomCode();
		const deviceToken = newDeviceToken();
		const expiresAt = new Date(Date.now() + ROOM_TTL_MINUTES * 6e4).toISOString();
		const { data, error } = await db.from("rooms").insert({
			code,
			expires_at: expiresAt,
			status: "waiting",
			device_count: 1,
			host_token: deviceToken
		}).select("code, expires_at, device_count, status").single();
		if (!error && data) return {
			ok: true,
			deviceToken,
			room: {
				code: data.code,
				expiresAt: data.expires_at,
				deviceCount: data.device_count,
				status: data.status
			}
		};
		if (error && error.code !== "23505") {
			console.error("createRoom failed", error.message);
			return {
				ok: false,
				reason: "error"
			};
		}
	}
	return {
		ok: false,
		reason: "error"
	};
});
var getRoom_createServerFn_handler = createServerRpc({
	id: "9196ea101134a394afa38dbb21c9c8785975e03e0999ebfa299605ec5a4cffbd",
	name: "getRoom",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => getRoom.__executeServer(opts));
var getRoom = createServerFn({ method: "POST" }).validator((data) => {
	if (!isValidCode(data?.code)) throw new Error("Invalid room code");
	return {
		code: data.code,
		deviceToken: String(data.deviceToken ?? "")
	};
}).handler(getRoom_createServerFn_handler, async ({ data }) => {
	const db = await admin();
	if (data.deviceToken.length < 16) return {
		ok: false,
		reason: "not_found"
	};
	const { data: authorized, error: authError } = await db.rpc("device_room_transition", {
		p_code: data.code,
		p_token: data.deviceToken,
		p_action: "reclaim"
	});
	if (authError) return {
		ok: false,
		reason: "error"
	};
	if (!authorized) return {
		ok: false,
		reason: "not_found"
	};
	const { data: room, error } = await db.from("rooms").select("code, expires_at, device_count, status, host_token, guest_token").eq("code", data.code).maybeSingle();
	if (error) return {
		ok: false,
		reason: "error"
	};
	if (!room) return {
		ok: false,
		reason: "not_found"
	};
	if (!room.host_token || room.host_token !== data.deviceToken && room.guest_token !== data.deviceToken) return {
		ok: false,
		reason: "not_found"
	};
	if (new Date(room.expires_at).getTime() < Date.now()) return {
		ok: false,
		reason: "expired"
	};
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
			status: room.status
		}
	};
});
var joinRoom_createServerFn_handler = createServerRpc({
	id: "b1eaa648fafcba7ac73372187e97f4cb3c08e5c04c0bd53ec434bee5327384db",
	name: "joinRoom",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => joinRoom.__executeServer(opts));
var joinRoom = createServerFn({ method: "POST" }).validator((data) => ({ code: String(data?.code ?? "").trim() })).handler(joinRoom_createServerFn_handler, async ({ data }) => {
	if (!isValidCode(data.code)) return {
		ok: false,
		reason: "invalid"
	};
	const db = await admin();
	const key = clientKey();
	const since = (/* @__PURE__ */ new Date(Date.now() - JOIN_WINDOW_SECONDS * 1e3)).toISOString();
	await db.from("join_attempts").delete().lt("attempted_at", (/* @__PURE__ */ new Date(Date.now() - 36e5)).toISOString());
	const [{ count }, { count: failedCount }] = await Promise.all([db.from("join_attempts").select("id", {
		count: "exact",
		head: true
	}).eq("client_key", key).gte("attempted_at", since), db.from("join_attempts").select("id", {
		count: "exact",
		head: true
	}).eq("client_key", key).eq("success", false).gte("attempted_at", since)]);
	if ((count ?? 0) >= MAX_JOIN_ATTEMPTS || (failedCount ?? 0) >= MAX_FAILED_ATTEMPTS) return {
		ok: false,
		reason: "rate_limited"
	};
	const { data: room } = await db.from("rooms").select("code, expires_at, device_count, status").eq("code", data.code).maybeSingle();
	if (!room) {
		await db.from("join_attempts").insert({
			client_key: key,
			success: false
		});
		return {
			ok: false,
			reason: "not_found"
		};
	}
	if (room.status === "closing") {
		await db.from("join_attempts").insert({
			client_key: key,
			success: false
		});
		return {
			ok: false,
			reason: "not_found"
		};
	}
	if (new Date(room.expires_at).getTime() < Date.now()) {
		await db.from("join_attempts").insert({
			client_key: key,
			success: false
		});
		return {
			ok: false,
			reason: "expired"
		};
	}
	if (room.device_count >= MAX_DEVICES) {
		await db.from("join_attempts").insert({
			client_key: key,
			success: false
		});
		return {
			ok: false,
			reason: "full"
		};
	}
	const deviceToken = newDeviceToken();
	const { data: updated, error: updateError } = await db.from("rooms").update({
		device_count: room.device_count + 1,
		status: "paired",
		guest_token: deviceToken
	}).eq("code", data.code).lt("device_count", MAX_DEVICES).eq("status", "waiting").is("host_pending_at", null).is("guest_pending_at", null).gt("expires_at", (/* @__PURE__ */ new Date()).toISOString()).select("code, expires_at, device_count, status").maybeSingle();
	if (updateError || !updated) {
		await db.from("join_attempts").insert({
			client_key: key,
			success: false
		});
		return {
			ok: false,
			reason: "full"
		};
	}
	await db.from("join_attempts").insert({
		client_key: key,
		success: true
	});
	return {
		ok: true,
		deviceToken,
		room: {
			code: updated.code,
			expiresAt: updated.expires_at,
			deviceCount: updated.device_count,
			status: updated.status
		}
	};
});
var leaveRoom_createServerFn_handler = createServerRpc({
	id: "573aaae5ed954ebedc3dbafa50daf911c6bb786d98ae5d6ef582ddb0351f22cb",
	name: "leaveRoom",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => leaveRoom.__executeServer(opts));
var leaveRoom = createServerFn({ method: "POST" }).validator((data) => ({
	code: String(data?.code ?? "").trim(),
	deviceToken: String(data?.deviceToken ?? "")
})).handler(leaveRoom_createServerFn_handler, async ({ data }) => {
	const db = await admin();
	const { leaveRoomWithToken } = await import("./rooms.server-CI8BYRTm.mjs").then((n) => n.n);
	return leaveRoomWithToken(db, data.code, data.deviceToken);
});
var reclaimRoom_createServerFn_handler = createServerRpc({
	id: "ae729121b9f27652b82107935add0e26ce3dbd1006e853096ce2c8f46e964ef8",
	name: "reclaimRoom",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => reclaimRoom.__executeServer(opts));
var reclaimRoom = createServerFn({ method: "POST" }).validator((data) => ({
	code: String(data?.code ?? "").trim(),
	deviceToken: String(data?.deviceToken ?? "")
})).handler(reclaimRoom_createServerFn_handler, async ({ data }) => {
	if (!isValidCode(data.code) || data.deviceToken.length < 16) return { ok: false };
	const { data: reclaimed, error } = await (await admin()).rpc("device_room_transition", {
		p_code: data.code,
		p_token: data.deviceToken,
		p_action: "reclaim"
	});
	return { ok: !error && reclaimed === true };
});
//#endregion
export { createRoom_createServerFn_handler, getIceServers_createServerFn_handler, getRoom_createServerFn_handler, joinRoom_createServerFn_handler, leaveRoom_createServerFn_handler, reclaimRoom_createServerFn_handler };
