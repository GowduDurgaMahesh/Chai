-- =============================================================================
-- Chai - Migration 15: Safety alert foundation
-- =============================================================================
-- Three data layers are kept apart:
--   1. User-facing content: my_safety_alerts and call_safety_notices views.
--      They hold only safe fields and a generic notice. No moderation reason,
--      no category, no private conversation text and no other user's data.
--   2. Moderation data: moderation_events and the safety_alerts table.
--      Only the service role can read or write them. Authenticated users have
--      no table access. safety_alerts is the per-user enforcement record.
--   3. Private conversation data: call messages, transcripts and summaries.
--      They stay in their own private stores. Moderation records keep only an
--      opaque evidence_ref pointer, never raw conversation text.
--
-- Moderation flow:
--   record_moderation_event() stores each detection event.
--     * classification = 'not_prohibited' (ordinary disagreement, rude
--       language, controversial opinion or benign) is final and can never
--       produce an alert.
--     * classification = 'prohibited' starts as 'pending'.
--   decide_moderation_event() confirms or dismisses a pending event.
--     * Confirm issues the next safety alert for the reported user.
--     * Dismiss closes the event with no alert.
--   Alerts 1 and 2 can be appealed by the user and reviewed by a moderator.
--     issued -> appealed -> upheld | overturned
--     An overturned alert no longer counts toward the next alert number.
--   The third active alert permanently blocks the account (existing trigger).
--
-- Required safety records are append-only: delete triggers raise
-- SAFETY_RECORD_IMMUTABLE for every role.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Alert categories, state and moderation fields on safety_alerts
-- ---------------------------------------------------------------------------
ALTER TABLE public.safety_alerts ADD COLUMN IF NOT EXISTS category text;
UPDATE public.safety_alerts SET category = 'other_prohibited' WHERE category IS NULL;
ALTER TABLE public.safety_alerts ALTER COLUMN category SET NOT NULL;

ALTER TABLE public.safety_alerts DROP CONSTRAINT IF EXISTS safety_alerts_category_check;
ALTER TABLE public.safety_alerts
  ADD CONSTRAINT safety_alerts_category_check
  CHECK (category IN (
    'ai_abuse_attempt',
    'threat',
    'sexual_exploitation',
    'illegal_activity',
    'safety_bypass_attempt',
    'harassment',
    'voice_misuse',
    'other_prohibited'
  ));

ALTER TABLE public.safety_alerts ADD COLUMN IF NOT EXISTS state text;
UPDATE public.safety_alerts
SET state = CASE appeal_status
  WHEN 'pending'  THEN 'appealed'
  WHEN 'rejected' THEN 'upheld'
  WHEN 'approved' THEN 'overturned'
  ELSE 'issued'
END
WHERE state IS NULL;
ALTER TABLE public.safety_alerts ALTER COLUMN state SET DEFAULT 'issued';
ALTER TABLE public.safety_alerts ALTER COLUMN state SET NOT NULL;

ALTER TABLE public.safety_alerts DROP CONSTRAINT IF EXISTS safety_alerts_state_check;
ALTER TABLE public.safety_alerts
  ADD CONSTRAINT safety_alerts_state_check
  CHECK (state IN ('issued', 'appealed', 'upheld', 'overturned'));

ALTER TABLE public.safety_alerts ADD COLUMN IF NOT EXISTS review_notes text;
ALTER TABLE public.safety_alerts DROP CONSTRAINT IF EXISTS chk_review_notes_length;
ALTER TABLE public.safety_alerts
  ADD CONSTRAINT chk_review_notes_length
  CHECK (review_notes IS NULL OR length(review_notes) <= 2000);

ALTER TABLE public.safety_alerts DROP CONSTRAINT IF EXISTS chk_first_second_appeal_allowed;
ALTER TABLE public.safety_alerts
  ADD CONSTRAINT chk_first_second_appeal_allowed
  CHECK (alert_number = 3 OR appeal_allowed = true);

-- Alert numbers are reused after an overturn, so the unique rule applies only
-- to alerts that still count.
ALTER TABLE public.safety_alerts DROP CONSTRAINT IF EXISTS uq_alert_number_per_user;
DROP INDEX IF EXISTS public.uq_active_alert_number_per_user;
CREATE UNIQUE INDEX uq_active_alert_number_per_user
  ON public.safety_alerts (user_id, alert_number)
  WHERE state <> 'overturned';

-- Keep the call link on every safety record. A call with an alert cannot be
-- deleted through a cascade.
ALTER TABLE public.safety_alerts DROP CONSTRAINT IF EXISTS safety_alerts_session_id_fkey;
ALTER TABLE public.safety_alerts
  ADD CONSTRAINT safety_alerts_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES public.call_sessions(id) ON DELETE RESTRICT;

COMMENT ON COLUMN public.safety_alerts.category IS
  'Moderation-only category of the prohibited content. Never exposed to users.';
COMMENT ON COLUMN public.safety_alerts.state IS
  'Moderation state: issued, appealed, upheld or overturned.';
COMMENT ON COLUMN public.safety_alerts.description IS
  'Moderation-only note. Must not contain raw private conversation text.';
COMMENT ON COLUMN public.safety_alerts.review_notes IS
  'Moderation-only reviewer note.';

-- ---------------------------------------------------------------------------
-- 2. Moderation events (moderation layer, service role only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.moderation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.call_sessions(id) ON DELETE RESTRICT,
  reported_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  source text NOT NULL DEFAULT 'automated_content'
    CHECK (source IN ('automated_content', 'user_report', 'admin_review')),
  category text NOT NULL
    CHECK (category IN (
      'ai_abuse_attempt',
      'threat',
      'sexual_exploitation',
      'illegal_activity',
      'safety_bypass_attempt',
      'harassment',
      'voice_misuse',
      'other_prohibited'
    )),
  classification text NOT NULL
    CHECK (classification IN ('prohibited', 'not_prohibited')),
  non_prohibited_reason text
    CHECK (non_prohibited_reason IS NULL OR non_prohibited_reason IN (
      'ordinary_disagreement',
      'rude_language',
      'controversial_opinion',
      'benign'
    )),
  confidence numeric(4, 3)
    CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  rationale text
    CHECK (rationale IS NULL OR length(rationale) <= 1000),
  evidence_ref text
    CHECK (evidence_ref IS NULL OR length(evidence_ref) <= 200),
  review_status text NOT NULL DEFAULT 'pending'
    CHECK (review_status IN ('pending', 'confirmed', 'dismissed', 'not_actionable')),
  alert_id uuid REFERENCES public.safety_alerts(id) ON DELETE RESTRICT,
  review_notes text
    CHECK (review_notes IS NULL OR length(review_notes) <= 1000),
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT chk_moderation_classification CHECK (
    (classification = 'prohibited'
      AND non_prohibited_reason IS NULL
      AND review_status IN ('pending', 'confirmed', 'dismissed'))
    OR
    (classification = 'not_prohibited'
      AND non_prohibited_reason IS NOT NULL
      AND review_status = 'not_actionable')
  ),
  CONSTRAINT chk_moderation_confirmed_alert CHECK (
    (review_status = 'confirmed' AND alert_id IS NOT NULL)
    OR (review_status <> 'confirmed' AND alert_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_moderation_events_session
  ON public.moderation_events (session_id);
CREATE INDEX IF NOT EXISTS idx_moderation_events_user
  ON public.moderation_events (reported_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_events_status
  ON public.moderation_events (review_status) WHERE review_status = 'pending';

ALTER TABLE public.moderation_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.moderation_events FROM anon, authenticated;
GRANT ALL ON public.moderation_events TO service_role;

COMMENT ON TABLE public.moderation_events IS
  'Moderation data. Service role only. Stores detection events and review decisions. No raw private conversation text.';
COMMENT ON COLUMN public.moderation_events.evidence_ref IS
  'Opaque pointer to private conversation evidence. Not conversation content and never shown to users.';
COMMENT ON COLUMN public.moderation_events.non_prohibited_reason IS
  'Why a signal is not prohibited: ordinary disagreement, rude language, controversial opinion or benign.';

-- ---------------------------------------------------------------------------
-- 3. Protect safety records: no delete, no state shortcuts
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_safety_record_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'SAFETY_RECORD_IMMUTABLE';
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_safety_alert_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.user_id <> OLD.user_id
     OR NEW.alert_number <> OLD.alert_number
     OR NEW.session_id IS DISTINCT FROM OLD.session_id
     OR NEW.category <> OLD.category
     OR NEW.trigger_type <> OLD.trigger_type
     OR NEW.created_at <> OLD.created_at
     OR NEW.resulted_in_block <> OLD.resulted_in_block THEN
    RAISE EXCEPTION 'SAFETY_ALERT_IMMUTABLE';
  END IF;

  IF NEW.state <> OLD.state THEN
    IF NOT (
      (OLD.state = 'issued' AND NEW.state = 'appealed')
      OR (OLD.state = 'appealed' AND NEW.state IN ('upheld', 'overturned'))
    ) THEN
      RAISE EXCEPTION 'INVALID_ALERT_STATE_TRANSITION';
    END IF;
  END IF;

  IF (NEW.state = 'issued' AND NEW.appeal_status <> 'none')
     OR (NEW.state = 'appealed' AND NEW.appeal_status <> 'pending')
     OR (NEW.state = 'upheld' AND NEW.appeal_status <> 'rejected')
     OR (NEW.state = 'overturned' AND NEW.appeal_status <> 'approved') THEN
    RAISE EXCEPTION 'ALERT_STATE_MISMATCH';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_moderation_event_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.session_id <> OLD.session_id
     OR NEW.reported_user_id <> OLD.reported_user_id
     OR NEW.source <> OLD.source
     OR NEW.category <> OLD.category
     OR NEW.classification <> OLD.classification
     OR NEW.non_prohibited_reason IS DISTINCT FROM OLD.non_prohibited_reason
     OR NEW.confidence IS DISTINCT FROM OLD.confidence
     OR NEW.rationale IS DISTINCT FROM OLD.rationale
     OR NEW.evidence_ref IS DISTINCT FROM OLD.evidence_ref
     OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'MODERATION_EVIDENCE_IMMUTABLE';
  END IF;

  IF OLD.reviewed_at IS NOT NULL THEN
    RAISE EXCEPTION 'MODERATION_EVENT_ALREADY_REVIEWED';
  END IF;

  IF NEW.review_status <> OLD.review_status THEN
    IF NOT (
      (OLD.review_status = 'pending' AND NEW.review_status IN ('confirmed', 'dismissed'))
      OR (OLD.review_status = 'not_actionable' AND NEW.review_status = 'not_actionable')
    ) THEN
      RAISE EXCEPTION 'INVALID_MODERATION_STATE_TRANSITION';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_safety_record_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_safety_alert_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_moderation_event_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_safety_alerts_no_delete ON public.safety_alerts;
CREATE TRIGGER trg_safety_alerts_no_delete
  BEFORE DELETE ON public.safety_alerts
  FOR EACH ROW EXECUTE FUNCTION public.prevent_safety_record_delete();

DROP TRIGGER IF EXISTS trg_safety_alerts_guard_update ON public.safety_alerts;
CREATE TRIGGER trg_safety_alerts_guard_update
  BEFORE UPDATE ON public.safety_alerts
  FOR EACH ROW EXECUTE FUNCTION public.guard_safety_alert_update();

DROP TRIGGER IF EXISTS trg_moderation_events_no_delete ON public.moderation_events;
CREATE TRIGGER trg_moderation_events_no_delete
  BEFORE DELETE ON public.moderation_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_safety_record_delete();

DROP TRIGGER IF EXISTS trg_moderation_events_guard_update ON public.moderation_events;
CREATE TRIGGER trg_moderation_events_guard_update
  BEFORE UPDATE ON public.moderation_events
  FOR EACH ROW EXECUTE FUNCTION public.guard_moderation_event_update();

-- Alert numbers must follow the active alert count, so the third alert is
-- always the third active alert.
CREATE OR REPLACE FUNCTION public.enforce_safety_alert_sequence()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_next integer;
BEGIN
  SELECT count(*) + 1 INTO v_next
  FROM public.safety_alerts
  WHERE user_id = NEW.user_id
    AND state <> 'overturned';

  IF NEW.alert_number <> v_next THEN
    RAISE EXCEPTION 'INVALID_ALERT_SEQUENCE';
  END IF;

  IF NEW.alert_number = 3 THEN
    NEW.appeal_allowed := false;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_safety_alert_sequence() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_safety_alert_sequence_guard ON public.safety_alerts;
CREATE TRIGGER trg_safety_alert_sequence_guard
  BEFORE INSERT ON public.safety_alerts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_safety_alert_sequence();

-- ---------------------------------------------------------------------------
-- 4. Record and decide moderation events (service role only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_moderation_event(
  p_session_id uuid,
  p_reported_user_id uuid,
  p_category text,
  p_classification text,
  p_non_prohibited_reason text DEFAULT NULL,
  p_confidence numeric DEFAULT NULL,
  p_rationale text DEFAULT NULL,
  p_evidence_ref text DEFAULT NULL,
  p_source text DEFAULT 'automated_content'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id     uuid;
  v_status text;
BEGIN
  IF p_session_id IS NULL OR p_reported_user_id IS NULL THEN
    RAISE EXCEPTION 'SESSION_AND_USER_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.call_participants cp
    WHERE cp.session_id = p_session_id AND cp.user_id = p_reported_user_id
  ) THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;

  IF p_category IS NULL OR p_category NOT IN (
    'ai_abuse_attempt', 'threat', 'sexual_exploitation', 'illegal_activity',
    'safety_bypass_attempt', 'harassment', 'voice_misuse', 'other_prohibited'
  ) THEN
    RAISE EXCEPTION 'INVALID_MODERATION_CATEGORY';
  END IF;

  IF p_source IS NULL OR p_source NOT IN ('automated_content', 'user_report', 'admin_review') THEN
    RAISE EXCEPTION 'INVALID_MODERATION_SOURCE';
  END IF;

  IF p_classification IS NULL OR p_classification NOT IN ('prohibited', 'not_prohibited') THEN
    RAISE EXCEPTION 'INVALID_CLASSIFICATION';
  END IF;

  IF p_confidence IS NOT NULL AND (p_confidence < 0 OR p_confidence > 1) THEN
    RAISE EXCEPTION 'INVALID_CONFIDENCE';
  END IF;

  IF p_classification = 'not_prohibited' THEN
    IF p_non_prohibited_reason IS NULL OR p_non_prohibited_reason NOT IN (
      'ordinary_disagreement', 'rude_language', 'controversial_opinion', 'benign'
    ) THEN
      RAISE EXCEPTION 'NON_PROHIBITED_REASON_REQUIRED';
    END IF;
    v_status := 'not_actionable';
  ELSE
    IF p_non_prohibited_reason IS NOT NULL THEN
      RAISE EXCEPTION 'UNEXPECTED_NON_PROHIBITED_REASON';
    END IF;
    v_status := 'pending';
  END IF;

  INSERT INTO public.moderation_events (
    session_id, reported_user_id, source, category, classification,
    non_prohibited_reason, confidence, rationale, evidence_ref, review_status
  ) VALUES (
    p_session_id, p_reported_user_id, p_source, p_category, p_classification,
    p_non_prohibited_reason, p_confidence,
    NULLIF(left(btrim(COALESCE(p_rationale, '')), 1000), ''),
    NULLIF(left(btrim(COALESCE(p_evidence_ref, '')), 200), ''),
    v_status
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.issue_safety_alert_internal(
  p_session_id uuid,
  p_reported_user_id uuid,
  p_category text,
  p_source text,
  p_rationale text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_next   integer;
  v_alert  uuid;
  v_third  uuid;
BEGIN
  SELECT count(*) + 1 INTO v_next
  FROM public.safety_alerts
  WHERE user_id = p_reported_user_id
    AND state <> 'overturned';

  -- An account already has its third alert. Keep the event record and point
  -- it at the third alert. The permanent block stays in force.
  IF v_next > 3 THEN
    SELECT id INTO v_third
    FROM public.safety_alerts
    WHERE user_id = p_reported_user_id AND alert_number = 3;
    RETURN v_third;
  END IF;

  INSERT INTO public.safety_alerts (
    user_id, alert_number, trigger_type, category, session_id,
    description, appeal_allowed, appeal_status, state, created_at
  ) VALUES (
    p_reported_user_id, v_next, p_source, p_category, p_session_id,
    NULLIF(left(btrim(COALESCE(p_rationale, '')), 2000), ''),
    v_next <= 2, 'none', 'issued', now()
  )
  RETURNING id INTO v_alert;

  RETURN v_alert;
END;
$$;

CREATE OR REPLACE FUNCTION public.decide_moderation_event(
  p_event_id uuid,
  p_decision text,
  p_review_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event public.moderation_events%ROWTYPE;
  v_alert uuid;
BEGIN
  SELECT * INTO v_event
  FROM public.moderation_events
  WHERE id = p_event_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MODERATION_EVENT_NOT_FOUND';
  END IF;

  IF v_event.classification <> 'prohibited' OR v_event.review_status = 'not_actionable' THEN
    RAISE EXCEPTION 'NOT_PROHIBITED_CLASSIFICATION';
  END IF;
  IF v_event.review_status <> 'pending' THEN
    RAISE EXCEPTION 'MODERATION_EVENT_NOT_PENDING';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('confirm', 'dismiss') THEN
    RAISE EXCEPTION 'INVALID_MODERATION_DECISION';
  END IF;

  IF p_decision = 'dismiss' THEN
    UPDATE public.moderation_events
    SET review_status = 'dismissed',
        reviewed_at = now(),
        review_notes = NULLIF(left(btrim(COALESCE(p_review_notes, '')), 1000), '')
    WHERE id = p_event_id;
    RETURN NULL;
  END IF;

  v_alert := public.issue_safety_alert_internal(
    v_event.session_id,
    v_event.reported_user_id,
    v_event.category,
    v_event.source,
    COALESCE(NULLIF(btrim(COALESCE(p_review_notes, '')), ''), v_event.rationale)
  );

  UPDATE public.moderation_events
  SET review_status = 'confirmed',
      reviewed_at = now(),
      review_notes = NULLIF(left(btrim(COALESCE(p_review_notes, '')), 1000), ''),
      alert_id = v_alert
  WHERE id = p_event_id;

  RETURN v_alert;
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Appeal and review workflow
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_appeal(p_alert_id uuid, p_notes text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_alert public.safety_alerts%ROWTYPE;
  v_notes text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  v_notes := btrim(COALESCE(p_notes, ''));
  IF length(v_notes) = 0 THEN
    RAISE EXCEPTION 'APPEAL_NOTES_REQUIRED';
  END IF;

  SELECT * INTO v_alert FROM public.safety_alerts WHERE id = p_alert_id FOR UPDATE;
  IF NOT FOUND OR v_alert.user_id <> v_uid THEN
    RAISE EXCEPTION 'ALERT_NOT_FOUND';
  END IF;
  IF v_alert.alert_number NOT IN (1, 2) OR NOT v_alert.appeal_allowed THEN
    RAISE EXCEPTION 'APPEAL_NOT_ALLOWED';
  END IF;
  IF v_alert.state <> 'issued' OR v_alert.appeal_status <> 'none' THEN
    RAISE EXCEPTION 'APPEAL_ALREADY_SUBMITTED';
  END IF;

  UPDATE public.safety_alerts
  SET state = 'appealed',
      appeal_status = 'pending',
      appeal_notes = left(v_notes, 2000),
      appealed_at = now()
  WHERE id = p_alert_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_safety_appeal(
  p_alert_id uuid,
  p_decision text,
  p_review_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_alert public.safety_alerts%ROWTYPE;
  v_notes text;
BEGIN
  SELECT * INTO v_alert FROM public.safety_alerts WHERE id = p_alert_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ALERT_NOT_FOUND';
  END IF;
  IF v_alert.state <> 'appealed' OR v_alert.appeal_status <> 'pending' THEN
    RAISE EXCEPTION 'APPEAL_NOT_PENDING';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_REVIEW_DECISION';
  END IF;

  v_notes := NULLIF(left(btrim(COALESCE(p_review_notes, '')), 2000), '');

  IF p_decision = 'approved' THEN
    UPDATE public.safety_alerts
    SET state = 'overturned',
        appeal_status = 'approved',
        appeal_resolved_at = now(),
        resolved_at = now(),
        review_notes = v_notes
    WHERE id = p_alert_id;
  ELSE
    UPDATE public.safety_alerts
    SET state = 'upheld',
        appeal_status = 'rejected',
        appeal_resolved_at = now(),
        resolved_at = now(),
        review_notes = v_notes
    WHERE id = p_alert_id;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. User-facing views
-- ---------------------------------------------------------------------------
-- The raw safety_alerts table becomes moderation-only.
DROP POLICY IF EXISTS own_alerts_view ON public.safety_alerts;
ALTER TABLE public.safety_alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.safety_alerts FROM anon, authenticated;
REVOKE ALL (
  id, user_id, alert_number, trigger_type, session_id, description,
  appeal_allowed, appeal_status, appeal_notes, appealed_at,
  appeal_resolved_at, resulted_in_block, created_at, resolved_at,
  category, state, review_notes
) ON public.safety_alerts FROM anon, authenticated;
GRANT ALL ON public.safety_alerts TO service_role;

-- Own alerts, user-facing fields only. No category, trigger, notes or user ID.
DROP VIEW IF EXISTS public.my_safety_alerts;
CREATE VIEW public.my_safety_alerts
WITH (security_barrier = true) AS
SELECT
  sa.id,
  sa.alert_number,
  sa.state,
  sa.appeal_allowed,
  sa.appeal_status,
  sa.appealed_at,
  sa.appeal_resolved_at,
  sa.resulted_in_block,
  sa.created_at,
  sa.resolved_at,
  sa.session_id AS call_id
FROM public.safety_alerts sa
WHERE auth.uid() IS NOT NULL
  AND sa.user_id = auth.uid();

REVOKE ALL ON public.my_safety_alerts FROM anon, authenticated;
GRANT SELECT ON public.my_safety_alerts TO authenticated;

-- Both call participants see one generic notice per call that has at least one
-- active (not overturned) alert. It carries no user, alert or category data.
DROP VIEW IF EXISTS public.call_safety_notices;
CREATE VIEW public.call_safety_notices
WITH (security_barrier = true) AS
SELECT
  ch.call_id,
  ch.connection_id,
  MIN(sa.created_at) AS alerted_at
FROM public.call_history ch
JOIN public.safety_alerts sa
  ON sa.session_id = ch.call_id
 AND sa.state <> 'overturned'
WHERE auth.uid() IS NOT NULL
GROUP BY ch.call_id, ch.connection_id;

REVOKE ALL ON public.call_safety_notices FROM anon, authenticated;
GRANT SELECT ON public.call_safety_notices TO authenticated;

-- ---------------------------------------------------------------------------
-- 7. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.record_moderation_event(uuid, uuid, text, text, text, numeric, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.issue_safety_alert_internal(uuid, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decide_moderation_event(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.review_safety_appeal(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_appeal(uuid, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.record_moderation_event(uuid, uuid, text, text, text, numeric, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.decide_moderation_event(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.review_safety_appeal(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_appeal(uuid, text) TO authenticated;
