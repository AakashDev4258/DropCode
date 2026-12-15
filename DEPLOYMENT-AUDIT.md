# Vercel migration audit — 2026-10-27

## Scope and source inspection

Read the app-specific components, all UI primitives, hooks, routes, libraries,
generated backend helpers/types, all SQL migrations and metadata, and project
configuration. Inspected the original wrapper implementation and actual npm
peer requirements. The installed Vite 8/Nitro 3 beta/TanStack versions satisfy
their declared Vite peers; no framework upgrades were made. Nitro remains
the existing pinned prerelease, not a claimed stable release.

## Exact changed files

| File | Change |
| --- | --- |
| `vite.config.ts` | Explicit official plugin stack; Nitro Vercel preset/Node 24; preserves custom server entry, import protection, aliases and local port |
| `package.json` | Removes Lovable build wrapper; declares Bun 1.4.4/Node 24; adds installed tsgo checker and typecheck script |
| `bun.lock` | Updates dependency graph and replaces platform-cache download URLs with public npm registry URLs |
| `src/integrations/supabase/standalone.ts` | New lazy public client without editor/session integration; preserves opaque publishable-key handling |
| `src/lib/signaling.ts` | Uses standalone client; signaling protocol unchanged |
| `src/start.ts` | Removes unused account bearer attachment; preserves CSRF and error middleware |
| `src/routes/__root.tsx` | Removes editor telemetry callback; preserves layout and error UI |
| `src/lib/lovable-error-reporting.ts` | Deleted unused telemetry helper |
| `public/favicon.ico` | Replaces Lovable logo with DropCode mark |
| `.env.example` | Documents actual public/private/runtime/optional variables without values |
| `README.md` | Standalone setup, Vercel steps, environment scope and blockers |
| `AGENTS.md` | Records standalone integration decisions |
| `roadmap.md` | Task status and remaining validation blockers |
| `DEPLOYMENT-AUDIT.md` | This report |

No migration, database, WebRTC transfer engine, room authorization or UI design
was rewritten. Protected generated files and `.gitignore` were not edited.

## Commands actually executed

Inspection also used `ls`, `rg`, `cat`, `sed`, read-only `git diff --stat` and
`git status --short`; no stateful Git commands were run.

```sh
node --version                          # v22.23.4 in this sandbox
npm --version                           # 10.9.9
bun --version                           # 1.4.4
npm view @tanstack/react-start@1.168.60 peerDependencies --json
npm view @tanstack/router-plugin@1.168.42 peerDependencies --json
npm view nitro@3.0.260603-beta peerDependencies engines --json
npm view vite@8.1.5 engines --json
curl -LfsS https://vercel.com/kb/guide/deploy-a-tanstack-start-app-to-vercel -o /tmp/vercel-guide.html
bun add -d @typescript/native-preview --registry https://registry.npmjs.org
bun install --frozen-lockfile --registry https://registry.npmjs.org
rm src/lib/lovable-error-reporting.ts
python3 /tmp/browser/vercel-migration/check_flow.py
python3 /tmp/browser/vercel-migration/check_public.py
```

Python/Pillow replaced the inspected branded favicon. A Python script normalized
123 package download URLs in the Bun lockfile, preserving package versions and
integrities. A secret-safe Node probe sent a read-only request to the configured
backend and printed only response status/type, never credentials or room rows.
Further public-page browser checks and log inspection are recorded below.

## Verification and honest limits

- Frozen Bun install succeeded with no changes on the second install.
- Desktop (1280×1800) and mobile (390×844) QR-link prefill checks passed;
  screenshots showed the unchanged UI without horizontal overflow. Invalid
  departure payloads returned HTTP 400 on both checks. No console/page errors.
- Automatic editor validation reported `build OK` after configuration changes.
  This is **not** claimed as a standalone Vercel production artifact build or
  an explicit TypeScript-check run. The editor prohibits manual project builds
  and typechecks; `npm run build` and `npm run typecheck` must run outside it.
- The first automatic Vercel-output validation failed the editor's `dist/`
  requirement; the latest automatic entry reports `build OK`. Generated
  `.vercel/output` was not retained for inspection. Do not mistake this for
  a verified Vercel deployment or configure Vercel to use Lovable's `dist/`.
- New-config local home rendered. A real Create Room click returned the
  app's error state. The server logged `createRoom failed undefined`.
- A direct, read-only request with the injected server settings returned
  **HTTP 530, HTML** from the existing backend. Backend room flows therefore
  could not be verified; they were not replaced with mocks.
- Browser emitted zero console/page errors during that attempt. No loaded app
  script referenced preview auth storage, auth attacher, or removed telemetry.
- Static inspection keeps service-role access in dynamically imported
  server-only code; standalone browser client reads only public VITE settings.
  No completed production-bundle credential scan is claimed.
- Real-device transfer, live Vercel deployment, backend cleanup execution,
  room expiry and post-migration pairing remain unverified in this turn.

## Remaining blockers and pre-existing limitations

### Output-check follow-up

Diagnostics for `br_ece7d8d7-dea6-4124-a7b7-18907e84cabb` confirmed that
Nitro successfully produced `.vercel/output`, but the editor rejected the
missing `dist/` directory. Added a Nitro `compiled` hook in `vite.config.ts`
that mirrors only generated public assets to `dist/`, leaving the complete
Vercel output and server functions untouched. Updated `AGENTS.md`, `README.md`,
and `roadmap.md` accordingly. Automatic validation subsequently reported
`build OK` at 2026-10-27T14:37:10Z. This resolves the directory check, not
Lovable/Vercel server-runtime compatibility or the existing backend blocker.

1. Same-backend external access: Lovable Cloud does not expose the service-role
   key. A supported external server connection is required before Vercel can
   perform the current privileged room operations. No replacement backend was
   created, consistent with the request.
2. Run a real Node 24 production build and TypeScript check outside the editor;
   inspect `.vercel/output` and test the deployed HTTPS URL. No deployment was
   performed and no Vercel credential was requested.
3. Add environment/build-output ignore rules in the export; `.gitignore` is
   protected here. Do not commit `.env` or deployment credentials.
4. Existing IP-based guess limits are not globally atomic and depend on trusted
   proxy headers. Four-digit codes/public Realtime channels remain convenience
   pairing, not strong authentication. No new security guarantees are claimed.
5. Existing TURN credentials are visible to connected browsers by necessity;
   receiving large files still buffers them in browser memory. These pre-existing
   characteristics were not changed as part of deployment integration work.
6. Existing deprecated `inputValidator` warnings and the local Nitro missing
   `VERCEL_OIDC_TOKEN` warning are not application console errors. No paid
   Vercel/OIDC integration is used by DropCode.

## References

- https://vercel.com/kb/guide/deploy-a-tanstack-start-app-to-vercel
- https://nitro.build/deploy/providers/vercel
- https://tanstack.com/start/latest/docs/framework/react/guide/hosting
## Follow-up — 2026-10-27 15:30Z

- **Bug found & fixed:** the `hooks.compiled` key in `vite.config.ts` replaced
  Nitro's Vercel `compiled` hook, so `.vercel/output/config.json` and
  `.vc-config.json` were never written (Vercel would reject the deploy). The
  `dist/` mirror is now registered as a Nitro module hook that runs alongside it.
- `bunx tsgo --noEmit`: clean. `bunx vite build`: success; output contains
  `config.json` (version 3, catch-all to `/__server`) and `.vc-config.json`
  (`nodejs24.x`, Nodejs launcher, streaming).
- Production server run locally via `srvx` (Nitro's documented preview): `/` 200,
  `/favicon.ico` 200, `/room/1234` 307, forged `/api/public/leave` → `{"ok":false}`.
- Client bundle scan: no service-role key; only the library's `sb_secret_` prefix check.
- Backend: Lovable Cloud database is **paused (out of Cloud credits)**; room
  create/join/limit/expiry could not be re-tested. Vercel deploy not performed.
