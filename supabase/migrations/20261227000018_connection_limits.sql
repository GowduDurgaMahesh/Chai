-- =============================================================================
-- Chai - Migration 18: Subscription-based Contact Connection limits
-- =============================================================================
-- An active connection counts for a user when a granted voice permission
-- exists on it in either direction. One-way access is enough.
--
--   free     -> 0 connected contacts (profile, voice, share link and received
--               requests still work; no Contact Connection calling)
--   pro      -> 10 connected contacts
--   premium  -> 15 connected contacts
--
-- plan_connection_limit() returns the limit only for an active, non-expired
-- subscription on an active, non-blocked account. grant_voice_access() checks
-- both people before it inserts a grant and takes one transaction-scoped
-- advisory lock per user (sorted user-id order, to avoid deadlocks) so two
-- concurrent grants cannot both pass the count and exceed the limit.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Plan limit: active, non-expired paid subscription only
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.plan_connection_limit(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_user_id
      AND is_active
      AND NOT is_permanently_blocked
  ) THEN
    RETURN 0;
  END IF;

  SELECT plan INTO v_plan
  FROM public.subscriptions
  WHERE user_id = p_user_id
    AND status = 'active'
    AND (current_period_end IS NULL OR current_period_end > now());

  RETURN CASE COALESCE(v_plan, 'free')
    WHEN 'pro'     THEN 10
    WHEN 'premium' THEN 15
    ELSE 0
  END;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Grant voice access: check both people under per-user locks
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.grant_voice_access(p_connection_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid       uuid := auth.uid();
  v           public.connections%ROWTYPE;
  v_grantee   uuid;
  v_existing  text;
  v_limit     integer;
  v_count     integer;
  v_user      uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v.status <> 'active' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;
  IF v_uid NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;

  v_grantee := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v_uid AND b.blocked_id = v_grantee)
       OR (b.blocker_id = v_grantee AND b.blocked_id = v_uid)
  ) THEN
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id IN (v_uid, v_grantee)
      AND (NOT p.is_active OR p.is_permanently_blocked)
  ) THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.voice_profiles vp
    WHERE vp.user_id = v_uid
      AND vp.clone_status = 'ready'
      AND vp.is_enabled
      AND NOT vp.is_deleted
  ) THEN
    RAISE EXCEPTION 'VOICE_UNAVAILABLE';
  END IF;

  SELECT status INTO v_existing
  FROM public.voice_permissions
  WHERE grantor_id = v_uid AND grantee_id = v_grantee;

  IF v_existing = 'granted' THEN
    UPDATE public.voice_permissions
    SET connection_id = p_connection_id, updated_at = now()
    WHERE grantor_id = v_uid AND grantee_id = v_grantee;
    RETURN;
  END IF;

  -- Serialize connection-count checks for both people. The lock is held
  -- until this transaction ends, so a concurrent grant cannot pass with a
  -- stale count. Lock users in sorted order to avoid deadlocks.
  FOR v_user IN
    SELECT DISTINCT u
    FROM unnest(ARRAY[v_uid, v_grantee]) AS u
    ORDER BY u
  LOOP
    PERFORM pg_advisory_xact_lock(
      hashtextextended('chai_connection_limit:' || v_user::text, 0)
    );
  END LOOP;

  -- Count active connections that already have a grant, excluding this one.
  FOREACH v_user IN ARRAY ARRAY[v_uid, v_grantee] LOOP
    v_limit := public.plan_connection_limit(v_user);
    IF v_limit = 0 THEN
      RAISE EXCEPTION 'PLAN_REQUIRED';
    END IF;

    SELECT count(*) INTO v_count
    FROM public.connections c
    WHERE c.status = 'active'
      AND c.id <> p_connection_id
      AND (c.requester_id = v_user OR c.owner_id = v_user)
      AND EXISTS (
        SELECT 1 FROM public.voice_permissions vp
        WHERE vp.connection_id = c.id
          AND vp.status = 'granted'
          AND (vp.grantor_id = v_user OR vp.grantee_id = v_user)
      );

    IF v_count + 1 > v_limit THEN
      RAISE EXCEPTION 'CONNECTION_LIMIT_REACHED';
    END IF;
  END LOOP;

  INSERT INTO public.voice_permissions
    (connection_id, grantor_id, grantee_id, status, granted_at, revoked_at, revoke_reason)
  VALUES
    (p_connection_id, v_uid, v_grantee, 'granted', now(), NULL, NULL)
  ON CONFLICT (grantor_id, grantee_id) DO UPDATE
    SET connection_id = EXCLUDED.connection_id,
        status = 'granted',
        granted_at = now(),
        revoked_at = NULL,
        revoke_reason = NULL,
        updated_at = now();
END;
$$;
