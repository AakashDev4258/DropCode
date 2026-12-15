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