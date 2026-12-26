-- =============================================================================
-- Chai - Migration 14: Real call history tied to the Connection system
-- =============================================================================
-- * Call participants store their direction (outgoing / incoming).
-- * Call sessions store a safety state for calls ended by a block.
-- * end_call records the real call status:
--     completed, missed, rejected, failed, cancelled.
-- * reject_connection_call lets only the receiver reject a ringing call.
-- * The call_history view keeps its existing 15 columns in the same order and
--   adds connection-safe fields at the end. It never exposes auth user IDs,
--   voice owner IDs, voice IDs, storage paths or safety alert IDs.
-- * A user sees only calls where they are a participant, and only calls for
--   connections they belong to (or legacy AI calls that have no connection).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Call status and safety state
-- ---------------------------------------------------------------------------
ALTER TABLE public.call_sessions DROP CONSTRAINT IF EXISTS call_sessions_status_check;
ALTER TABLE public.call_sessions
  ADD CONSTRAINT call_sessions_status_check
  CHECK (status IN (
    'initiated', 'connecting', 'active',
    'completed', 'missed', 'rejected', 'failed', 'cancelled'
  ));

ALTER TABLE public.call_sessions
  ADD COLUMN IF NOT EXISTS safety_state text NOT NULL DEFAULT 'none';
ALTER TABLE public.call_sessions DROP CONSTRAINT IF EXISTS call_sessions_safety_state_check;
ALTER TABLE public.call_sessions
  ADD CONSTRAINT call_sessions_safety_state_check
  CHECK (safety_state IN ('none', 'blocked', 'flagged'));

COMMENT ON COLUMN public.call_sessions.safety_state IS
  'Safety state of the call: none, blocked (ended by a block or safety action) or flagged.';

-- ---------------------------------------------------------------------------
-- 2. Participant direction, filled by trigger for every new participant
-- ---------------------------------------------------------------------------
ALTER TABLE public.call_participants ADD COLUMN IF NOT EXISTS direction text;
ALTER TABLE public.call_participants DROP CONSTRAINT IF EXISTS call_participants_direction_check;
ALTER TABLE public.call_participants
  ADD CONSTRAINT call_participants_direction_check
  CHECK (direction IS NULL OR direction IN ('outgoing', 'incoming'));

UPDATE public.call_participants
SET direction = CASE role
  WHEN 'caller'   THEN 'outgoing'
  WHEN 'receiver' THEN 'incoming'
  ELSE NULL
END
WHERE direction IS NULL;

CREATE OR REPLACE FUNCTION public.set_call_participant_direction()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.direction := CASE NEW.role
    WHEN 'caller'   THEN 'outgoing'
    WHEN 'receiver' THEN 'incoming'
    ELSE NULL
  END;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_call_participant_direction() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_call_participant_direction ON public.call_participants;
CREATE TRIGGER trg_call_participant_direction
  BEFORE INSERT OR UPDATE OF role ON public.call_participants
  FOR EACH ROW EXECUTE FUNCTION public.set_call_participant_direction();

-- ---------------------------------------------------------------------------
-- 3. End a call and record the real status, time, duration and usage
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.end_call(p_call_id uuid, p_reason text DEFAULT 'user_hangup')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_role     text;
  v_call     public.call_sessions%ROWTYPE;
  v_reason   text;
  v_status   text;
  v_duration integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT cp.role INTO v_role
  FROM public.call_participants cp
  WHERE cp.session_id = p_call_id AND cp.user_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;

  SELECT * INTO v_call FROM public.call_sessions WHERE id = p_call_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALL_NOT_FOUND';
  END IF;
  IF v_call.ended_at IS NOT NULL THEN
    RETURN;
  END IF;

  v_reason := left(COALESCE(NULLIF(btrim(p_reason), ''), 'user_hangup'), 100);

  IF v_reason IN ('rejected', 'declined') AND v_role <> 'receiver' THEN
    RAISE EXCEPTION 'NOT_CALL_RECEIVER';
  END IF;

  v_status := CASE
    WHEN v_reason IN ('cancel', 'cancelled', 'canceled') THEN 'cancelled'
    WHEN v_reason IN ('reject', 'rejected', 'decline', 'declined') THEN 'rejected'
    WHEN v_reason IN ('missed', 'no_answer', 'timeout', 'unanswered') THEN 'missed'
    WHEN v_reason IN (
      'failed', 'permission_revoked', 'voice_unavailable', 'voice_disabled',
      'voice_deleted', 'connection_removed', 'user_blocked', 'account_blocked',
      'safety_restricted'
    ) THEN 'failed'
    ELSE 'completed'
  END;

  v_duration := CASE
    WHEN v_status IN ('missed', 'rejected', 'cancelled') THEN 0
    ELSE GREATEST(
      0,
      floor(extract(epoch FROM (now() - COALESCE(v_call.connected_at, v_call.initiated_at))))::integer
    )
  END;

  UPDATE public.call_sessions
  SET status = v_status,
      ended_at = now(),
      duration_seconds = v_duration,
      end_reason = v_reason,
      safety_state = CASE
        WHEN v_status = 'failed'
         AND v_reason IN ('user_blocked', 'account_blocked', 'safety_restricted')
          THEN 'blocked'
        ELSE safety_state
      END
  WHERE id = p_call_id AND ended_at IS NULL;

  IF FOUND AND v_status IN ('completed', 'failed') THEN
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
-- 4. Reject an incoming call (receiver only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reject_connection_call(p_call_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT cp.role INTO v_role
  FROM public.call_participants cp
  WHERE cp.session_id = p_call_id AND cp.user_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;
  IF v_role <> 'receiver' THEN
    RAISE EXCEPTION 'NOT_CALL_RECEIVER';
  END IF;

  UPDATE public.call_sessions
  SET status = 'rejected',
      ended_at = now(),
      duration_seconds = 0,
      end_reason = 'rejected'
  WHERE id = p_call_id AND ended_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALL_NOT_ACTIVE';
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Keep safety_state when a block or permanent safety block ends calls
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
      safety_state = 'blocked',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE connection_id = p_connection_id AND ended_at IS NULL;
END;
$$;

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

  -- End affected calls FIRST so they keep safety_state='blocked'.
  -- (If voice permissions are revoked first, the revoke trigger ends the
  -- call with end_reason='permission_revoked' and safety_state stays 'none'.)
  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'account_blocked',
      safety_state = 'blocked',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE ended_at IS NULL
    AND (
      voice_owner_id = NEW.user_id
      OR id IN (SELECT session_id FROM public.call_participants WHERE user_id = NEW.user_id)
    );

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
-- 6. Call history view: old 15 columns kept in order, new fields appended
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.call_history
WITH (security_barrier = true) AS
SELECT
  cs.id AS call_id,
  cs.connection_id,
  cs.call_type,
  cs.status,
  COALESCE(
    cp.direction,
    CASE WHEN c.requester_id = cp.user_id THEN 'outgoing' ELSE 'incoming' END
  ) AS direction,
  cp.role AS participant_role,
  cp.join_status,
  peer.full_name AS peer_name,
  peer.avatar_path AS peer_avatar_path,
  cs.initiated_at,
  cs.connected_at,
  cs.ended_at,
  cs.duration_seconds,
  cs.end_reason,
  COALESCE(sm.has_summary, false) AS has_summary,
  op.role AS other_participant_role,
  pc.participant_count,
  CASE
    WHEN cs.voice_owner_id IS NULL THEN false
    ELSE cs.voice_owner_id = cp.user_id
  END AS voice_owner_is_me,
  CASE
    WHEN cs.voice_owner_id IS NULL THEN 'unknown'
    WHEN cs.voice_owner_id = cp.user_id THEN 'my_voice'
    ELSE 'their_voice'
  END AS voice_owner_relationship,
  cs.safety_state
FROM public.call_participants cp
JOIN public.call_sessions cs ON cs.id = cp.session_id
LEFT JOIN public.connections c ON c.id = cs.connection_id
LEFT JOIN public.profiles peer
  ON peer.id = CASE WHEN c.requester_id = cp.user_id THEN c.owner_id ELSE c.requester_id END
LEFT JOIN LATERAL (
  SELECT true AS has_summary
  FROM public.call_summaries s
  WHERE s.session_id = cs.id
    AND s.user_id = cp.user_id
    AND s.status = 'generated'
  LIMIT 1
) sm ON true
LEFT JOIN LATERAL (
  SELECT cp2.role
  FROM public.call_participants cp2
  WHERE cp2.session_id = cs.id
    AND cp2.user_id <> cp.user_id
  ORDER BY CASE cp2.role WHEN 'receiver' THEN 1 WHEN 'caller' THEN 2 ELSE 3 END, cp2.created_at
  LIMIT 1
) op ON true
LEFT JOIN LATERAL (
  SELECT count(*)::integer AS participant_count
  FROM public.call_participants cp3
  WHERE cp3.session_id = cs.id
) pc ON true
WHERE auth.uid() IS NOT NULL
  AND cp.user_id = auth.uid()
  AND (
    cs.connection_id IS NULL
    OR (c.id IS NOT NULL AND auth.uid() IN (c.requester_id, c.owner_id))
  );

REVOKE ALL ON public.call_history FROM anon, authenticated;
GRANT SELECT ON public.call_history TO authenticated;

-- ---------------------------------------------------------------------------
-- 7. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.end_call(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.remove_connection(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.block_connection(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reject_connection_call(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.end_call(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_connection(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.block_connection(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_connection_call(uuid) TO authenticated;
