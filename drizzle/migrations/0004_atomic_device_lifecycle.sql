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