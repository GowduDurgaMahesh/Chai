-- =============================================================================
-- Chai Phase 42 - Migration 11: Connection request lifecycle
-- =============================================================================
-- Lifecycle (connections.status):
--   (new)    --request_connection(token)--------> pending
--   pending  --respond_connection(true)---------> active       (owner only)
--   pending  --respond_connection(false)--------> rejected     (owner only)
--   pending  --cancel_connection_request()------> cancelled    (requester only)
--   pending  --block_connection()---------------> blocked      (either party)
--   active   --block_connection()---------------> blocked      (either party)
--   active   --remove_connection()--------------> revoked      (either party)
--   blocked  --unblock_connection()-------------> active       (was active)
--                                                cancelled    (was pending, blocker=requester)
--                                                rejected     (was pending, blocker=owner)
--   rejected | cancelled | revoked
--            --request_connection(new token)---> pending
--
-- Rules:
--   * One row per unordered user pair. No duplicate requests or connections.
--   * Self-connections are impossible (check constraint + function guard).
--   * Only the owner can approve or reject a pending request.
--   * Only the requester can cancel a pending request.
--   * A pending request never creates voice access. Approval never creates
--     voice access. Voice access stays a separate explicit owner action.
--   * Every change is written by a SECURITY DEFINER function; clients can
--     only read connections that belong to them.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Statuses and block origin
-- ---------------------------------------------------------------------------
ALTER TABLE public.connections DROP CONSTRAINT IF EXISTS connections_status_check;
ALTER TABLE public.connections
  ADD CONSTRAINT connections_status_check
  CHECK (status IN ('pending', 'active', 'rejected', 'cancelled', 'revoked', 'blocked'));

ALTER TABLE public.connections ADD COLUMN IF NOT EXISTS blocked_from_status text;

-- Old rows were unblocked back to 'active' (migration 10 behavior).
UPDATE public.connections
SET blocked_from_status = 'active'
WHERE status = 'blocked' AND blocked_from_status IS NULL;

ALTER TABLE public.connections DROP CONSTRAINT IF EXISTS chk_blocked_from_status;
ALTER TABLE public.connections
  ADD CONSTRAINT chk_blocked_from_status
  CHECK (blocked_from_status IS NULL OR blocked_from_status IN ('pending', 'active'));

COMMENT ON COLUMN public.connections.blocked_from_status IS
  'Status before the connection was blocked: pending or active. Used to restore a safe state on unblock.';

-- ---------------------------------------------------------------------------
-- 2. Request a connection from a share link (new, or again after
--    rejected / cancelled / revoked). Never grants voice access.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_connection(p_token text, p_message text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_tok  public.share_tokens%ROWTYPE;
  v_conn public.connections%ROWTYPE;
  v_id   uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v_tok
  FROM public.share_tokens
  WHERE token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TOKEN_NOT_FOUND';
  END IF;
  IF v_tok.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'TOKEN_REVOKED';
  END IF;
  IF v_tok.is_used THEN
    RAISE EXCEPTION 'TOKEN_ALREADY_USED';
  END IF;
  IF v_tok.expires_at <= now() THEN
    RAISE EXCEPTION 'TOKEN_EXPIRED';
  END IF;
  IF v_tok.owner_id = v_uid THEN
    RAISE EXCEPTION 'CANNOT_CONNECT_TO_SELF';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id IN (v_uid, v_tok.owner_id)
      AND (NOT p.is_active OR p.is_permanently_blocked)
  ) THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v_uid AND b.blocked_id = v_tok.owner_id)
       OR (b.blocker_id = v_tok.owner_id AND b.blocked_id = v_uid)
  ) THEN
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  SELECT * INTO v_conn
  FROM public.connections c
  WHERE (c.requester_id = v_uid AND c.owner_id = v_tok.owner_id)
     OR (c.requester_id = v_tok.owner_id AND c.owner_id = v_uid)
  FOR UPDATE;

  IF FOUND THEN
    -- A request or connection is already open. A blocked pair must be
    -- unblocked first (the user_blocks check above also stops this).
    IF v_conn.status IN ('pending', 'active', 'blocked') THEN
      RAISE EXCEPTION 'CONNECTION_ALREADY_EXISTS';
    END IF;

    -- rejected / cancelled / revoked: a new link can start a new request.
    -- Clear any leftover voice permission so the new pending request starts
    -- with zero voice access.
    UPDATE public.voice_permissions
    SET status = 'revoked',
        revoked_at = now(),
        revoke_reason = 'New connection request',
        updated_at = now()
    WHERE connection_id = v_conn.id
      AND status IN ('granted', 'requested');

    UPDATE public.connections
    SET requester_id = v_uid,
        owner_id = v_tok.owner_id,
        share_token_id = v_tok.id,
        status = 'pending',
        status_changed_by = NULL,
        status_changed_at = NULL,
        blocked_from_status = NULL,
        request_message = left(p_message, 200),
        updated_at = now()
    WHERE id = v_conn.id
    RETURNING id INTO v_id;
  ELSE
    BEGIN
      INSERT INTO public.connections
        (requester_id, owner_id, share_token_id, status, request_message)
      VALUES
        (v_uid, v_tok.owner_id, v_tok.id, 'pending', left(p_message, 200))
      RETURNING id INTO v_id;
    EXCEPTION WHEN unique_violation THEN
      -- Another request for this pair won the race. Keep this token unused.
      RAISE EXCEPTION 'CONNECTION_ALREADY_EXISTS';
    END;
  END IF;

  UPDATE public.share_tokens
  SET is_used = true, used_by = v_uid, used_at = now()
  WHERE id = v_tok.id;

  RETURN v_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Approve or reject a pending request (owner only). No voice access.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.respond_connection(p_connection_id uuid, p_approve boolean)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v     public.connections%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v.owner_id <> v_uid THEN
    RAISE EXCEPTION 'NOT_CONNECTION_OWNER';
  END IF;
  IF v.status <> 'pending' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_PENDING';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id IN (v.requester_id, v.owner_id)
      AND (NOT p.is_active OR p.is_permanently_blocked)
  ) THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v.requester_id AND b.blocked_id = v.owner_id)
       OR (b.blocker_id = v.owner_id AND b.blocked_id = v.requester_id)
  ) THEN
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  IF p_approve AND public.plan_connection_limit(v_uid) = 0 THEN
    RAISE EXCEPTION 'PLAN_REQUIRED';
  END IF;

  UPDATE public.connections
  SET status = CASE WHEN p_approve THEN 'active' ELSE 'rejected' END,
      status_changed_by = v_uid,
      status_changed_at = now(),
      blocked_from_status = NULL,
      updated_at = now()
  WHERE id = p_connection_id;

  RETURN CASE WHEN p_approve THEN 'active' ELSE 'rejected' END;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Cancel an outgoing pending request (requester only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_connection_request(p_connection_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v     public.connections%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v.requester_id <> v_uid THEN
    RAISE EXCEPTION 'NOT_CONNECTION_REQUESTER';
  END IF;
  IF v.status <> 'pending' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_PENDING';
  END IF;

  UPDATE public.connections
  SET status = 'cancelled',
      status_changed_by = v_uid,
      status_changed_at = now(),
      blocked_from_status = NULL,
      updated_at = now()
  WHERE id = p_connection_id;

  -- A pending request has no voice access. Revoke any stale rows anyway.
  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Request cancelled',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested');

  RETURN 'cancelled';
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Remove an active connection (either party). Pending requests use reject
--    or cancel. Blocked connections must be unblocked first.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.remove_connection(p_connection_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v     public.connections%ROWTYPE;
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

  UPDATE public.connections
  SET status = 'revoked',
      status_changed_by = v_uid,
      status_changed_at = now(),
      blocked_from_status = NULL,
      updated_at = now()
  WHERE id = p_connection_id;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Connection removed',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested');

  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'connection_removed',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE connection_id = p_connection_id
    AND ended_at IS NULL;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Block a peer (either party, pending or active only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.block_connection(p_connection_id uuid, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v      public.connections%ROWTYPE;
  v_peer uuid;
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
  IF v.status = 'blocked' THEN
    RAISE EXCEPTION 'CONNECTION_ALREADY_BLOCKED';
  END IF;
  IF v.status NOT IN ('pending', 'active') THEN
    RAISE EXCEPTION 'INVALID_STATE';
  END IF;

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  INSERT INTO public.user_blocks (blocker_id, blocked_id, block_type, reason)
  VALUES (v_uid, v_peer, 'user_initiated', left(p_reason, 500))
  ON CONFLICT (blocker_id, blocked_id) DO NOTHING;

  UPDATE public.connections
  SET status = 'blocked',
      blocked_from_status = v.status,
      status_changed_by = v_uid,
      status_changed_at = now(),
      updated_at = now()
  WHERE id = p_connection_id;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'User blocked',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested');

  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'user_blocked',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE connection_id = p_connection_id AND ended_at IS NULL;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Unblock (either party). An active connection returns to active.
--    A pending connection never becomes active without owner approval:
--    it returns to cancelled (blocker was the requester) or rejected
--    (blocker was the owner).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.unblock_connection(p_connection_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v         public.connections%ROWTYPE;
  v_peer    uuid;
  v_restore text;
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
  IF v.status <> 'blocked' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_BLOCKED';
  END IF;

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  DELETE FROM public.user_blocks
  WHERE blocker_id = v_uid AND blocked_id = v_peer
    AND block_type = 'user_initiated';

  IF NOT EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v.requester_id AND b.blocked_id = v.owner_id)
       OR (b.blocker_id = v.owner_id AND b.blocked_id = v.requester_id)
  ) THEN
    IF v.blocked_from_status = 'pending' THEN
      IF v.status_changed_by = v.requester_id THEN
        v_restore := 'cancelled';
      ELSE
        v_restore := 'rejected';
      END IF;
    ELSE
      v_restore := 'active';
    END IF;

    UPDATE public.connections
    SET status = v_restore,
        status_changed_by = v_uid,
        status_changed_at = now(),
        blocked_from_status = NULL,
        updated_at = now()
    WHERE id = p_connection_id;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Permanent safety block: also record the blocked-from status
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_permanent_block()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.alert_number <> 3 THEN
    RETURN NEW;
  END IF;

  UPDATE public.profiles
  SET is_permanently_blocked = true,
      is_active = false,
      updated_at = now()
  WHERE id = NEW.user_id;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Account permanently blocked',
      updated_at = now()
  WHERE (grantor_id = NEW.user_id OR grantee_id = NEW.user_id)
    AND status IN ('granted', 'requested');

  UPDATE public.connections
  SET blocked_from_status = status,
      status = 'blocked',
      status_changed_by = NEW.user_id,
      status_changed_at = now(),
      updated_at = now()
  WHERE (requester_id = NEW.user_id OR owner_id = NEW.user_id)
    AND status IN ('pending', 'active');

  UPDATE public.share_tokens
  SET revoked_at = now()
  WHERE owner_id = NEW.user_id
    AND is_used = false
    AND revoked_at IS NULL;

  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'account_blocked',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE ended_at IS NULL
    AND (
      voice_owner_id = NEW.user_id
      OR id IN (SELECT session_id FROM public.call_participants WHERE user_id = NEW.user_id)
    );

  INSERT INTO public.user_blocks (blocker_id, blocked_id, block_type, reason)
  SELECT
    NEW.user_id,
    CASE WHEN requester_id = NEW.user_id THEN owner_id ELSE requester_id END,
    'system_permanent',
    'Account permanently blocked due to safety violations'
  FROM public.connections
  WHERE requester_id = NEW.user_id OR owner_id = NEW.user_id
  ON CONFLICT (blocker_id, blocked_id) DO NOTHING;

  NEW.resulted_in_block := true;
  NEW.appeal_allowed := false;

  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.request_connection(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.respond_connection(uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cancel_connection_request(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.remove_connection(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.block_connection(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unblock_connection(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.request_connection(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_connection(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_connection_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_connection(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.block_connection(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unblock_connection(uuid) TO authenticated;
