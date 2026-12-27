import { r as __toESM } from "../_runtime.mjs";
import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { b as useNavigate, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Route } from "./room._code-FWPyepWI.mjs";
import { a as getIceServers, c as leaveRoom, n as Footer, o as getRoom, r as Wordmark, t as Button } from "./rooms.functions-Uyckvvoo.mjs";
import { t as QRCodeSVG } from "../_libs/qrcode.react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/room._code-DFPCDclm.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function FileDropZone({ disabled, onFiles }) {
	const inputRef = (0, import_react.useRef)(null);
	const [dragging, setDragging] = (0, import_react.useState)(false);
	const handleFiles = (list) => {
		if (!list || list.length === 0) return;
		onFiles(Array.from(list));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "panel p-5",
		"aria-labelledby": "files-heading",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				id: "files-heading",
				className: "text-base font-semibold",
				children: "Files"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "Photos, video, PDFs, documents, ZIP, APK, audio — anything your browser can read."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `mt-4 rounded-2xl border border-dashed p-6 text-center transition-colors ${dragging ? "border-primary bg-primary/10" : "border-input"} ${disabled ? "opacity-60" : ""}`,
				onDragOver: (event) => {
					event.preventDefault();
					if (!disabled) setDragging(true);
				},
				onDragLeave: () => setDragging(false),
				onDrop: (event) => {
					event.preventDefault();
					setDragging(false);
					if (disabled) return;
					handleFiles(event.dataTransfer.files);
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: disabled ? "Connect the second device to start sending." : "Drag & drop files here"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "mt-4",
						variant: "secondary",
						disabled,
						onClick: () => inputRef.current?.click(),
						children: "Choose files"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						ref: inputRef,
						type: "file",
						multiple: true,
						className: "sr-only",
						"aria-label": "Choose files to send",
						onChange: (event) => {
							handleFiles(event.target.files);
							event.target.value = "";
						}
					})
				]
			})
		]
	});
}
var copy = {
	preparing: {
		label: "Preparing…",
		tone: "bg-muted text-muted-foreground"
	},
	waiting: {
		label: "Waiting for another device…",
		tone: "bg-muted text-muted-foreground"
	},
	connecting: {
		label: "Connecting…",
		tone: "bg-warning/15 text-warning"
	},
	connected: {
		label: "Connected — peer to peer",
		tone: "bg-success/15 text-success"
	},
	"peer-left": {
		label: "The other device left",
		tone: "bg-warning/15 text-warning"
	},
	failed: {
		label: "Connection failed",
		tone: "bg-destructive/15 text-destructive"
	}
};
function ConnectionBadge({ state }) {
	const { label, tone } = copy[state];
	const pulsing = state === "waiting" || state === "connecting" || state === "preparing";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
		className: `inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${tone}`,
		role: "status",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			"aria-hidden": "true",
			className: `size-2 rounded-full bg-current ${pulsing ? "animate-pulse" : ""}`
		}), label]
	});
}
function formatBytes(bytes, decimals = 1) {
	if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
	const units = [
		"B",
		"KB",
		"MB",
		"GB",
		"TB"
	];
	const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
	return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : decimals)} ${units[i]}`;
}
function formatSpeed(bytesPerSecond) {
	if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return "—";
	return `${formatBytes(bytesPerSecond)}/s`;
}
function formatClock(seconds) {
	const safe = Math.max(0, Math.floor(seconds));
	const m = Math.floor(safe / 60);
	const s = safe % 60;
	return `${m}:${String(s).padStart(2, "0")}`;
}
function formatTime(ts) {
	return new Date(ts).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit"
	});
}
function RoomCodePanel({ code, joinUrl, secondsLeft, state }) {
	const [copied, setCopied] = (0, import_react.useState)(null);
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const copy = async (what) => {
		const text = what === "link" ? joinUrl : code;
		try {
			await navigator.clipboard.writeText(text);
			setCopied(what);
			setTimeout(() => setCopied(null), 1800);
		} catch {
			setCopied(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: "panel p-5 sm:p-6",
		"aria-labelledby": "room-code-heading",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-6 sm:flex-row sm:items-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						id: "room-code-heading",
						className: "text-sm font-medium tracking-wide text-muted-foreground uppercase",
						children: "Room code"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "code-plate mt-3 px-5 py-4 font-mono text-4xl font-bold tracking-[0.35em] tabular-nums sm:text-5xl",
						children: code
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectionBadge, { state })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex flex-wrap gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							onClick: () => void copy("link"),
							children: copied === "link" ? "Link copied" : "Copy link"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							onClick: () => void copy("code"),
							children: copied === "code" ? "Code copied" : "Copy code"
						})]
					}),
					secondsLeft !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-xs text-muted-foreground",
						children: secondsLeft > 0 ? `Code expires in ${formatClock(secondsLeft)}` : "This code has expired — a connected transfer keeps working."
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl bg-foreground p-3",
					children: mounted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QRCodeSVG, {
						value: joinUrl,
						size: 132,
						level: "M",
						bgColor: "#ffffff",
						fgColor: "#000000"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": true,
						className: "h-[132px] w-[132px] bg-background"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Scan to join"
				})]
			})]
		})
	});
}
function TextShare({ messages, disabled, onSend }) {
	const [value, setValue] = (0, import_react.useState)("");
	const listRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const list = listRef.current;
		if (list) list.scrollTop = list.scrollHeight;
	}, [messages.length]);
	const submit = () => {
		if (disabled || !value.trim()) return;
		if (onSend(value) !== false) setValue("");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "panel p-5",
		"aria-labelledby": "text-share-heading",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				id: "text-share-heading",
				className: "text-base font-semibold",
				children: "Text"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "Messages travel directly between the two devices and are never stored."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				ref: listRef,
				className: "mt-4 flex max-h-56 flex-col gap-2 overflow-y-auto pr-1",
				children: [messages.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "text-sm text-muted-foreground",
					children: "No messages yet."
				}), messages.map((message) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: `max-w-[85%] rounded-xl px-3 py-2 text-sm break-words ${message.mine ? "self-end bg-primary/15 text-foreground" : "self-start bg-surface text-surface-foreground"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "whitespace-pre-wrap",
						children: message.body
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
						className: "mt-1 block text-[11px] text-muted-foreground",
						children: formatTime(message.at)
					})]
				}, message.id))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "sr-only",
						htmlFor: "text-share-input",
						children: "Message to send"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "text-share-input",
						className: "field",
						placeholder: disabled ? "Waiting for the other device…" : "Type a message or paste a link",
						value,
						disabled,
						onChange: (event) => setValue(event.target.value),
						onKeyDown: (event) => {
							if (event.key === "Enter" && !event.shiftKey) {
								event.preventDefault();
								submit();
							}
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: submit,
						disabled: disabled || !value.trim(),
						children: "Send"
					})
				]
			})
		]
	});
}
var statusLabel = {
	queued: "Queued",
	connecting: "Connecting",
	sending: "Sending…",
	receiving: "Receiving…",
	completed: "Completed",
	cancelled: "Cancelled",
	failed: "Failed"
};
var statusTone = {
	queued: "text-muted-foreground",
	connecting: "text-muted-foreground",
	sending: "text-primary",
	receiving: "text-primary",
	completed: "text-success",
	cancelled: "text-warning",
	failed: "text-destructive"
};
function percent(item) {
	if (item.size === 0) return item.status === "completed" ? 100 : 0;
	return Math.min(100, Math.round(item.transferred / item.size * 100));
}
function TransferList({ transfers, onCancel, onClearFinished }) {
	const active = transfers.filter((item) => item.status === "sending" || item.status === "receiving" || item.status === "queued");
	const totalBytes = transfers.reduce((sum, item) => sum + item.size, 0);
	const doneBytes = transfers.reduce((sum, item) => sum + item.transferred, 0);
	const overall = totalBytes > 0 ? Math.min(100, Math.round(doneBytes / totalBytes * 100)) : 0;
	const finishedCount = transfers.length - active.length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "panel p-5",
		"aria-labelledby": "transfers-heading",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				id: "transfers-heading",
				className: "text-base font-semibold",
				children: "Transfers"
			}), finishedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "sm",
				onClick: onClearFinished,
				children: "Clear completed"
			})]
		}), transfers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-sm text-muted-foreground",
			children: "Nothing transferred yet."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [active.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Overall progress" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [overall, "%"] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 h-1.5 overflow-hidden rounded-full bg-surface",
				role: "progressbar",
				"aria-valuenow": overall,
				"aria-valuemin": 0,
				"aria-valuemax": 100,
				"aria-label": "Overall transfer progress",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full rounded-full bg-secondary transition-[width] duration-200",
					style: { width: `${overall}%` }
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-4 flex flex-col gap-3",
			children: transfers.map((item) => {
				const value = percent(item);
				const busy = item.status === "sending" || item.status === "receiving" || item.status === "queued";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-xl border border-border bg-surface/50 p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-sm font-medium",
									children: item.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-muted-foreground",
									children: [
										formatBytes(item.size),
										" · ",
										item.direction === "send" ? "Sending" : "Receiving"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 items-center gap-2",
								children: [item.status === "completed" && item.downloadUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "btn-base btn-ghost min-h-9 px-3 text-sm hover:text-foreground",
									href: item.downloadUrl,
									download: item.name,
									children: "Save"
								}), busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => onCancel(item.id),
									children: "Cancel"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3 h-2 overflow-hidden rounded-full bg-background",
							role: "progressbar",
							"aria-valuenow": value,
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							"aria-label": `${item.name} progress`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `h-full rounded-full transition-[width] duration-200 ${item.status === "failed" ? "bg-destructive" : item.status === "completed" ? "bg-success" : "bg-primary"}`,
								style: { width: `${value}%` }
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: statusTone[item.status],
								children: statusLabel[item.status]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-muted-foreground",
								children: [
									value,
									"% · ",
									formatBytes(item.transferred),
									" of ",
									formatBytes(item.size),
									busy ? ` · ${formatSpeed(item.speed)}` : ""
								]
							})]
						}),
						item.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-destructive",
							children: item.error
						})
					]
				}, item.id);
			})
		})] })]
	});
}
/** Public Realtime client. No editor session broker or server credentials. */
function createStandaloneClient() {
	const url = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_6C6ZRLfqILOVOUup1orZsQ_IeiaS3GW",
		"VITE_SUPABASE_URL": "https://bjvzexngmfbcgsgvuvek.supabase.co"
	}["VITE_SUPABASE_URL"];
	const key = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_6C6ZRLfqILOVOUup1orZsQ_IeiaS3GW",
		"VITE_SUPABASE_URL": "https://bjvzexngmfbcgsgvuvek.supabase.co"
	}["VITE_SUPABASE_PUBLISHABLE_KEY"];
	if (!url || !key) throw new Error("Missing public DropCode connection settings.");
	const publicFetch = (input, init) => {
		const headers = new Headers(input instanceof Request ? input.headers : void 0);
		if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
		if (key.startsWith("sb_publishable_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
		headers.set("apikey", key);
		return fetch(input, {
			...init,
			headers
		});
	};
	return createClient(url, key, {
		global: { fetch: publicFetch },
		auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false
		}
	});
}
var instance;
var supabase = new Proxy({}, { get(_, property, receiver) {
	instance ??= createStandaloneClient();
	return Reflect.get(instance, property, receiver);
} });
function createSignaling(topic, selfId, onSignal, onStatus, onPeerLeave) {
	const channel = supabase.channel(topic, { config: {
		broadcast: { self: false },
		presence: { key: selfId }
	} });
	channel.on("broadcast", { event: "signal" }, ({ payload }) => {
		const signal = payload;
		if (!signal || signal.from === selfId) return;
		onSignal(signal);
	});
	channel.on("presence", { event: "leave" }, ({ key }) => {
		if (key !== selfId) onPeerLeave();
	});
	channel.subscribe((status) => {
		if (status === "SUBSCRIBED") {
			channel.track({ joinedAt: Date.now() });
			onStatus("joined");
		} else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") onStatus("error");
		else if (status === "CLOSED") onStatus("closed");
	});
	return {
		channel,
		send(payload) {
			channel.send({
				type: "broadcast",
				event: "signal",
				payload
			});
		},
		close() {
			supabase.removeChannel(channel);
		}
	};
}
/**
* WebRTC DataChannel transfer engine.
* Files are chunked and streamed directly peer-to-peer with backpressure.
* Nothing here ever touches a server.
*/
var CHUNK_SIZE = 65536;
var BUFFER_HIGH = 8388608;
var BUFFER_LOW = 1048576;
var PROGRESS_INTERVAL = 140;
var MAX_TRANSFER_ID_LENGTH = 128;
var MAX_FILE_NAME_LENGTH = 1024;
var MAX_MIME_LENGTH = 256;
var MAX_FILE_SIZE = 4294967296;
function newId() {
	return crypto.randomUUID();
}
function wait(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
function createTransferEngine(channel, handlers) {
	channel.binaryType = "arraybuffer";
	channel.bufferedAmountLowThreshold = BUFFER_LOW;
	const items = /* @__PURE__ */ new Map();
	const order = [];
	const queue = [];
	const cancelled = /* @__PURE__ */ new Set();
	let pumping = false;
	let disposed = false;
	let flushTimer = null;
	let incoming = null;
	function snapshot() {
		return order.map((id) => items.get(id)).filter(Boolean).map((item) => ({ ...item }));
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
	function put(item) {
		if (!items.has(item.id)) order.push(item.id);
		items.set(item.id, item);
	}
	function patch(id, changes) {
		const current = items.get(id);
		if (!current) return;
		items.set(id, {
			...current,
			...changes
		});
	}
	function send(control) {
		if (channel.readyState !== "open") throw new Error("Connection is not open");
		channel.send(JSON.stringify(control));
	}
	function failIncoming(id, reason) {
		const active = incoming?.id === id ? incoming : null;
		if (active) incoming = null;
		const item = items.get(id);
		if (item) patch(id, {
			status: "failed",
			transferred: active?.received ?? item.transferred,
			speed: 0,
			error: reason
		});
		try {
			send({
				t: "cancel",
				id
			});
		} catch {}
		handlers.onError(reason);
		emit(true);
	}
	function failFileStart(control, reason) {
		const id = typeof control.id === "string" ? control.id : "";
		if (id.length > 0 && id.length <= MAX_TRANSFER_ID_LENGTH) {
			if (items.has(id)) {
				if (incoming?.id === id) {
					failIncoming(id, reason);
					return;
				}
				try {
					send({
						t: "cancel",
						id
					});
				} catch {}
				handlers.onError(reason);
				emit(true);
				return;
			}
			const size = typeof control.size === "number" && Number.isSafeInteger(control.size) && control.size >= 0 ? Math.min(control.size, MAX_FILE_SIZE) : 0;
			put({
				id,
				name: typeof control.name === "string" ? control.name.slice(0, MAX_FILE_NAME_LENGTH) : "Incoming file",
				size,
				mime: typeof control.mime === "string" ? control.mime.slice(0, MAX_MIME_LENGTH) : "application/octet-stream",
				direction: "receive",
				status: "failed",
				transferred: 0,
				speed: 0,
				error: reason
			});
			try {
				send({
					t: "cancel",
					id
				});
			} catch {}
		}
		handlers.onError(reason);
		emit(true);
	}
	function isValidFileStart(control) {
		return typeof control.id === "string" && control.id.length > 0 && control.id.length <= MAX_TRANSFER_ID_LENGTH && typeof control.name === "string" && control.name.length <= MAX_FILE_NAME_LENGTH && typeof control.mime === "string" && control.mime.length <= MAX_MIME_LENGTH && Number.isSafeInteger(control.size) && control.size >= 0 && control.size <= 4294967296;
	}
	async function drainBuffer() {
		if (channel.bufferedAmount <= BUFFER_HIGH) return;
		await new Promise((resolve) => {
			const done = () => {
				channel.removeEventListener("bufferedamountlow", done);
				resolve();
			};
			channel.addEventListener("bufferedamountlow", done, { once: true });
			setTimeout(done, 3e3);
		});
	}
	async function sendFile(id, file) {
		patch(id, {
			status: "sending",
			transferred: 0,
			speed: 0
		});
		emit(true);
		send({
			t: "file-start",
			id,
			name: file.name,
			size: file.size,
			mime: file.type || "application/octet-stream"
		});
		let offset = 0;
		let lastTick = performance.now();
		let lastBytes = 0;
		while (offset < file.size) {
			if (cancelled.has(id)) {
				send({
					t: "cancel",
					id
				});
				patch(id, {
					status: "cancelled",
					speed: 0
				});
				emit(true);
				return;
			}
			if (channel.readyState !== "open") throw new Error("Connection lost");
			const buffer = await file.slice(offset, Math.min(offset + CHUNK_SIZE, file.size)).arrayBuffer();
			await drainBuffer();
			if (channel.readyState !== "open") throw new Error("Connection lost");
			channel.send(buffer);
			offset += buffer.byteLength;
			const now = performance.now();
			if (now - lastTick >= PROGRESS_INTERVAL || offset >= file.size) {
				const speed = (offset - lastBytes) * 1e3 / Math.max(1, now - lastTick);
				lastTick = now;
				lastBytes = offset;
				patch(id, {
					transferred: offset,
					speed
				});
				emit();
			}
		}
		send({
			t: "file-end",
			id
		});
		patch(id, {
			status: "completed",
			transferred: file.size,
			speed: 0
		});
		emit(true);
	}
	async function pump() {
		if (pumping) return;
		pumping = true;
		try {
			while (queue.length > 0 && !disposed) {
				const job = queue.shift();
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
						error: error instanceof Error ? error.message : "Transfer failed"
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
	function handleControl(control) {
		switch (control.t) {
			case "text":
				handlers.onMessage({
					id: control.id,
					body: control.body,
					mine: false,
					at: Date.now()
				});
				break;
			case "file-start":
				if (!isValidFileStart(control)) {
					failFileStart(control, "The other device sent invalid file details.");
					break;
				}
				if (incoming) failIncoming(incoming.id, "A new file started before the previous transfer finished.");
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
					speed: 0
				});
				incoming = {
					id: control.id,
					chunks: [],
					received: 0,
					expectedSize: control.size,
					lastTick: performance.now(),
					lastBytes: 0
				};
				emit(true);
				break;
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
					downloadUrl: url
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
					const changes = {
						status: "cancelled",
						speed: 0
					};
					if (existing.direction === "receive") changes.error = "Cancelled by sender — file is incomplete";
					patch(control.id, changes);
				}
				cancelled.add(control.id);
				emit(true);
				break;
			}
		}
	}
	function onChannelMessage(event) {
		if (typeof event.data === "string") {
			try {
				handleControl(JSON.parse(event.data));
			} catch {}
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
		const chunk = new Uint8Array(event.data).slice();
		incoming.chunks.push(chunk);
		incoming.received += chunk.byteLength;
		const now = performance.now();
		if (now - incoming.lastTick >= PROGRESS_INTERVAL) {
			const speed = (incoming.received - incoming.lastBytes) * 1e3 / Math.max(1, now - incoming.lastTick);
			incoming.lastTick = now;
			incoming.lastBytes = incoming.received;
			patch(incoming.id, {
				transferred: incoming.received,
				speed
			});
			emit();
		}
	}
	channel.addEventListener("message", onChannelMessage);
	return {
		addFiles(files) {
			let added = 0;
			for (const file of files) {
				if (file.size > 4294967296) {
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
					speed: 0
				});
				queue.push({
					id,
					file
				});
				added++;
			}
			if (added > 0) {
				emit(true);
				pump();
			}
		},
		sendText(body) {
			const trimmed = body.trim();
			if (!trimmed) return false;
			try {
				const id = newId();
				send({
					t: "text",
					id,
					body: trimmed.slice(0, 2e4)
				});
				handlers.onMessage({
					id,
					body: trimmed.slice(0, 2e4),
					mine: true,
					at: Date.now()
				});
				return true;
			} catch {
				handlers.onError("Message not sent — the connection is closed.");
				return false;
			}
		},
		cancel(id) {
			const item = items.get(id);
			if (!item || item.status === "completed") return;
			cancelled.add(id);
			if (item.direction === "receive") {
				if (incoming && incoming.id === id) incoming = null;
				try {
					send({
						t: "cancel",
						id
					});
				} catch {}
				patch(id, {
					status: "cancelled",
					speed: 0,
					error: "Cancelled — file is incomplete"
				});
				emit(true);
				return;
			}
			if (item.status === "queued") {
				patch(id, {
					status: "cancelled",
					speed: 0
				});
				emit(true);
			}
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
		failAllActive(reason) {
			for (const id of order) {
				const item = items.get(id);
				if (!item) continue;
				if (item.status === "sending" || item.status === "receiving" || item.status === "queued") patch(id, {
					status: "failed",
					speed: 0,
					error: reason
				});
			}
			queue.length = 0;
			incoming = null;
			emit(true);
		},
		dispose() {
			disposed = true;
			channel.removeEventListener("message", onChannelMessage);
			if (flushTimer) clearTimeout(flushTimer);
			for (const item of items.values()) if (item.downloadUrl) URL.revokeObjectURL(item.downloadUrl);
			items.clear();
			order.length = 0;
			queue.length = 0;
		}
	};
}
function triggerDownload(url, filename) {
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = filename;
	anchor.rel = "noopener";
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
}
var CONNECT_TIMEOUT_MS = 3e4;
var HELLO_INTERVAL_MS = 2e3;
function useDropRoom({ code, signalingTopic, isHost, enabled, deviceToken }) {
	const [state, setState] = (0, import_react.useState)("preparing");
	const [transfers, setTransfers] = (0, import_react.useState)([]);
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const [usingRelay, setUsingRelay] = (0, import_react.useState)(false);
	const pcRef = (0, import_react.useRef)(null);
	const engineRef = (0, import_react.useRef)(null);
	const signalRef = (0, import_react.useRef)(null);
	const selfIdRef = (0, import_react.useRef)("");
	const pendingIceRef = (0, import_react.useRef)([]);
	const remoteReadyRef = (0, import_react.useRef)(false);
	const offerInFlightRef = (0, import_react.useRef)(false);
	const connectedRef = (0, import_react.useRef)(false);
	const restartedRef = (0, import_react.useRef)(false);
	const timersRef = (0, import_react.useRef)([]);
	const clearTimers = (0, import_react.useCallback)(() => {
		timersRef.current.forEach((timer) => clearInterval(timer));
		timersRef.current = [];
	}, []);
	(0, import_react.useEffect)(() => {
		if (!enabled || !code || !deviceToken || !signalingTopic) return;
		if (typeof RTCPeerConnection === "undefined") {
			setState("failed");
			setNotice("This browser doesn't support peer-to-peer connections. Try Chrome, Edge, Safari or Firefox.");
			return;
		}
		let cancelled = false;
		selfIdRef.current = crypto.randomUUID();
		const attachChannel = (channel) => {
			const engine = createTransferEngine(channel, {
				onTransfers: (items) => setTransfers(items),
				onMessage: (message) => setMessages((prev) => [...prev, message]),
				onError: (message) => setNotice(message)
			});
			engineRef.current = engine;
			channel.addEventListener("open", () => {
				connectedRef.current = true;
				setState("connected");
				setNotice(null);
			});
			channel.addEventListener("close", () => {
				engine.failAllActive("Connection closed before the transfer finished");
				if (!cancelled && connectedRef.current) setState("peer-left");
			});
			channel.addEventListener("error", () => {
				engine.failAllActive("Data channel error");
			});
		};
		const start = async () => {
			let iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
			try {
				const config = await getIceServers();
				if (config.iceServers.length > 0) iceServers = config.iceServers;
			} catch {}
			if (cancelled) return;
			const pc = new RTCPeerConnection({
				iceServers,
				iceCandidatePoolSize: 4
			});
			pcRef.current = pc;
			pc.onicecandidate = (event) => {
				if (event.candidate) signalRef.current?.send({
					kind: "ice",
					from: selfIdRef.current,
					candidate: event.candidate.toJSON()
				});
			};
			pc.oniceconnectionstatechange = () => {
				if (pc.iceConnectionState === "failed") if (!restartedRef.current) {
					restartedRef.current = true;
					try {
						pc.restartIce();
					} catch {}
					setNotice("Network changed — reconnecting…");
				} else {
					setState("failed");
					setNotice("Unable to establish a peer connection. Please try again or check your network.");
				}
			};
			pc.onconnectionstatechange = () => {
				if (pc.connectionState === "connected") pc.getStats().then((stats) => {
					stats.forEach((report) => {
						if (report.type === "candidate-pair" && report.state === "succeeded") {
							if (stats.get(report.localCandidateId)?.candidateType === "relay") setUsingRelay(true);
						}
					});
				}).catch(() => void 0);
				if (pc.connectionState === "failed") {
					setState("failed");
					setNotice("Unable to establish a peer connection. Please try again or check your network.");
				}
				if (pc.connectionState === "disconnected" && connectedRef.current) setNotice("Peer connection interrupted — trying to recover…");
			};
			pc.ondatachannel = (event) => attachChannel(event.channel);
			if (isHost) attachChannel(pc.createDataChannel("dropcode", { ordered: true }));
			const flushIce = async () => {
				const queued = pendingIceRef.current;
				pendingIceRef.current = [];
				for (const candidate of queued) try {
					await pc.addIceCandidate(candidate);
				} catch {}
			};
			const makeOffer = async () => {
				if (offerInFlightRef.current || connectedRef.current) return;
				offerInFlightRef.current = true;
				try {
					const offer = await pc.createOffer();
					await pc.setLocalDescription(offer);
					signalRef.current?.send({
						kind: "offer",
						from: selfIdRef.current,
						sdp: offer
					});
				} catch {
					setState("failed");
					setNotice("Couldn't start the connection. Please try again.");
				} finally {
					offerInFlightRef.current = false;
				}
			};
			const handleSignal = async (signal) => {
				try {
					switch (signal.kind) {
						case "hello":
							if (isHost && !connectedRef.current) {
								setState((prev) => prev === "connected" ? prev : "connecting");
								await makeOffer();
							}
							break;
						case "offer": {
							if (isHost) return;
							setState((prev) => prev === "connected" ? prev : "connecting");
							await pc.setRemoteDescription(signal.sdp);
							remoteReadyRef.current = true;
							await flushIce();
							const answer = await pc.createAnswer();
							await pc.setLocalDescription(answer);
							signalRef.current?.send({
								kind: "answer",
								from: selfIdRef.current,
								sdp: answer
							});
							break;
						}
						case "answer":
							if (!isHost) return;
							if (pc.signalingState !== "have-local-offer") return;
							await pc.setRemoteDescription(signal.sdp);
							remoteReadyRef.current = true;
							await flushIce();
							break;
						case "ice":
							if (!remoteReadyRef.current) {
								pendingIceRef.current.push(signal.candidate);
								return;
							}
							await pc.addIceCandidate(signal.candidate);
							break;
						case "bye":
							engineRef.current?.failAllActive("The other device left");
							setState("peer-left");
					}
				} catch {
					setNotice("Connection handshake problem — retrying…");
				}
			};
			const signaling = createSignaling(signalingTopic, selfIdRef.current, (signal) => void handleSignal(signal), (status) => {
				if (status === "error") {
					setState("failed");
					setNotice("Lost contact with the pairing service. Check your network and try again.");
				}
				if (status === "joined" && !connectedRef.current) {
					setState((prev) => prev === "connected" ? prev : isHost ? "waiting" : "connecting");
					signaling.send({
						kind: "hello",
						from: selfIdRef.current
					});
				}
			}, () => {
				if (connectedRef.current) {
					engineRef.current?.failAllActive("The other device left");
					setState("peer-left");
				}
			});
			signalRef.current = signaling;
			if (!isHost) {
				const helloTimer = setInterval(() => {
					if (connectedRef.current) {
						clearInterval(helloTimer);
						return;
					}
					signaling.send({
						kind: "hello",
						from: selfIdRef.current
					});
				}, HELLO_INTERVAL_MS);
				timersRef.current.push(helloTimer);
				const timeout = setTimeout(() => {
					if (!connectedRef.current && !cancelled) {
						setState("failed");
						setNotice("Unable to establish a peer connection. Please try again or check your network.");
					}
				}, CONNECT_TIMEOUT_MS);
				timersRef.current.push(timeout);
			} else setState((prev) => prev === "connected" ? prev : "waiting");
		};
		start();
		const handleUnload = () => {
			signalRef.current?.send({
				kind: "bye",
				from: selfIdRef.current
			});
			if (deviceToken) fetch("/api/public/leave", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					code,
					deviceToken,
					grace: true
				}),
				keepalive: true
			}).catch(() => void 0);
		};
		window.addEventListener("pagehide", handleUnload);
		return () => {
			cancelled = true;
			clearTimers();
			window.removeEventListener("pagehide", handleUnload);
			signalRef.current?.send({
				kind: "bye",
				from: selfIdRef.current
			});
			signalRef.current?.close();
			signalRef.current = null;
			engineRef.current?.dispose();
			engineRef.current = null;
			pcRef.current?.close();
			pcRef.current = null;
			connectedRef.current = false;
			if (deviceToken) leaveRoom({ data: {
				code,
				deviceToken
			} }).catch(() => void 0);
		};
	}, [
		code,
		signalingTopic,
		isHost,
		enabled,
		deviceToken,
		clearTimers
	]);
	return {
		state,
		transfers,
		messages,
		notice,
		usingRelay,
		sendFiles: (0, import_react.useCallback)((files) => {
			if (!engineRef.current) {
				setNotice("Wait until the other device is connected.");
				return;
			}
			engineRef.current.addFiles(files);
		}, []),
		sendText: (0, import_react.useCallback)((body) => {
			if (!engineRef.current) {
				setNotice("Wait until the other device is connected.");
				return false;
			}
			return engineRef.current.sendText(body);
		}, []),
		cancelTransfer: (0, import_react.useCallback)((id) => engineRef.current?.cancel(id), []),
		clearFinished: (0, import_react.useCallback)(() => engineRef.current?.clearFinished(), []),
		dismissNotice: (0, import_react.useCallback)(() => setNotice(null), [])
	};
}
var goneCopy = {
	not_found: "This room no longer exists.",
	expired: "This room has expired.",
	invalid: "That room code isn't valid.",
	error: "We couldn't load this room.",
	full: "This room already has two devices.",
	rate_limited: "Too many attempts — please wait a moment."
};
function RoomPage() {
	const { code } = Route.useParams();
	const navigate = useNavigate();
	const [check, setCheck] = (0, import_react.useState)({ status: "checking" });
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	const [deviceToken, setDeviceToken] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let active = true;
		const token = sessionStorage.getItem(`dropcode-token-${code}`);
		setDeviceToken(token);
		if (!token) {
			setCheck({
				status: "gone",
				reason: "not_found"
			});
			return;
		}
		getRoom({ data: {
			code,
			deviceToken: token
		} }).then((result) => {
			if (!active) return;
			setCheck(result.ok ? {
				status: "ok",
				expiresAt: result.room.expiresAt,
				isHost: result.isHost,
				signalingTopic: result.signalingTopic
			} : {
				status: "gone",
				reason: result.reason
			});
		}).catch(() => active && setCheck({
			status: "gone",
			reason: "error"
		}));
		return () => {
			active = false;
		};
	}, [code]);
	(0, import_react.useEffect)(() => {
		const timer = setInterval(() => setNow(Date.now()), 1e3);
		return () => clearInterval(timer);
	}, []);
	const room = useDropRoom({
		code,
		isHost: check.status === "ok" && check.isHost,
		signalingTopic: check.status === "ok" ? check.signalingTopic : "",
		enabled: check.status === "ok",
		deviceToken
	});
	const joinUrl = (0, import_react.useMemo)(() => {
		if (typeof window === "undefined") return `/?join=${code}`;
		return `${window.location.origin}/?join=${code}`;
	}, [code]);
	const secondsLeft = check.status === "ok" ? Math.floor((new Date(check.expiresAt).getTime() - now) / 1e3) : null;
	const transfersDisabled = room.state !== "connected";
	if (check.status === "gone") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "px-5 py-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex flex-1 items-center justify-center px-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "panel w-full max-w-md p-6 text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-xl font-semibold",
							children: goneCopy[check.reason] ?? goneCopy["error"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted-foreground",
							children: "Rooms last 10 minutes and hold two devices."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "mt-6",
							onClick: () => void navigate({ to: "/" }),
							children: "Start a new room"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, {})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-5 py-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "btn-base btn-ghost min-h-9 px-3 text-sm hover:text-foreground",
					children: "Leave room"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "mx-auto w-full max-w-3xl flex-1 px-5 pb-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoomCodePanel, {
							code,
							joinUrl,
							secondsLeft,
							state: room.state
						}),
						room.notice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3 rounded-xl border border-border bg-warning/10 px-4 py-3 text-sm text-warning",
							role: "alert",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: room.notice }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: room.dismissNotice,
								className: "shrink-0 rounded-md text-xs underline",
								"aria-label": "Dismiss message",
								children: "Dismiss"
							})]
						}),
						room.state === "failed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "panel p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold",
									children: "Connection couldn't be established"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm text-muted-foreground",
									children: "Some networks block direct device-to-device connections. Try again, switch both devices to the same Wi-Fi, or use mobile data."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4 flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										onClick: () => window.location.reload(),
										children: "Try again"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "secondary",
										onClick: () => void navigate({ to: "/" }),
										children: "New room"
									})]
								})
							]
						}),
						room.state === "peer-left" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "panel p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold",
									children: "The other device disconnected"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm text-muted-foreground",
									children: "Completed files are still available below. Start a new room to reconnect."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									className: "mt-4",
									onClick: () => void navigate({ to: "/" }),
									children: "New room"
								})
							]
						}),
						room.usingRelay && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "Direct connection wasn't possible, so traffic is going through a relay server."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextShare, {
							messages: room.messages,
							disabled: transfersDisabled,
							onSend: room.sendText
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileDropZone, {
							disabled: transfersDisabled,
							onFiles: room.sendFiles
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TransferList, {
							transfers: room.transfers,
							onCancel: room.cancelTransfer,
							onClearFinished: room.clearFinished
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, {})
		]
	});
}
//#endregion
export { RoomPage as component };
