-- =============================================================================
-- Chai Phase 39 - Migration 6: Legacy freeze and final checks
-- =============================================================================
-- No data is deleted. Old tables stay, but no API role can read or write them.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. call_patterns -> call_patterns_legacy
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.call_patterns') IS NOT NULL
     AND to_regclass('public.call_patterns_legacy') IS NULL THEN
    ALTER TABLE public.call_patterns RENAME TO call_patterns_legacy;
  END IF;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.call_patterns_legacy') IS NOT NULL THEN
    DROP POLICY IF EXISTS users_manage_own_call_patterns ON public.call_patterns_legacy;
    ALTER TABLE public.call_patterns_legacy ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.call_patterns_legacy FROM anon, authenticated;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. contacts_deprecated: remove leftover API policies (grants already gone)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.contacts_deprecated') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users can view own contacts" ON public.contacts_deprecated;
    DROP POLICY IF EXISTS "Users can insert own contacts" ON public.contacts_deprecated;
    DROP POLICY IF EXISTS "Users can update own contacts" ON public.contacts_deprecated;
    DROP POLICY IF EXISTS "Users can delete own contacts" ON public.contacts_deprecated;
    ALTER TABLE public.contacts_deprecated ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.contacts_deprecated FROM anon, authenticated;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Old cleanup functions: backend only, keep schedule-free
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.cleanup_expired_tokens() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cleanup_expired_summaries() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_tokens() TO service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_summaries() TO service_role;

-- ---------------------------------------------------------------------------
-- 4. Comments for future phases
-- ---------------------------------------------------------------------------
COMMENT ON TABLE public.connections IS
  'One row per unordered pair. Status: pending, active, rejected, revoked, blocked. All writes via RPC.';
COMMENT ON TABLE public.voice_permissions IS
  'Directional: grantor owns the voice, grantee may use it. One row per direction.';
COMMENT ON TABLE public.call_sessions IS
  'The calls table. Created only by start_connection_call after access checks.';
COMMENT ON VIEW public.connection_profiles IS
  'Connection-facing read model. Hides user IDs, email, voice IDs and paths.';
COMMENT ON VIEW public.call_history IS
  'Per-user call history. Only calls the user joined.';
