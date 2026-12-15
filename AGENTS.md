<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use explicit Vite plugins with Nitro's Vercel preset and preserve the custom server entry; mirror compiled public assets to dist for editor validation without moving or replacing Vercel's serverless output.
- Use the standalone public client for no-login Realtime signaling; generated preview/auth helpers stay untouched and outside the active import graph.
- Preserve SQL migrations as the database source of truth; hosting changes must not recreate the backend or replace database-scheduled cleanup.
- Keep Bun as the canonical lockfile manager; npm may run scripts, but must not introduce a competing lockfile.
- Page-hide leaves use a short grace window (room marked pending, reclaimed by the reloaded page, finalized by scheduled cleanup) because browsers cannot tell a refresh from a tab close.
- Serialize device lifecycle transitions in a restricted database RPC with separate per-device pending timestamps; row locks prevent simultaneous departures and reclaims from overwriting membership.
- Authorize room lookup and server-select the device role before signaling; use a high-entropy room capability topic rather than the enumerable pairing code to block direct-URL signaling bypass.
- Generate the standalone SQL setup from all ordered migrations so fresh deployments match the running schema.
