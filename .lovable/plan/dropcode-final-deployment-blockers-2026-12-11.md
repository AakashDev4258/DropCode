# DropCode final deployment blockers

## Scope
- Preserve the current UI, room lifecycle, signaling protocol, backend, and existing outbound WebRTC transfer behavior.
- Do not deploy, migrate, or change database access policies without a supported external backend path.

## Changes
- Harden only inbound transfer validation: reject malformed or oversized file metadata, reject bytes exceeding the declared file size, and mark short transfers failed instead of completed.
- Add focused tests for the inbound limits and completion checks using a mocked DataChannel.
- Re-run existing room lifecycle tests, the transfer tests, targeted lint, dependency scan, and the editor's automatic build validation.

## Verification and limits
- Confirm the current backend health and whether a Vercel integration or supported external server credential is available; report findings without exposing credentials.
- Do not run manual project builds or typechecks in this editor; report the automatic validation signal and leave standalone Node 24/Vercel artifact checks as pending if unavailable.
- Report transfer memory use, lack of independent-device validation, and deployment blockers explicitly; do not claim production readiness.