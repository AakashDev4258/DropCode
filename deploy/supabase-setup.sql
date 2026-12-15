-- DropCode: one-time setup. Generated from all ordered source migrations.
-- Apply only to a fresh backend; existing installations use incremental migrations.

-- ===== drizzle/migrations/0000_create_dropcode_rooms.sql =====
-- Temporary room metadata only. No file contents, chunks or messages are ever stored.
CREATE TABLE public.rooms (
  code TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting',
  device_count INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX rooms_expires_at_idx ON public.rooms (expires_at);

-- Join attempt log for rate limiting (no personal content, pruned continuously).
CREATE TABLE public.join_attempts (
  id BIGSERIAL PRIMARY KEY,
  client_key TEXT NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX join_attempts_lookup_idx ON public.join_attempts (client_key, attempted_at DESC);

-- All access happens through trusted server functions using the service role.
GRANT ALL ON public.rooms TO service_role;
GRANT ALL ON public.join_attempts TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.join_attempts_id_seq TO service_role;

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.join_attempts ENABLE ROW LEVEL SECURITY;

-- No policies for anon/authenticated: browsers cannot read or write room metadata directly.

CREATE OR REPLACE FUNCTION public.cleanup_expired_rooms()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH d AS (DELETE FROM public.rooms WHERE expires_at < now() RETURNING 1)
  SELECT NULL::void FROM d LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_rooms() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_rooms() TO service_role;


-- ===== drizzle/migrations/0001_lock_cleanup_function.sql =====
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_rooms() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_rooms() TO service_role;

-- ===== drizzle/migrations/0002_add_device_tokens_and_cron_cleanup.sql =====
-- lovable-cron-fallback-reviewed: expired-room metadata cleanup is genuinely time-based; user explicitly requested immediate server-side cleanup, join-time check already blocks usage, cron only removes stale rows.
ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS host_token TEXT,
  ADD COLUMN IF NOT EXISTS guest_token TEXT;

CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'dropcode-cleanup-expired-rooms',
  '* * * * *',
  $$SELECT public.cleanup_expired_rooms();$$
)
WHERE NOT EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'dropcode-cleanup-expired-rooms'
);

-- ===== drizzle/migrations/0003_unload_close_grace.sql =====
-- Reload-safe unload cleanup. A page-hide leave used to delete the room
-- immediately, so a browser refresh destroyed the room. Unload leaves now mark
-- the room "closing" with a short grace window; the room page re-asserts its
-- device token on load to cancel it, and the scheduled cleanup finalizes real
-- tab closures.
ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS pending_leave_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS pending_role TEXT;

CREATE OR REPLACE FUNCTION public.cleanup_expired_rooms()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.rooms
  WHERE expires_at < now()
     OR (pending_role = 'host' AND pending_leave_at < now() - interval '15 seconds');

  UPDATE public.rooms
  SET status = CASE WHEN device_count >= 2 THEN 'paired' ELSE 'waiting' END,
      guest_token = CASE WHEN device_count >= 2 THEN guest_token ELSE NULL END,
      device_count = CASE WHEN device_count >= 2 THEN device_count ELSE 1 END,
      pending_role = NULL,
      pending_leave_at = NULL
  WHERE pending_role = 'guest' AND pending_leave_at < now() - interval '15 seconds';
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_rooms() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_rooms() TO service_role;

-- ===== drizzle/migrations/0004_atomic_device_lifecycle.sql =====
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS host_pending_at timestamptz, ADD COLUMN IF NOT EXISTS guest_pending_at timestamptz;
UPDATE public.rooms SET host_pending_at = CASE WHEN pending_role = 'host' THEN pending_leave_at END, guest_pending_at = CASE WHEN pending_role = 'guest' THEN pending_leave_at END WHERE pending_leave_at IS NOT NULL;
COMMENT ON COLUMN public.rooms.pending_role IS 'DEPRECATED: independent host_pending_at and guest_pending_at replace the shared departure marker';
COMMENT ON COLUMN public.rooms.pending_leave_at IS 'DEPRECATED: independent host_pending_at and guest_pending_at replace the shared departure timestamp';

CREATE OR REPLACE FUNCTION public.device_room_transition(p_code text, p_token text, p_action text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.rooms%ROWTYPE; is_host boolean; pending_at timestamptz;
BEGIN
  IF p_code !~ '^[0-9]{4}$' OR length(p_token) < 16 OR p_action NOT IN ('grace','reclaim','leave') THEN RETURN false; END IF;
  SELECT * INTO r FROM public.rooms WHERE code = p_code FOR UPDATE;
  IF NOT FOUND OR r.expires_at <= clock_timestamp() THEN RETURN false; END IF;
  is_host := r.host_token = p_token;
  IF NOT coalesce(is_host, false) AND r.guest_token IS DISTINCT FROM p_token THEN RETURN false; END IF;
  pending_at := CASE WHEN is_host THEN r.host_pending_at ELSE r.guest_pending_at END;
  IF p_action = 'reclaim' THEN
    IF pending_at IS NOT NULL AND pending_at <= clock_timestamp() - interval '15 seconds' THEN RETURN false; END IF;
    IF NOT is_host AND r.host_pending_at <= clock_timestamp() - interval '15 seconds' THEN RETURN false; END IF;
    UPDATE public.rooms SET
      host_pending_at = CASE WHEN is_host THEN NULL ELSE host_pending_at END,
      guest_pending_at = CASE WHEN is_host THEN guest_pending_at ELSE NULL END,
      status = CASE WHEN (is_host AND guest_pending_at IS NOT NULL) OR (NOT is_host AND host_pending_at IS NOT NULL) THEN 'closing' WHEN device_count = 2 THEN 'paired' ELSE 'waiting' END,
      pending_role = NULL, pending_leave_at = NULL WHERE code = p_code;
    RETURN true;
  ELSIF p_action = 'grace' THEN
    UPDATE public.rooms SET
      host_pending_at = CASE WHEN is_host THEN coalesce(host_pending_at, clock_timestamp()) ELSE host_pending_at END,
      guest_pending_at = CASE WHEN is_host THEN guest_pending_at ELSE coalesce(guest_pending_at, clock_timestamp()) END,
      status = 'closing' WHERE code = p_code;
    RETURN true;
  ELSIF is_host THEN
    DELETE FROM public.rooms WHERE code = p_code;
  ELSE
    UPDATE public.rooms SET guest_token = NULL, guest_pending_at = NULL, device_count = 1,
      status = CASE WHEN host_pending_at IS NOT NULL THEN 'closing' ELSE 'waiting' END,
      pending_role = NULL, pending_leave_at = NULL WHERE code = p_code;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.device_room_transition(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.device_room_transition(text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.cleanup_expired_rooms()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.rooms WHERE expires_at <= now() OR host_pending_at <= now() - interval '15 seconds';
  UPDATE public.rooms SET guest_token = NULL, guest_pending_at = NULL, device_count = 1,
    status = CASE WHEN host_pending_at IS NOT NULL THEN 'closing' ELSE 'waiting' END,
    pending_role = NULL, pending_leave_at = NULL
    WHERE guest_pending_at <= now() - interval '15 seconds';
  DELETE FROM public.join_attempts WHERE attempted_at < now() - interval '1 hour';
$$;
REVOKE ALL ON FUNCTION public.cleanup_expired_rooms() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_rooms() TO service_role;