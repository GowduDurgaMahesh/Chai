-- =============================================================================
-- Chai - Migration 13: Contact connection call authorization
-- =============================================================================
-- A contact call is allowed only after the server checks every rule below.
-- The client cannot skip a check by calling an RPC or the AI backend directly.
--
-- Checks (in order):
--   1. Caller is authenticated.
--   2. Connection exists and caller is a party.
--   3. Connection is active.
--   4. Caller account is active and has no safety restriction.
--   5. Voice owner account is active and has no safety restriction.
--   6. No block exists between the two people (user block or system block).
--   7. Voice owner has a ready, not deleted voice.
--   8. Voice owner has enabled the voice.
--   9. Voice permission exists in the correct direction (owner -> caller)
--      and is granted.
--  10. Both subscriptions allow connection calls (active pro / premium).
--  11. Connection count is within both users' plan limits.
--  12. Caller has daily minutes left for today.
--  13. Neither person is already in an active call (checked in start).
--
-- The AI backend uses authorize_connection_call() on every turn, so a call
-- stops if access is revoked, the voice is disabled, a block is added, or the
-- plan ends while the call is running.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Daily call seconds allowed by an active subscription
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.plan_call_seconds(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan text;
BEGIN
  SELECT s.plan INTO v_plan
  FROM public.subscriptions s
  WHERE s.user_id = p_user_id
    AND s.status = 'active'
    AND (s.current_period_end IS NULL OR s.current_period_end > now());

  RETURN CASE COALESCE(v_plan, 'free')
    WHEN 'pro'     THEN 15 * 60
    WHEN 'premium' THEN 30 * 60
    ELSE 0
  END;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Shared authorization check for one connection and one caller
--    Returns the voice owner id. Raises a stable error code on failure.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assert_connection_call_allowed(
  p_connection_id uuid,
  p_caller_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v            public.connections%ROWTYPE;
  v_owner      uuid;
  v_user       uuid;
  v_limit      integer;
  v_active     integer;
  v_perm       text;
  v_voice      public.voice_profiles%ROWTYPE;
  v_profile    record;
  v_used       integer;
  v_daily      integer;
BEGIN
  IF p_caller_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF p_caller_id NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;
  IF v.status <> 'active' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;

  v_owner := CASE WHEN v.requester_id = p_caller_id THEN v.owner_id ELSE v.requester_id END;

  -- Requester account: exists, active, not blocked, no safety restriction.
  SELECT is_active, is_permanently_blocked INTO v_profile
  FROM public.profiles WHERE id = p_caller_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;
  IF v_profile.is_permanently_blocked THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;
  IF NOT v_profile.is_active THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  -- Voice owner account: exists, active, not blocked, no safety restriction.
  SELECT is_active, is_permanently_blocked INTO v_profile
  FROM public.profiles WHERE id = v_owner;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;
  IF v_profile.is_permanently_blocked THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;
  IF NOT v_profile.is_active THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.safety_alerts sa
    WHERE sa.user_id IN (p_caller_id, v_owner)
      AND sa.alert_number >= 3
  ) THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;

  -- Block in either direction. Permanent system blocks are safety restrictions.
  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = p_caller_id AND b.blocked_id = v_owner)
       OR (b.blocker_id = v_owner AND b.blocked_id = p_caller_id)
  ) THEN
    IF EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE ((b.blocker_id = p_caller_id AND b.blocked_id = v_owner)
          OR (b.blocker_id = v_owner AND b.blocked_id = p_caller_id))
        AND b.block_type = 'system_permanent'
    ) THEN
      RAISE EXCEPTION 'SAFETY_RESTRICTED';
    END IF;
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  -- Voice owner's voice must exist and be usable.
  SELECT * INTO v_voice FROM public.voice_profiles WHERE user_id = v_owner;
  IF NOT FOUND OR v_voice.is_deleted OR v_voice.clone_status <> 'ready' THEN
    RAISE EXCEPTION 'VOICE_UNAVAILABLE';
  END IF;
  IF NOT v_voice.is_enabled THEN
    RAISE EXCEPTION 'VOICE_DISABLED';
  END IF;

  -- Permission for this connection, correct direction: owner -> caller.
  SELECT status INTO v_perm
  FROM public.voice_permissions
  WHERE connection_id = p_connection_id
    AND grantor_id = v_owner
    AND grantee_id = p_caller_id;
  IF v_perm IS NULL OR v_perm <> 'granted' THEN
    RAISE EXCEPTION 'VOICE_ACCESS_DENIED';
  END IF;

  -- Subscription and connection limit for both people.
  FOREACH v_user IN ARRAY ARRAY[p_caller_id, v_owner] LOOP
    IF public.plan_call_seconds(v_user) = 0 THEN
      RAISE EXCEPTION 'PLAN_REQUIRED';
    END IF;
    v_limit := public.plan_connection_limit(v_user);
    IF v_limit = 0 THEN
      RAISE EXCEPTION 'PLAN_REQUIRED';
    END IF;

    SELECT count(*) INTO v_active
    FROM public.connections c
    WHERE c.status = 'active'
      AND (c.requester_id = v_user OR c.owner_id = v_user)
      AND EXISTS (
        SELECT 1 FROM public.voice_permissions vp
        WHERE vp.connection_id = c.id
          AND vp.status = 'granted'
          AND (vp.grantor_id = v_user OR vp.grantee_id = v_user)
      );

    IF v_active > v_limit THEN
      RAISE EXCEPTION 'CONNECTION_LIMIT_REACHED';
    END IF;
  END LOOP;

  -- Daily minutes for the caller come from the active subscription.
  v_daily := public.plan_call_seconds(p_caller_id);
  IF v_daily = 0 THEN
    RAISE EXCEPTION 'PLAN_REQUIRED';
  END IF;
  SELECT COALESCE(seconds_used, 0) INTO v_used
  FROM public.usage_daily
  WHERE user_id = p_caller_id AND usage_date = current_date;
  IF COALESCE(v_used, 0) >= v_daily THEN
    RAISE EXCEPTION 'DAILY_LIMIT_REACHED';
  END IF;

  RETURN v_owner;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Start a connection call (server-only authorization, new call session)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.start_connection_call(p_connection_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v       public.connections%ROWTYPE;
  v_owner uuid;
  v_id    uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v_uid NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;
  IF v.status <> 'active' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;

  v_owner := public.assert_connection_call_allowed(p_connection_id, v_uid);

  IF EXISTS (
    SELECT 1
    FROM public.call_participants cp
    JOIN public.call_sessions cs ON cs.id = cp.session_id
    WHERE cp.user_id IN (v_uid, v_owner)
      AND cs.ended_at IS NULL
  ) THEN
    RAISE EXCEPTION 'CALL_ALREADY_ACTIVE';
  END IF;

  INSERT INTO public.call_sessions
    (connection_id, call_type, voice_owner_id, status, initiated_at, connected_at)
  VALUES
    (p_connection_id, 'connection_voice', v_owner, 'active', now(), now())
  RETURNING id INTO v_id;

  INSERT INTO public.call_participants
    (session_id, user_id, role, join_status, joined_at)
  VALUES
    (v_id, v_uid, 'caller', 'joined', now()),
    (v_id, v_owner, 'receiver', 'joined', now());

  RETURN v_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Backend check for an active call turn (service role only)
--    Returns the voice owner id. Re-runs all connection call checks so a
--    running call stops at once after revoke, disable, block or plan loss.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.authorize_connection_call(
  p_call_id uuid,
  p_user_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_call   public.call_sessions%ROWTYPE;
  v_caller uuid;
  v_owner  uuid;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v_call FROM public.call_sessions WHERE id = p_call_id;
  IF NOT FOUND OR v_call.ended_at IS NOT NULL OR v_call.status <> 'active' THEN
    RAISE EXCEPTION 'CALL_NOT_ACTIVE';
  END IF;

  SELECT cp.user_id INTO v_caller
  FROM public.call_participants cp
  WHERE cp.session_id = p_call_id AND cp.role = 'caller';
  IF v_caller IS NULL OR v_caller <> p_user_id THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;

  IF v_call.connection_id IS NULL THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;

  v_owner := public.assert_connection_call_allowed(v_call.connection_id, p_user_id);
  IF v_owner <> v_call.voice_owner_id THEN
    RAISE EXCEPTION 'VOICE_ACCESS_DENIED';
  END IF;

  RETURN v_owner;
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. End a call and record daily usage for the caller
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.end_call(p_call_id uuid, p_reason text DEFAULT 'user_hangup')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_duration integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.call_participants
    WHERE session_id = p_call_id AND user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;

  UPDATE public.call_sessions
  SET status = 'completed',
      ended_at = now(),
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      ),
      end_reason = COALESCE(p_reason, 'user_hangup')
  WHERE id = p_call_id AND ended_at IS NULL
  RETURNING duration_seconds INTO v_duration;

  IF FOUND THEN
    INSERT INTO public.usage_daily (user_id, usage_date, seconds_used, calls_count, updated_at)
    SELECT cp.user_id, current_date, COALESCE(v_duration, 0), 1, now()
    FROM public.call_participants cp
    WHERE cp.session_id = p_call_id AND cp.role = 'caller'
    ON CONFLICT (user_id, usage_date) DO UPDATE
    SET seconds_used = public.usage_daily.seconds_used + EXCLUDED.seconds_used,
        calls_count   = public.usage_daily.calls_count + 1,
        updated_at    = now();
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.plan_call_seconds(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.assert_connection_call_allowed(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.authorize_connection_call(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.start_connection_call(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.end_call(uuid, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.plan_call_seconds(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.authorize_connection_call(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.start_connection_call(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_call(uuid, text) TO authenticated;
