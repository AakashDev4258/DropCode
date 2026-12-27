import { _ as createFileRoute, g as lazyRouteComponent } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/room._code-FWPyepWI.js
var $$splitComponentImporter = () => import("./room._code-DFPCDclm.mjs");
var title = "DropCode room — pair and transfer";
var description = "Share the 4-digit code or QR with the second device, then send files and text directly between the two browsers.";
var Route = createFileRoute("/room/$code")({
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
		},
		{
			name: "robots",
			content: "noindex"
		}
	] }),
	validateSearch: (search) => ({ host: search["host"] === true || search["host"] === "true" }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
//#endregion
export { Route as t };
