import { _ as createFileRoute, g as lazyRouteComponent } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BQPwp55Z.js
var $$splitComponentImporter = () => import("./routes-DTacw38H.mjs");
var title = "DropCode — Share files directly between devices";
var description = "Create a room, pair two devices with a 4-digit code or QR, then send files and text peer-to-peer. No login, no cloud upload.";
var Route = createFileRoute("/")({
	head: () => ({ meta: [
		{ title },
		{
			name: "description",
			content: description
		},
		{
			property: "og:title",
			content: title
		},
		{
			property: "og:description",
			content: description
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	validateSearch: (search) => {
		const raw = search["join"];
		if (typeof raw !== "string" && typeof raw !== "number") return {};
		const digits = String(raw).replace(/\D/g, "").slice(0, 4);
		return digits ? { join: digits } : {};
	},
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
//#endregion
export { Route as t };
