-- =============================================================================
-- Chai Phase 39 - Migration 5: Calls, summaries, safety, blocks, reports
-- =============================================================================
-- Rules enforced here:
--   * A call starts only through a function that checks connection, plan,
--     voice permission, voice state and blocking.
--   * Call history belongs to real calls. The old table is archived.
--   * Summaries are per participant, read-only to the owner, and expire.
--   * The third safety alert blocks the account and ends all voice access.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. calls (table name call_sessions kept for continuity)
-- ---------------------------------------------------------------------------
ALTER TABLE public.call_sessions ADD COLUMN IF NOT EXISTS end_reason text;

ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS participant_view_own_sessions ON public.call_sessions;
CREATE POLICY participant_view_own_sessions ON public.call_sessions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.call_participants cp
      WHERE cp.session_id = call_sessions.id AND cp.user_id = auth.uid()
    )
  );

REVOKE ALL ON public.call_sessions FROM anon, authenticated;
GRANT SELECT ON public.call_sessions TO authenticated;
GRANT ALL ON public.call_sessions TO service_role;

ALTER TABLE public.call_participants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS participant_view_own_record ON public.call_participants;
CREATE POLICY participant_view_own_record ON public.call_participants
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.call_participants FROM anon, authenticated;
GRANT SELECT ON public.call_participants TO authenticated;
GRANT ALL ON public.call_participants TO service_role;

-- ---------------------------------------------------------------------------
-- 2. Start and end a connection call
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.start_connection_call(p_connection_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v        public.connections%ROWTYPE;
  v_callee uuid;
  v_id     uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v.status <> 'active' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;
  IF v_uid NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;

  v_callee := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  IF public.plan_connection_limit(v_uid) = 0 THEN
    RAISE EXCEPTION 'PLAN_REQUIRED';
  END IF;

  -- The callee owns the voice. The caller needs a granted permission.
  IF NOT public.check_voice_access(v_callee, v_uid) THEN
    RAISE EXCEPTION 'VOICE_ACCESS_DENIED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.call_participants cp
    JOIN public.call_sessions cs ON cs.id = cp.session_id
    WHERE cp.user_id = v_uid AND cs.ended_at IS NULL
  ) THEN
    RAISE EXCEPTION 'CALL_ALREADY_ACTIVE';
  END IF;

  INSERT INTO public.call_sessions
    (connection_id, call_type, voice_owner_id, status, initiated_at, connected_at)
  VALUES
    (p_connection_id, 'connection_voice', v_callee, 'active', now(), now())
  RETURNING id INTO v_id;

  INSERT INTO public.call_participants
    (session_id, user_id, role, join_status, joined_at)
  VALUES
    (v_id, v_uid, 'caller', 'joined', now()),
    (v_id, v_callee, 'receiver', 'joined', now());

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.end_call(p_call_id uuid, p_reason text DEFAULT 'user_hangup')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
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
  WHERE id = p_call_id AND ended_at IS NULL;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. End active calls when access is revoked, disabled or deleted
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.end_calls_for_voice(p_connection_id uuid, p_owner_id uuid, p_reason text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = p_reason,
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE connection_id = p_connection_id
    AND voice_owner_id = p_owner_id
    AND ended_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION public.handle_permission_revoke()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'revoked' AND OLD.status IS DISTINCT FROM 'revoked' THEN
    PERFORM public.end_calls_for_voice(NEW.connection_id, NEW.grantor_id, 'permission_revoked');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_permission_revoke_ends_calls ON public.voice_permissions;
CREATE TRIGGER trg_permission_revoke_ends_calls
  AFTER UPDATE OF status ON public.voice_permissions
  FOR EACH ROW EXECUTE FUNCTION public.handle_permission_revoke();

CREATE OR REPLACE FUNCTION public.handle_voice_availability_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.is_deleted AND NOT OLD.is_deleted THEN
    UPDATE public.voice_permissions
    SET status = 'revoked',
        revoked_at = now(),
        revoke_reason = 'Voice deleted',
        updated_at = now()
    WHERE grantor_id = NEW.user_id
      AND status IN ('granted', 'requested');

    UPDATE public.call_sessions
    SET status = 'failed',
        ended_at = now(),
        end_reason = 'voice_deleted',
        duration_seconds = GREATEST(
          0,
          floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
        )
    WHERE voice_owner_id = NEW.user_id AND ended_at IS NULL;

  ELSIF (NEW.is_enabled = false AND OLD.is_enabled = true)
     OR (NEW.clone_status <> 'ready' AND OLD.clone_status = 'ready') THEN

    UPDATE public.call_sessions
    SET status = 'failed',
        ended_at = now(),
        end_reason = 'voice_disabled',
        duration_seconds = GREATEST(
          0,
          floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
        )
    WHERE voice_owner_id = NEW.user_id AND ended_at IS NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_voice_availability_change ON public.voice_profiles;
CREATE TRIGGER trg_voice_availability_change
  AFTER UPDATE OF is_deleted, is_enabled, clone_status ON public.voice_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_voice_availability_change();

-- ---------------------------------------------------------------------------
-- 4. Call history: archive the old table, expose a safe view
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.call_history') IS NOT NULL
     AND to_regclass('public.call_history_legacy') IS NULL THEN
    ALTER TABLE public.call_history RENAME TO call_history_legacy;
  END IF;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.call_history_legacy') IS NOT NULL THEN
    DROP POLICY IF EXISTS users_insert_own_call_history ON public.call_history_legacy;
    DROP POLICY IF EXISTS users_select_own_call_history ON public.call_history_legacy;
    ALTER TABLE public.call_history_legacy ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.call_history_legacy FROM anon, authenticated;
  END IF;
END;
$$;

CREATE OR REPLACE VIEW public.call_history
WITH (security_barrier = true) AS
SELECT
  cs.id AS call_id,
  cs.connection_id,
  cs.call_type,
  cs.status,
  CASE WHEN c.requester_id = cp.user_id THEN 'outgoing' ELSE 'incoming' END AS direction,
  cp.role AS participant_role,
  cp.join_status,
  peer.full_name AS peer_name,
  peer.avatar_path AS peer_avatar_path,
  cs.initiated_at,
  cs.connected_at,
  cs.ended_at,
  cs.duration_seconds,
  cs.end_reason,
  COALESCE(sm.has_summary, false) AS has_summary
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
WHERE cp.user_id = auth.uid();

REVOKE ALL ON public.call_history FROM anon, authenticated;
GRANT SELECT ON public.call_history TO authenticated;

-- ---------------------------------------------------------------------------
-- 5. Call summaries: owner reads and deletes only; retention can be NULL
-- ---------------------------------------------------------------------------
ALTER TABLE public.call_summaries DROP CONSTRAINT IF EXISTS call_summaries_retention_days_check;
ALTER TABLE public.call_summaries
  ADD CONSTRAINT call_summaries_retention_days_check
  CHECK (retention_days IS NULL OR retention_days IN (30, 60));

COMMENT ON COLUMN public.call_summaries.retention_days IS
  '30 or 60 days. NULL means keep until the user deletes the summary.';

DROP POLICY IF EXISTS own_summary_full_access ON public.call_summaries;
DROP POLICY IF EXISTS call_summaries_select_own ON public.call_summaries;
DROP POLICY IF EXISTS call_summaries_delete_own ON public.call_summaries;

ALTER TABLE public.call_summaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY call_summaries_select_own ON public.call_summaries
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY call_summaries_delete_own ON public.call_summaries
  FOR DELETE TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.call_summaries FROM anon, authenticated;
GRANT SELECT, DELETE ON public.call_summaries TO authenticated;
GRANT ALL ON public.call_summaries TO service_role;

-- ---------------------------------------------------------------------------
-- 6. Safety alerts: safe read view, appeal function
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS own_alerts_view ON public.safety_alerts;
ALTER TABLE public.safety_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_alerts_view ON public.safety_alerts
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.safety_alerts FROM anon, authenticated;
GRANT SELECT (
  id, user_id, alert_number, trigger_type, appeal_allowed, appeal_status,
  appealed_at, appeal_resolved_at, resulted_in_block, created_at, resolved_at
) ON public.safety_alerts TO authenticated;
GRANT ALL ON public.safety_alerts TO service_role;

CREATE OR REPLACE VIEW public.my_safety_alerts
WITH (security_invoker = true) AS
SELECT
  id, alert_number, trigger_type, appeal_allowed, appeal_status,
  appealed_at, appeal_resolved_at, resulted_in_block, created_at, resolved_at
FROM public.safety_alerts
WHERE user_id = auth.uid();

REVOKE ALL ON public.my_safety_alerts FROM anon, authenticated;
GRANT SELECT ON public.my_safety_alerts TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_appeal(p_alert_id uuid, p_notes text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_alert public.safety_alerts%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v_alert FROM public.safety_alerts WHERE id = p_alert_id FOR UPDATE;
  IF NOT FOUND OR v_alert.user_id <> v_uid THEN
    RAISE EXCEPTION 'ALERT_NOT_FOUND';
  END IF;
  IF v_alert.alert_number NOT IN (1, 2) OR NOT v_alert.appeal_allowed THEN
    RAISE EXCEPTION 'APPEAL_NOT_ALLOWED';
  END IF;
  IF v_alert.appeal_status <> 'none' THEN
    RAISE EXCEPTION 'APPEAL_ALREADY_SUBMITTED';
  END IF;

  UPDATE public.safety_alerts
  SET appeal_status = 'pending',
      appeal_notes = left(p_notes, 2000),
      appealed_at = now()
  WHERE id = p_alert_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Permanent block: revoke everything in both directions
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
  SET status = 'blocked',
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

DROP TRIGGER IF EXISTS trg_safety_permanent_block ON public.safety_alerts;
CREATE TRIGGER trg_safety_permanent_block
  BEFORE INSERT ON public.safety_alerts
  FOR EACH ROW EXECUTE FUNCTION public.handle_permanent_block();

-- ---------------------------------------------------------------------------
-- 8. Block and unblock (by connection, so no internal user IDs leak)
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

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  INSERT INTO public.user_blocks (blocker_id, blocked_id, block_type, reason)
  VALUES (v_uid, v_peer, 'user_initiated', left(p_reason, 500))
  ON CONFLICT (blocker_id, blocked_id) DO NOTHING;

  UPDATE public.connections
  SET status = 'blocked',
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

CREATE OR REPLACE FUNCTION public.unblock_connection(p_connection_id uuid)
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

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v_uid NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  DELETE FROM public.user_blocks
  WHERE blocker_id = v_uid AND blocked_id = v_peer
    AND block_type = 'user_initiated';
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. Reports (by connection; no internal IDs from the client)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS user_create_report ON public.user_reports;
DROP POLICY IF EXISTS reporter_view_own_reports ON public.user_reports;

ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY reporter_view_own_reports ON public.user_reports
  FOR SELECT TO authenticated USING (reporter_id = auth.uid());

REVOKE ALL ON public.user_reports FROM anon, authenticated;
GRANT SELECT ON public.user_reports TO authenticated;
GRANT ALL ON public.user_reports TO service_role;

CREATE OR REPLACE FUNCTION public.report_connection(
  p_connection_id uuid,
  p_category text,
  p_description text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v        public.connections%ROWTYPE;
  v_peer   uuid;
  v_report uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v_uid NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  INSERT INTO public.user_reports
    (reporter_id, reported_id, connection_id, category, description, status)
  VALUES
    (v_uid, v_peer, p_connection_id, p_category, left(p_description, 1000), 'pending')
  RETURNING id INTO v_report;

  RETURN v_report;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.start_connection_call(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.end_call(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.end_calls_for_voice(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_permission_revoke() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_voice_availability_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_permanent_block() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_appeal(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.block_connection(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unblock_connection(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.report_connection(uuid, text, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.start_connection_call(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_call(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_appeal(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.block_connection(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unblock_connection(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_connection(uuid, text, text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.end_calls_for_voice(uuid, uuid, text) TO service_role;
