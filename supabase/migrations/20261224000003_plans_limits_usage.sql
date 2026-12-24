-- =============================================================================
-- Chai Phase 39 - Migration 3: Plan limits, usage and access checks
-- =============================================================================
-- Plan rules:
--   free     = 0 active connections (cannot use connection calling)
--   pro      = 10 active connections, 15 min/day
--   premium  = 15 active connections, 30 min/day
-- A connection counts when it is active and has a granted voice permission
-- in either direction. Limits are read from subscriptions, never the client.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Daily usage (server writes only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.usage_daily (
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date    date NOT NULL DEFAULT current_date,
  seconds_used  integer NOT NULL DEFAULT 0 CHECK (seconds_used >= 0),
  calls_count   integer NOT NULL DEFAULT 0 CHECK (calls_count >= 0),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE public.usage_daily ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS usage_daily_select_own ON public.usage_daily;
CREATE POLICY usage_daily_select_own ON public.usage_daily
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.usage_daily FROM anon, authenticated;
GRANT SELECT ON public.usage_daily TO authenticated;
GRANT ALL ON public.usage_daily TO service_role;

-- ---------------------------------------------------------------------------
-- 2. Purchased minutes (Rs 25 = 600 seconds, no expiry until used)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.minute_credits (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seconds_total integer NOT NULL CHECK (seconds_total > 0),
  seconds_left  integer NOT NULL CHECK (seconds_left >= 0 AND seconds_left <= seconds_total),
  price_inr     integer NOT NULL DEFAULT 25 CHECK (price_inr >= 0),
  provider      text,
  provider_ref  text,
  purchased_at  timestamptz NOT NULL DEFAULT now(),
  voided_at     timestamptz
);

CREATE INDEX IF NOT EXISTS idx_minute_credits_user
  ON public.minute_credits (user_id, purchased_at DESC);

ALTER TABLE public.minute_credits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS minute_credits_select_own ON public.minute_credits;
CREATE POLICY minute_credits_select_own ON public.minute_credits
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.minute_credits FROM anon, authenticated;
GRANT SELECT ON public.minute_credits TO authenticated;
GRANT ALL ON public.minute_credits TO service_role;

-- ---------------------------------------------------------------------------
-- 3. Plan lookup
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.plan_connection_limit(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan  text;
  v_ok    boolean;
BEGIN
  SELECT (is_active AND NOT is_permanently_blocked)
  INTO v_ok
  FROM public.profiles
  WHERE id = p_user_id;

  IF NOT COALESCE(v_ok, false) THEN
    RETURN 0;
  END IF;

  SELECT plan INTO v_plan
  FROM public.subscriptions
  WHERE user_id = p_user_id AND status = 'active';

  RETURN CASE COALESCE(v_plan, 'free')
    WHEN 'pro'     THEN 10
    WHEN 'premium' THEN 15
    ELSE 0
  END;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Connection limit check (rewritten; old version read settings.plan)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_connection_limit(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit  integer := public.plan_connection_limit(p_user_id);
  v_active integer;
BEGIN
  IF v_limit = 0 THEN
    RETURN false;
  END IF;

  SELECT count(*) INTO v_active
  FROM public.connections c
  WHERE c.status = 'active'
    AND (c.requester_id = p_user_id OR c.owner_id = p_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.voice_permissions vp
      WHERE vp.connection_id = c.id
        AND vp.status = 'granted'
        AND (vp.grantor_id = p_user_id OR vp.grantee_id = p_user_id)
    );

  RETURN v_active < v_limit;
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Voice access check (rewritten)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_voice_access(p_grantor_id uuid, p_grantee_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.voice_permissions vp
    JOIN public.connections c
      ON c.id = vp.connection_id
     AND c.status = 'active'
    JOIN public.voice_profiles v
      ON v.user_id = vp.grantor_id
     AND v.clone_status = 'ready'
     AND v.is_enabled = true
     AND v.is_deleted = false
    JOIN public.profiles gp
      ON gp.id = vp.grantor_id
     AND gp.is_active = true
     AND gp.is_permanently_blocked = false
    JOIN public.profiles ge
      ON ge.id = vp.grantee_id
     AND ge.is_active = true
     AND ge.is_permanently_blocked = false
    WHERE vp.grantor_id = p_grantor_id
      AND vp.grantee_id = p_grantee_id
      AND vp.status = 'granted'
      AND (
        (c.requester_id = vp.grantor_id AND c.owner_id = vp.grantee_id)
        OR
        (c.requester_id = vp.grantee_id AND c.owner_id = vp.grantor_id)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.user_blocks b
        WHERE (b.blocker_id = vp.grantor_id AND b.blocked_id = vp.grantee_id)
           OR (b.blocker_id = vp.grantee_id AND b.blocked_id = vp.grantor_id)
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- 6. Privileges: these helpers are internal only
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.plan_connection_limit(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_connection_limit(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_voice_access(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.plan_connection_limit(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_connection_limit(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_voice_access(uuid, uuid) TO service_role;
