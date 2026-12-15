# Vercel migration

## Final production-readiness audit
- [x] Inspect application source, deployment configuration, migrations, and current runtime signals.
- [x] Resume the hosted database with permission and exercise live room lifecycle, cleanup, and security behavior.
- [x] Complete available browser, responsiveness, dependency, log, and production-readiness checks; report unsupported device/deployment tests.
- [x] Fix reproduced pending-close admission, late reclaim, guest cleanup, concurrent departure, and code-named signaling bypass; regression tests pass.
- [ ] Verify independent real-device transfers, file integrity, interruption, and large-file memory behavior — blocked by lack of independent physical devices.

- [x] Resolve editor dist-check without changing Vercel output or app behavior; automatic validation reports build OK at 2026-10-27T14:37:10Z.

- [x] Inspect complete source and current deployment integration.
- [x] Replace unnecessary Lovable build/preview integration without rewriting app behavior.
- [x] Configure Vercel Nitro deployment and document actual environment variables.
- [x] Check public desktop/mobile UI, QR-link prefill, invalid leave payloads and automatic validation; record exact changes and commands.
- [ ] Verify room flows using the same backend externally — local backend recovered and flows pass, but external privileged access remains unavailable.
- [ ] Inspect a Node 24 Vercel production artifact and explicit TypeScript result — manual builds/checks prohibited in editor; run documented commands externally.
- [ ] Add export ignore rules — editor protects .gitignore; instructions are in README.

## Final deployment blocker resolution (2026-12-10)
- [x] Verify Lovable Cloud health, available external connections, and supported external hosting options.
- [x] Inspect Node 24/Bun setup, Nitro/Vercel configuration, environment names, server entry, dependencies, and transfer safeguards.
- [ ] Validate inbound transfer metadata, maximum size, and exact received length without changing the existing wire format.
- [ ] Add transfer regression tests and rerun the room lifecycle tests; check targeted lint and automatic build validation.
- [ ] Record backend/Vercel availability, production-build limits, security findings, and the exact go-live checklist.