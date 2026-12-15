REVOKE EXECUTE ON FUNCTION public.cleanup_expired_rooms() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_rooms() TO service_role;