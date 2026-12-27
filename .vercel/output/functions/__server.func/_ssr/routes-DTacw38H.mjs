import { r as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as createRoom, n as Footer, r as Wordmark, s as joinRoom, t as Button } from "./rooms.functions-Uyckvvoo.mjs";
import { t as Route } from "./routes-BQPwp55Z.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DTacw38H.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var failureCopy = {
	invalid: "Enter the 4-digit code shown on the other device.",
	not_found: "No room with that code. Check the digits and try again.",
	expired: "That room has expired. Ask the other device to create a new one.",
	full: "That room already has two devices connected.",
	rate_limited: "Too many attempts. Wait a minute and try again.",
	error: "Something went wrong. Please try again."
};
function Home() {
	const navigate = useNavigate();
	const { join } = Route.useSearch();
	const [code, setCode] = (0, import_react.useState)(join ?? "");
	const [mode, setMode] = (0, import_react.useState)(join ? "join" : "idle");
	const [busy, setBusy] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (join) {
			setCode(join);
			setMode("join");
		}
	}, [join]);
	const handleCreate = async () => {
		setBusy("create");
		setError(null);
		try {
			const result = await createRoom();
			if (!result.ok) {
				setError(failureCopy[result.reason] ?? failureCopy["error"]);
				return;
			}
			sessionStorage.setItem(`dropcode-token-${result.room.code}`, result.deviceToken);
			await navigate({
				to: "/room/$code",
				params: { code: result.room.code },
				search: { host: true }
			});
		} catch {
			setError("Couldn't reach the service. Check your connection and try again.");
		} finally {
			setBusy(null);
		}
	};
	const handleJoin = async () => {
		if (!/^[0-9]{4}$/.test(code)) {
			setError(failureCopy["invalid"]);
			return;
		}
		setBusy("join");
		setError(null);
		try {
			const result = await joinRoom({ data: { code } });
			if (!result.ok) {
				setError(failureCopy[result.reason] ?? failureCopy["error"]);
				return;
			}
			sessionStorage.setItem(`dropcode-token-${result.room.code}`, result.deviceToken);
			await navigate({
				to: "/room/$code",
				params: { code: result.room.code },
				search: { host: false }
			});
		} catch {
			setError("Couldn't reach the service. Check your connection and try again.");
		} finally {
			setBusy(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "px-5 py-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, { asLink: false })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex flex-1 items-center justify-center px-5 pb-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
							className: "font-display text-4xl font-bold sm:text-5xl",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-foreground",
								children: "DROP"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-primary",
								children: "Code"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-lg text-foreground/90",
							children: "Share files directly between devices."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted-foreground",
							children: "No login • No cloud upload • Peer-to-peer"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "panel mt-8 p-5 sm:p-6",
							children: [mode === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "lg",
									onClick: () => void handleCreate(),
									disabled: busy !== null,
									children: busy === "create" ? "Creating room…" : "Create Room"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "lg",
									variant: "secondary",
									onClick: () => setMode("join"),
									disabled: busy !== null,
									children: "Join Room"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								className: "flex flex-col gap-3",
								onSubmit: (event) => {
									event.preventDefault();
									handleJoin();
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "room-code",
										className: "text-sm font-medium",
										children: "Room code"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "room-code",
										className: "field text-center font-mono text-2xl tracking-[0.4em] tabular-nums",
										inputMode: "numeric",
										autoComplete: "one-time-code",
										pattern: "[0-9]*",
										maxLength: 4,
										placeholder: "0000",
										autoFocus: true,
										value: code,
										onChange: (event) => {
											setCode(event.target.value.replace(/\D/g, "").slice(0, 4));
											setError(null);
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "lg",
										type: "submit",
										disabled: busy !== null || code.length !== 4,
										children: busy === "join" ? "Joining…" : "Join Room"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "ghost",
										onClick: () => {
											setMode("idle");
											setError(null);
										},
										disabled: busy !== null,
										children: "Back"
									})
								]
							}), error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive",
								role: "alert",
								children: error
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-6 text-xs leading-relaxed text-muted-foreground",
							children: "Rooms last 10 minutes and hold two devices. The 4-digit code is for easy pairing — it is not strong authentication, so only share it with the person next to you."
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, {})
		]
	});
}
//#endregion
export { Home as component };
