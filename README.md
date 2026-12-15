# DropCode

No-login peer-to-peer file and text sharing. TanStack Start, React, TypeScript,
Tailwind CSS, PostgreSQL/Realtime, and WebRTC. Files and messages stay on the
WebRTC DataChannel; the backend stores only room metadata and join-attempt logs.

## Local setup

Use Node.js 24 and Bun 1.4.4 (the repository already uses `bun.lock`). If only
Node and npm are installed, npm can launch Bun without a global installation:

```sh
npx --yes bun@1.4.4 install --frozen-lockfile
cp .env.example .env.local
# Fill in connection settings privately, then:
npm run dev
```

`npm run` executes scripts using the Bun-installed dependencies. Do not run
`npm install` alongside the canonical Bun lockfile or create another lockfile.

## Environment variables

| Variable | Required | Where used |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Browser Realtime client; public build-time value |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser Realtime client; public publishable key only |
| `SUPABASE_URL` | Yes | Server room metadata operations |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only privileged room operations |
| `STUN_URL` | Optional | Comma-separated STUN URLs; defaults to Google's public STUN |
| `TURN_URL` | Optional, with both fields below | Comma-separated TURN URLs |
| `TURN_USERNAME` | Required when using TURN | Relay username |
| `TURN_CREDENTIAL` | Required when using TURN | Relay credential |

Set these privately in Vercel for each applicable environment. Both public
variables must be present at build time. **Never create a `VITE_` service-role
key or place private values in source code.** TURN connection credentials are
deliberately returned to browsers so WebRTC can use the relay; they are not
hidden from users. Prefer restricted/short-lived credentials when available.

Inactive generated helpers also reference `SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_PROJECT_ID`, and preview/cron settings. These are not required by the
active no-login app. `LOVABLE_DB_MIGRATION_URL` is read only by the existing
Drizzle tooling, not by the deployed app. Do not upload migration credentials
to the browser or configure them as runtime variables unnecessarily.

### Existing backend access blocker

This repository uses a Lovable Cloud-managed backend, not a separately owned
backend account. Its service-role key is not exportable through Lovable Cloud.
Do not assume injected sandbox credentials can be copied to Vercel. Keeping
the same backend on Vercel requires a supported external server-access path;
that path has not been established here. No database was created or migrated.
Do not deploy with an invented key or loosen RLS to work around this blocker.

## Vercel Hobby

The Vite config now uses official plugins and Nitro's `vercel` preset, with
Node.js 24 explicitly selected. It retains the custom server entry, server
functions, CSRF protection, and `/api/public/leave` endpoint. It does not build
as a static-only Vite site. No `vercel.json` is necessary: Nitro emits the
Vercel Build Output API structure and Vercel detects TanStack Start.

After compilation, public assets are also copied to `dist/` to satisfy the
editor's output-directory check. The complete Vercel deployment still lives in
`.vercel/output`; this public-assets copy does not make the Node serverless app
deployable on Lovable's different server runtime. Keep Vercel's output settings
unchanged and do not deploy `dist/` as a static-only replacement.

1. Resolve the existing-backend access blocker above.
2. Import the source repository in Vercel and select Node.js 24.
3. Use the detected TanStack Start settings. Install with
   `bun install --frozen-lockfile`; build with `npm run build`. Do not override
   the output directory to `dist` or add SPA fallback rewrites.
4. Set the required variables before building.
5. Run the checks below locally with the same environment, then deploy.
6. Test the resulting HTTPS URL on two real devices: QR/code join, text,
   multiple files, cancellation, leave/rejoin, and expiration. Test TURN on
   restrictive networks if configured.

Hobby is for personal/non-commercial use and has quotas. Free frontend hosting
does not guarantee free backend activity or TURN bandwidth. Database cron
remains in the existing backend; no Vercel Cron endpoint was introduced.

## Verification commands

```sh
npm run typecheck
npm run build
# Optional interactive Vercel deployment, only after backend access is resolved:
npx vercel
```

`npm run preview` remains Vite's local preview command, not proof of the Vercel
serverless runtime. Check Nitro's `.vercel/output/config.json` and function
configuration after an actual production build.

## Export hygiene

The editor protects `.gitignore`, so the following additions must be made in
the exported repository before committing/deploying:

```gitignore
.env
.env.*
!.env.example
.vercel/
```

Exclude editor metadata, dependencies, and generated build output when exporting
source. Never commit populated environment files. Existing migrations remain
unchanged. SQL migrations are authoritative; the intentionally empty Drizzle
schema/snapshots must not be used to schema-push or recreate the database.

## Integration changes

- Removed the Lovable Vite wrapper and browser telemetry helper.
- Replaced the Lovable favicon with a DropCode mark.
- Added a public, no-session Realtime client; generated preview/auth files are
  untouched and unreachable from the active application imports.
- Removed unused account-session attachment; device tokens and CSRF remain.
- Preserved framework versions, UI, transfer/signaling protocol and SQL.
- Normalized Bun download URLs to the public npm registry for portability.

See `DEPLOYMENT-AUDIT.md` for validation results and outstanding blockers.

## Zero-cost backend option: your own free Supabase project

The app needs only standard Supabase features (Postgres, `pg_cron`, Realtime
broadcast/presence), so a free project you own works with no code changes.

1. Create a free project at supabase.com (it pauses after ~7 days without traffic; use **Restore** in its dashboard).
2. In its SQL Editor, run `deploy/supabase-setup.sql` once (tables, RLS with no browser access, locked cleanup function, every-minute cron cleanup).
3. Project Settings → API: copy the URL, the publishable key and the secret (service-role) key into **Vercel env vars only** — never into chat, Git, or a `VITE_` variable.
4. Vercel env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (+ optional STUN/TURN). Deploy.

Existing Lovable Cloud rooms are temporary (10-min TTL), so no data needs migrating.
