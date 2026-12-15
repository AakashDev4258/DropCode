import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
import { cp, rm } from "node:fs/promises";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    tailwindcss(),
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    nitro({
      preset: "vercel",
      vercel: { functions: { runtime: "nodejs24.x" } },
      // Registered via a module so it is ADDED alongside the Vercel preset's
      // own `compiled` hook (which writes config.json/.vc-config.json).
      // A `hooks.compiled` key here would replace that hook and break Vercel.
      modules: [
        {
          setup(nitro) {
            nitro.hooks.hook("compiled", async () => {
              // Mirror public assets for the editor's separate dist check only.
              const dist = resolve(nitro.options.rootDir, "dist");
              await rm(dist, { recursive: true, force: true });
              await cp(nitro.options.output.publicDir, dist, { recursive: true });
            });
          },
        },
      ],
    }),
    react(),
  ],
  resolve: {
    dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
  },
  server: { host: "::", port: 8080, strictPort: true },
});
