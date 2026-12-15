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