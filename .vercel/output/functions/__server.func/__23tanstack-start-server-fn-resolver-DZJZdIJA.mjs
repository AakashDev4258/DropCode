//#region node_modules/.nitro/vite/services/ssr/assets/__23tanstack-start-server-fn-resolver-DZJZdIJA.js
var manifest = {
	"16a906ac443e1b62c9f0dea6b58f0e7a72450464af7076f54e483ac229842c8c": {
		functionName: "getIceServers_createServerFn_handler",
		importer: () => import("./_ssr/rooms.functions-CUZusWKV.mjs")
	},
	"573aaae5ed954ebedc3dbafa50daf911c6bb786d98ae5d6ef582ddb0351f22cb": {
		functionName: "leaveRoom_createServerFn_handler",
		importer: () => import("./_ssr/rooms.functions-CUZusWKV.mjs")
	},
	"6a56a1959ab0c01348361c8afd3f81642ccaed0e6f7386bdeffc960904161e74": {
		functionName: "createRoom_createServerFn_handler",
		importer: () => import("./_ssr/rooms.functions-CUZusWKV.mjs")
	},
	"9196ea101134a394afa38dbb21c9c8785975e03e0999ebfa299605ec5a4cffbd": {
		functionName: "getRoom_createServerFn_handler",
		importer: () => import("./_ssr/rooms.functions-CUZusWKV.mjs")
	},
	"ae729121b9f27652b82107935add0e26ce3dbd1006e853096ce2c8f46e964ef8": {
		functionName: "reclaimRoom_createServerFn_handler",
		importer: () => import("./_ssr/rooms.functions-CUZusWKV.mjs")
	},
	"b1eaa648fafcba7ac73372187e97f4cb3c08e5c04c0bd53ec434bee5327384db": {
		functionName: "joinRoom_createServerFn_handler",
		importer: () => import("./_ssr/rooms.functions-CUZusWKV.mjs")
	}
};
async function getServerFnById(id, access) {
	const serverFnInfo = manifest[id];
	if (!serverFnInfo) throw new Error("Server function info not found for " + id);
	const fnModule = serverFnInfo.module ??= await serverFnInfo.importer();
	if (!fnModule) throw new Error("Server function module not resolved for " + id);
	const action = fnModule[serverFnInfo.functionName];
	if (!action) throw new Error("Server function module export not resolved for serverFn ID: " + id);
	return action;
}
//#endregion
export { getServerFnById as t };
