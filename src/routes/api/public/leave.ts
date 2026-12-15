import { createFileRoute } from "@tanstack/react-router";

import { leaveRoomWithToken } from "@/lib/rooms.server";

/**
 * Leave endpoint for tab-close / page-unload (sendBeacon/keepalive), where a
 * server-function call would be aborted. Authorization is the server-issued
 * device token, same as the leaveRoom server function.
 */
export const Route = createFileRoute("/api/public/leave")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false }, { status: 400 });
        }
        const { code, deviceToken, grace } = (body ?? {}) as {
          code?: unknown;
          deviceToken?: unknown;
          grace?: unknown;
        };
        if (typeof code !== "string" || typeof deviceToken !== "string") {
          return Response.json({ ok: false }, { status: 400 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const result = await leaveRoomWithToken(supabaseAdmin, code, deviceToken, {
          grace: grace === true,
        });
        return Response.json(result);
      },
    },
  },
});
