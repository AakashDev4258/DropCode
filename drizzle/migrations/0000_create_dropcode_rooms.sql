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
