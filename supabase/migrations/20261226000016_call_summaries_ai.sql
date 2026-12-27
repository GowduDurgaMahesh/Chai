-- =============================================================================
-- Chai Phase 40 - Migration 16: AI-generated call summaries
-- =============================================================================
-- Requirements:
--   * Summaries are per participant (user_id scoped) and never expose transcripts.
--   * Topics can carry extra detail in topic_details.
--   * Retention: 30 days, 60 days, or keep until deleted (retain_until NULL).
--   * Expired summaries can be purged.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Per-topic additional detail
-- ---------------------------------------------------------------------------
ALTER TABLE public.call_summaries
  ADD COLUMN IF NOT EXISTS topic_details jsonb;

COMMENT ON COLUMN public.call_summaries.topic_details IS
  'Optional extra information per topic. Keys are topic names. Not a transcript.';

-- ---------------------------------------------------------------------------
-- 2. user_settings: allow creating the row on first use
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS user_settings_insert_own ON public.user_settings;
CREATE POLICY user_settings_insert_own ON public.user_settings
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- First-time save needs INSERT. updated_at is set by the table trigger.
GRANT INSERT (user_id, summary_retention_days) ON public.user_settings TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Purge expired summaries (service role)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purge_expired_call_summaries()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  DELETE FROM public.call_summaries
  WHERE retain_until IS NOT NULL AND retain_until < now();
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_call_summaries() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_call_summaries() TO service_role;

-- ---------------------------------------------------------------------------
-- 4. Call history: an expired summary is not shown as present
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
    AND (s.retain_until IS NULL OR s.retain_until > now())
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
-- 5. Function privileges
-- ---------------------------------------------------------------------------
GRANT ALL ON public.call_summaries TO service_role;
