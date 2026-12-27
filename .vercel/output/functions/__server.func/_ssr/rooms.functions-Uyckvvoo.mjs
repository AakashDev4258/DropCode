import { r as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as getServerFnById } from "../__23tanstack-start-server-fn-resolver-DZJZdIJA.mjs";
import { a as TSS_SERVER_FUNCTION, l as createServerFn } from "./createServerFn-DDDJMFWM.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/rooms.functions-Uyckvvoo.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var variants = {
	primary: "btn-primary hover:opacity-90 active:translate-y-px",
	secondary: "btn-secondary hover:border-border-strong",
	ghost: "btn-ghost hover:text-foreground hover:border-border-strong",
	danger: "bg-destructive text-destructive-foreground hover:opacity-90"
};
var sizes = {
	sm: "min-h-9 px-3 text-sm",
	md: "",
	lg: "min-h-12 px-6 text-base"
};
var Button = (0, import_react.forwardRef)(function Button({ className, variant = "primary", size = "md", type = "button", ...props }, ref) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		ref,
		type,
		className: cn("btn-base disabled:cursor-not-allowed disabled:opacity-50", variants[variant], sizes[size], className),
		...props
	});
});
function Footer() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
		className: "mt-16 border-t border-border px-5 py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex max-w-4xl flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium text-foreground",
				children: "Built by Aakash"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 max-w-xs",
				children: "Questions, feedback or suggestions? Feel free to reach out."
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				"aria-label": "Contact",
				className: "flex flex-wrap items-center gap-x-5 gap-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						className: "rounded-md transition-colors hover:text-primary",
						href: "https://www.linkedin.com/in/aakash7710/",
						target: "_blank",
						rel: "noreferrer noopener",
						children: "LinkedIn"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						className: "rounded-md transition-colors hover:text-primary",
						href: "mailto:akashak4258@gmail.com",
						children: "Email"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						className: "rounded-md transition-colors hover:text-primary",
						href: "tel:+917710386569",
						children: "Contact"
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mx-auto mt-6 max-w-4xl text-xs text-muted-foreground",
			children: "© 2026 DropCode"
		})]
	});
}
function Wordmark({ asLink = true }) {
	const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "font-display text-xl font-bold tracking-tight",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-foreground",
			children: "DROP"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-primary",
			children: "Code"
		})]
	});
	if (!asLink) return content;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/",
		className: "rounded-md",
		"aria-label": "DropCode home",
		children: content
	});
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
/** Server-issued device credential; proves which device is making a request. */
function isValidCode(code) {
	return typeof code === "string" && /^[0-9]{4}$/.test(code);
}
/** Cryptographically secure 4-digit code (1000-9999) via rejection sampling. */
var getIceServers = createServerFn({ method: "GET" }).handler(createSsrRpc("16a906ac443e1b62c9f0dea6b58f0e7a72450464af7076f54e483ac229842c8c"));
var createRoom = createServerFn({ method: "POST" }).handler(createSsrRpc("6a56a1959ab0c01348361c8afd3f81642ccaed0e6f7386bdeffc960904161e74"));
var getRoom = createServerFn({ method: "POST" }).validator((data) => {
	if (!isValidCode(data?.code)) throw new Error("Invalid room code");
	return {
		code: data.code,
		deviceToken: String(data.deviceToken ?? "")
	};
}).handler(createSsrRpc("9196ea101134a394afa38dbb21c9c8785975e03e0999ebfa299605ec5a4cffbd"));
var joinRoom = createServerFn({ method: "POST" }).validator((data) => ({ code: String(data?.code ?? "").trim() })).handler(createSsrRpc("b1eaa648fafcba7ac73372187e97f4cb3c08e5c04c0bd53ec434bee5327384db"));
var leaveRoom = createServerFn({ method: "POST" }).validator((data) => ({
	code: String(data?.code ?? "").trim(),
	deviceToken: String(data?.deviceToken ?? "")
})).handler(createSsrRpc("573aaae5ed954ebedc3dbafa50daf911c6bb786d98ae5d6ef582ddb0351f22cb"));
createServerFn({ method: "POST" }).validator((data) => ({
	code: String(data?.code ?? "").trim(),
	deviceToken: String(data?.deviceToken ?? "")
})).handler(createSsrRpc("ae729121b9f27652b82107935add0e26ce3dbd1006e853096ce2c8f46e964ef8"));
//#endregion
export { getIceServers as a, leaveRoom as c, createRoom as i, Footer as n, getRoom as o, Wordmark as r, joinRoom as s, Button as t };
