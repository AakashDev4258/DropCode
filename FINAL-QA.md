# DropCode final production-readiness audit

Audit completed: 9 December 2026 (UTC). Scope: existing application, no UI redesign or transfer-engine rewrite.

## 1. Overall production status

**NOT READY FOR PRODUCTION.** Local live room operations and the corrected lifecycle pass, but a current standalone Node 24 production build, Vercel deployment, and independent real-device transfer validation are not verified. External server access to the existing managed backend is unresolved. Do not interpret an editor validation pass as a Vercel deployment pass.

## 2. Tests and evidence

Tests used the actual running application at localhost and the existing live database. Browser contexts represent separate browser sessions, not independent physical devices. Test-only database rows were removed afterward. QR/copy checks waited for the rendered controls and hydration. Temporary evidence is under `/tmp/browser/final-audit/`; screenshots are included with the downloadable audit.

| Test | Status | Exact steps / evidence |
|---|---|---|
| Homepage | PASS | Opened the running homepage in Chromium; Create Room and Join Room rendered. |
| Room creation | PASS | Clicked Create Room after hydration; navigated to `/room/4771?host=true`; code and 9:58 expiry displayed. |
| Four-digit generation / collision handling | PARTIAL | Actual created codes are four digits. Source uses crypto rejection sampling and primary-key collision retries; exhaustive randomness/collision testing not performed. |
| Valid code / shared-link joining | PASS | Created host, opened `/?join=4771` in another context, confirmed prefill, submitted Join Room, reached room. Earlier live audit also exercised manual code entry. |
| Invalid-code handling | PASS | Submitted 0000 after rendering; received the room error rather than entering a room. |
| QR visibility | PASS | Waited for Copy code and hydration, captured the rendered QR graphic. |
| QR exact content | PASS | Decoded the actual screenshot with zxing-cpp: `http://localhost:8080/?join=4771`, exactly the copied link. This is local-origin correctness, not a production phone-scanner test. |
| Copy code | PASS | Clicked Copy code and read Chromium clipboard: 4771. |
| Copy link / code in link | PASS | Clicked Copy link and read clipboard: `http://localhost:8080/?join=4771`. |
| Two-device limit / third device | PASS | Joined a second browser; attempted a third; received “That room already has two devices connected.” Concurrent join cap also passed the preceding live audit. |
| Host refresh | PASS | Reloaded host; loaded the same room with its saved device credential. |
| Guest refresh | PASS | Reloaded guest; loaded the same room. |
| Simultaneous refresh | PASS | Reloaded host and guest concurrently in Chromium. Database integration test simultaneously marks both devices pending then reclaims both; count stays 2, status paired, both markers clear. |
| Actual tab close / pending state | PASS | Closed the real host tab; read the room row: host pending timestamp and status closing. |
| New guest during solo host pending close | PASS | Closed a solo host tab and immediately submitted its code from a new browser; admission rejected. |
| Closing-device slot cannot be stolen | PASS | Pending departures retain membership. Admission requires waiting status, no pending markers, count below 2, and future expiry in the conditional write. Solo-host live admission and paired pending-slot integration tests passed. |
| Strict 15-second reclaim | PASS | Browser returned with original host credential after a real 17-second wait and was rejected. Integration tests also set a 16-second-old marker and reject reclaim. Fresh reclaim succeeds. |
| Scheduled tab-close finalization | PASS | Polled only the test room after closing the tab. Scheduler removed it; observed runs completed after 32.6s and 77.5s. The 15-second authorization deadline is strict; physical deletion waits for the next minute cleanup cycle and network observation. |
| Active-room preservation | PASS | Called restricted cleanup with an unexpired paired test room; row survived. Concurrent reclaims preserved active membership. |
| Expired-room unusable | PASS | Set isolated test room expiry in the past; its legitimate token was denied by the lifecycle/lookup authorization operation. Earlier live join-expiry test also rejected expired admission. |
| Scheduled expiry deletion | PASS | Inserted an expired isolated row and polled it without invoking cleanup; automatic job deleted it in 58.0s. |
| Guest cleanup | PASS | A guest marker older than 15 seconds was finalized: count 1, guest token null, host preserved, waiting status. |
| Guest explicit leave | PASS | Clicked guest Leave room; third browser then joined the freed slot. |
| Host explicit leave | PASS | Clicked host Leave room; room became unavailable. |
| Simultaneous explicit leaves | PASS | Issued both credentialed leaves concurrently; room was deleted. Row locking serializes membership changes. |
| Stale/forged departure | PASS | Real leave endpoint rejected forged credential with `{ok:false}`. Integration test verified stale guest token cannot affect a replacement guest. |
| No duplicate/inconsistent membership | PARTIAL | Concurrent refresh/leave and join tests kept expected count/status. Not a sustained load/stress test. |
| Direct room URL bypass | PASS | Opened valid room URL without token, then with fabricated token and `host=true`; both denied before signaling. |
| Signaling-topic enumeration bypass | PASS | Live WebSocket frames used `realtime:dropcode-` followed by a 64-hex capability, not the four digits. Topic is returned only after server token authorization; the server selects host/guest role. |
| Code guessing / rate limiting | PARTIAL | Repeated invalid-code submissions, waiting for each completed server response, triggered “Too many attempts.” Distributed guessing, header spoofing, and concurrent quota overshoot remain limitations. |
| API validation | PASS | Non-string code/token request returned HTTP 400. Well-formed forged token returned false and left room intact. |
| Backend connection / create/delete | PASS | Actual UI and live database tests performed creation, reads, conditional changes and deletion. |
| Database RLS / grants / indexes | PASS | Prior same-audit inspection: rooms/join_attempts RLS enabled, no anon policies, expiry and attempt indexes present. Anonymous room reads were empty and cleanup RPC rejected. New lifecycle RPC grants only service_role. |
| Cleanup scheduling | PASS | Observed automatic deletion without calling cleanup. Existing minute schedule unchanged; cron internals were not directly readable. |
| Backend/server logs | PARTIAL | Available dev-server output has no room-operation errors in completed final flows. Database provider-wide logs and Vercel logs not inspected. |
| Error handling | PARTIAL | Invalid codes, malformed API payloads and forged actions verified. Persistent database outages and all network-failure paths not exhaustively injected. |
| No file/message server storage | PARTIAL | Source keeps transfer contents on RTCDataChannel; signaling carries only hello/offer/answer/ice/bye and database stores metadata/attempts. No MongoDB integration. Real file-transfer network capture not performed. |
| Privileged credentials in served client code/network | PASS | Compared private key in memory against 12 loaded resource responses and client request headers/bodies; no matches. No credential printed or saved to evidence. Server-only dynamic client import preserved. |
| Privileged credentials in production bundles | NOT TESTED | No current production artifact produced in this environment. Must scan external production assets without printing secrets. |
| Environment configuration | PARTIAL | Active browser variables: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Server: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Private external credential unavailable for this managed backend. |
| Denial-of-service protections | PARTIAL | Join throttling verified; room creation has no dedicated quota and short-code guessing is not globally atomic. No adversarial load test. |
| Dependencies | PARTIAL | Bun audit after fixes has no high/critical findings; moderate esbuild and minimatch advisories remain in tooling dependencies. |
| Desktop layout | PASS | Chromium 1280×1800; no horizontal overflow; screenshot inspected. |
| Tablet layout | PASS | Chromium 768×1024; no horizontal overflow; screenshot inspected. |
| Phone layout | PASS | Chromium 390×844; no horizontal overflow; screenshot inspected. Room screenshot also inspected on desktop; physical phone room UI not verified. |
| Chrome / Chromium | PASS | All completed browser checks used bundled Chromium. |
| Firefox | NOT TESTED | No Firefox run completed. |
| Safari | NOT TESTED | No Safari device available. |
| Physical QR scanner compatibility | NOT TESTED | Image decoding passed; camera scan on physical phone still required. |
| Clipboard permission denied | NOT TESTED | Granted local Chromium clipboard permission; denial behavior not exercised. |
| File picker / drag-and-drop | NOT TESTED | Live transfer controls require a connected data channel; no independent-device connection available. Source unchanged. |
| Browser console / runtime errors | PASS | Final room and lifecycle browser flows reported zero app console/page errors. Script-only target-close warnings during teardown were not counted as app failures. |
| Failed network requests | PARTIAL | Expected unload/navigation abort observed earlier. Full transfer and production network paths not tested. |
| Configured lint | FAIL | `eslint .` timed out. Explicit source/config lint completed with 259 formatting errors and 6 refresh-export warnings; no other errors. Changed application/test files pass targeted ESLint after formatting; unrelated source not reformatted. |
| Automatic editor build/type validation | PASS | Latest available build log after changes reports build OK. |
| Explicit TypeScript command | NOT TESTED | Editor runs automatic checks; manual project typechecks are prohibited here. Run `bun run typecheck` externally. |
| Current standalone Node 24 production build | NOT TESTED | Manual app builds prohibited here. Prior artifact success is historical, not validation of these latest changes. |
| Nitro/Vercel configuration | PARTIAL | Existing preset, Node 24 output, additive public-assets mirror and custom server entry preserved. Current generated Vercel artifact not inspected. |
| Production HTTPS/WSS / API origin | NOT TESTED | App requests are same-origin and no localhost URL is hardcoded for production; actual deployed HTTPS/WSS not tested. |
| Vercel deployment / external backend operation | NOT TESTED | No deployment credentials/access or verified same-backend privileged connection. |
| TURN configuration | PARTIAL | Inspection: all three optional variables required; corrected hasTurn flag to match. Live relay connectivity not exercised; TURN credentials necessarily reach peers and need restricted/short-lived issuance. |
| Real text both directions | NOT TESTED | No independent physical-device transfer in this audit. |
| Single image transfer | NOT TESTED | Same limitation. |
| Multiple-file transfer | NOT TESTED | Same limitation. |
| PDF transfer | NOT TESTED | Same limitation. |
| Video transfer | NOT TESTED | Same limitation. |
| Large file / browser memory | NOT TESTED | Receiver currently accumulates chunks in memory; do not promise a 4GB transfer on phones without testing. |
| Transfer progress | NOT TESTED | No real transfer. |
| Transfer speed | NOT TESTED | No real transfer. |
| Transfer cancellation | NOT TESTED | No real transfer. |
| Connection interruption / recovery | NOT TESTED | No real-device network interruption. |
| Refresh during transfer | NOT TESTED | Room refresh passed; in-flight payload behavior not verified. |
| Received-file integrity | NOT TESTED | No new independent-device transfer/hash comparison. |

## 3. Bugs found and fixed

1. **Admission during host closing:** grace writes previously did not set closing status; a solo pending host still looked waiting. Fix: atomic lifecycle operation marks closing, and admission conditional write checks status, pending markers and expiry. Actual tab-close/new-guest test rejected admission.
2. **Late reclaim:** reclaim had no 15-second deadline and depended on cron timing. Fix: database clock deadline checked under row lock. Real 17-second return and 16-second-old-marker integration checks denied reclaim.
3. **Shared marker race / abandoned guest never freed:** one pending_role could overwrite simultaneous departures; old guest cleanup retained device count 2 and token. Fix: separate host/guest timestamps and serialized token-authorized transitions; cleanup nulls abandoned guest and decrements count. Concurrent refresh, stale-token and cleanup tests pass.
4. **Read-then-write leave race:** old token checks and updates were separate; a late request could act on changed membership. Fix: one restricted row-locked RPC verifies and mutates membership together. Simultaneous leaves and replacement-guest protection pass.
5. **Direct URL / public code-named signaling bypass:** page lookup required no device credential, role came from query string, public Realtime topic was enumerable. Fix: credentialed POST lookup reclaims and server-selects role before signaling; topic is a SHA-256 capability derived from a random 192-bit host credential. No file-transfer protocol changed. Live unauthorized page checks denied access and WebSocket capability topic observed.
6. **Standalone setup incomplete:** fresh-backend SQL omitted migration 0003. Regenerated from migrations 0000–0004. Existing backend was preserved; no new database created.
7. **Dependency advisories:** updated compatible transitive releases, Vite 8.1.5→8.1.7, and unused direct Zod 3→4.6.7. No application Zod imports existed. New audit has only moderate esbuild/minimatch tooling findings. No framework/Nitro rewrite.
8. **Partial TURN indicator:** hasTurn previously checked URL alone; now it requires URL, username and credential, matching the offered configuration.

Persistent tests: `src/lib/rooms.server.test.ts` and `src/lib/room-lifecycle.integration.test.ts`: **8 pass, 0 fail**. Backend test credentials are read privately at runtime, never embedded.

## 4. Remaining issues

- **High / deployment blocker:** Existing managed backend's privileged key is unavailable externally. Preserve this backend; establish a supported external server-access path before claiming Vercel readiness. No replacement database was created. A user-owned backend migration is an explicit separate decision, not an audit fix.
- **High / validation blocker:** Latest production artifact, Vercel HTTPS/WSS and real-device transfer/integrity checks remain unverified.
- **Medium / accepted UX limitation requiring threat review:** Four digits remain convenience pairing, not authentication. An attacker who guesses a live waiting code can still join legitimately before the intended guest. IP limits reduce guessing but do not defeat distributed traffic or guarantee globally atomic quotas. Do not use this for sensitive transfers with untrusted participants. Stronger user-confirmed pairing would be a separate scoped change.
- **Medium / resource risk:** No dedicated room-creation throttle; adversarial creation can consume room codes/backend resources. Receiving large files buffers them in memory. Stress limits need measurement before broad public launch.
- **Medium / dependencies:** Moderate esbuild development-server and minimatch tooling advisories remain. Upstream compatible upgrades must be verified; do not blindly force incompatible major overrides. No high/critical advisories remain in final Bun audit.
- **Low / hygiene:** Whole-source lint has unrelated existing formatting failures and 6 refresh-export warnings; touched files pass. Standalone production command checks still required.
- **Operational:** Cleanup runs each minute, so abandoned metadata can remain beyond 15 seconds until a job runs. Reclaim expires strictly at 15 seconds; host pending blocks admission. Backend availability depends on its operating allowance. In-flight P2P transfers are not server-revoked by deleting metadata.
- **TURN:** Static relay credentials intentionally offered to browsers are not server secrets once offered. Use restricted short-lived credentials for public deployment; no relay service was configured/tested here.

The deep scanner returned two errors: code/channel bypass and short-code guessing. Its claim that anon can read rooms is contradicted by RLS and live anon checks; the code/channel bypass itself was real and fixed. The four-digit guessing risk remains deliberately disclosed, not marked fully secure. No rescan claiming all findings cleared was performed.

## 5. Exact changes / commands

Application: `src/lib/rooms.functions.ts`, `src/lib/rooms.server.ts`, `src/lib/signaling.ts`, `src/hooks/useDropRoom.ts`, `src/routes/room.$code.tsx`.

Database: migration `0004_atomic_device_lifecycle.sql`, tool-managed journal/snapshot, regenerated backend types and migration configuration bracket access. Deployment: `deploy/supabase-setup.sql`. Dependencies: `package.json`, `bun.lock`. Tests and documentation: both test files, `AGENTS.md`, `roadmap.md`, this report. No transfer-engine or UI-design changes.

Commands: live Python Playwright flow/lifecycle/extended/signaling scripts; zxing-cpp image decode; `bun test src/lib/rooms.server.test.ts src/lib/room-lifecycle.integration.test.ts`; `bun audit --json`; compatible named `bun update`; `bun add -d vite@8.1.7`; `bun add zod@4.6.7`; targeted Prettier; targeted ESLint and explicit whole-source ESLint. `@types/bun` was briefly installed, then removed after global type conflict; tests use node:test. Manual production builds/typechecks were not run.

## 6. Deployment checklist and recommendation

1. Establish private server access to the **existing** backend from Vercel. Never put a privileged key in a VITE variable, source archive, Git, client code or this report.
2. Set public VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY, and private SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in Vercel settings. Match both to the same backend. Existing migration tooling variable is not required in production. Optional STUN_URL, TURN_URL, TURN_USERNAME and TURN_CREDENTIAL only if configured.
3. Existing database already received migration 0004. Apply only missing incremental migrations on an existing installation; never run the full fresh setup against it. Fresh setup includes all migrations but was not executed against a fresh external backend here.
4. Use Node 24, Bun canonical lockfile, `bun install --frozen-lockfile`, `bun run typecheck`, `bun run lint`, `bun run build` outside this editor. Review current `.vercel/output/config.json`, server function metadata and public assets. Preserve Nitro output; dist is only the editor mirror.
5. Keep `.env`, credentials, dependency folders and generated output out of exported source/Git. Add ignore rules in the export where needed; protected editor ignore settings were not altered.
6. Review remaining code-guessing/creation-abuse risk and dependency warnings before broad public launch.
7. Deploy to Vercel, verify HTTPS/WSS, API operations, room refresh/close, minute cleanup and no privileged credential in final browser assets.
8. Use a phone and laptop on the deployed site: QR scan, text both ways, image/PDF/video, multiple files, large file, progress/speed, cancel, disconnect/recovery, refresh mid-transfer. Compare SHA-256 of originals and received files. Repeat across Chrome/Firefox/Safari where available.

**Can you publish right now?** Not responsibly as a fully verified Vercel production service; hold go-live until the external backend path, latest build/deployment and real-device tests pass.

**Backend/database production-ready?** Tested metadata operations, authorization and cleanup pass; independent Vercel access and public abuse/load behavior are not yet verified.

**Secure enough for public use?** Stronger than before, but not a guarantee for sensitive use: short-code admission and resource-abuse risks remain. No-login UX was preserved.

**Actual device-to-device transfer works?** Not verified anew in this audit. Earlier user-reported testing is not a substitute for testing this final deployment.

**Vercel deployment verified?** No.

**Final recommendation:** Preserve the existing UI, transfer engine and backend; finish the external access/build/deployment and two-physical-device checklist before public go-live.