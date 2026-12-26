-- =============================================================================
-- Chai - Migration 12: Directional voice permissions
-- =============================================================================
-- Each permission row is one direction: grantor_id -> grantee_id.
--   * A -> B means B may hear A's voice. It does not give A access to B.
--   * B -> A means A may hear B's voice.
--
-- Rules enforced in the database:
--   * Only the voice owner (grantor) can grant access to their own voice.
--     grant_voice_access always uses auth.uid() as grantor, so a recipient
--     cannot grant themselves someone else's voice.
--   * A connection never grants voice access. The owner must act.
--   * Revoking one direction never changes the other direction.
--   * The recipient can withdraw their own request, or drop access to the
--     peer's voice. The voice owner keeps control of granting.
--   * Disabling a voice stops access without deleting the grant. Re-enabling
--     the voice makes the same grant usable again.
--   * Deleting a voice, blocking a person or blocking an account revokes the
--     related permissions. Access after any revocation needs a new owner
--     approval.
--   * check_voice_access() and start_connection_call() enforce the same rules
--     on the server. The client only shows state.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Directional revoke
--    Old version revoked every row on the connection where the caller was
--    grantor OR grantee. That ended both directions at once. Replace it with
--    an explicit direction:
--      p_direction = 'my_voice'   -> caller is the voice owner (grantor)
--      p_direction = 'peer_voice' -> caller holds access to the peer's voice
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.revoke_voice_access(uuid);

CREATE OR REPLACE FUNCTION public.revoke_voice_access(
  p_connection_id uuid,
  p_direction text
)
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

  IF p_direction IS NULL OR p_direction NOT IN ('my_voice', 'peer_voice') THEN
    RAISE EXCEPTION 'INVALID_DIRECTION';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF v_uid NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = CASE WHEN p_direction = 'my_voice'
                           THEN 'Revoked by voice owner'
                           ELSE 'Revoked by recipient' END,
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested')
    AND CASE WHEN p_direction = 'my_voice'
             THEN grantor_id = v_uid
             ELSE grantee_id = v_uid END;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PERMISSION_NOT_FOUND';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_voice_access(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_voice_access(uuid, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. Per-direction state in the connection-facing view
--    Existing columns keep their order. New columns are added at the end:
--      their_voice_access: peer -> me  ('granted' | 'requested' | 'revoked' | 'none')
--      my_voice_access:    me -> peer  ('granted' | 'requested' | 'revoked' | 'none')
--      my_voice_available: my own voice can be shared right now
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.connection_profiles
WITH (security_barrier = true) AS
SELECT
  c.id AS connection_id,
  c.status,
  CASE WHEN c.requester_id = auth.uid() THEN 'outgoing' ELSE 'incoming' END AS direction,
  (c.owner_id = auth.uid()) AS i_am_owner,
  peer.full_name AS peer_name,
  peer.avatar_path AS peer_avatar_path,
  peer.contact_id AS peer_contact_id,
  CASE WHEN c.status = 'active' THEN peer.about_me ELSE NULL END AS peer_about_me,
  peer.about_character AS peer_about_character,
  (
    peer.is_active
    AND NOT peer.is_permanently_blocked
    AND EXISTS (
      SELECT 1 FROM public.voice_profiles v
      WHERE v.user_id = peer.id
        AND v.clone_status = 'ready'
        AND v.is_enabled
        AND NOT v.is_deleted
    )
  ) AS peer_voice_available,
  EXISTS (
    SELECT 1 FROM public.voice_permissions vp
    WHERE vp.connection_id = c.id AND vp.grantor_id = peer.id
      AND vp.grantee_id = auth.uid() AND vp.status = 'granted'
  ) AS peer_granted_me_voice,
  EXISTS (
    SELECT 1 FROM public.voice_permissions vp
    WHERE vp.connection_id = c.id AND vp.grantor_id = auth.uid()
      AND vp.grantee_id = peer.id AND vp.status = 'granted'
  ) AS my_voice_granted_to_peer,
  EXISTS (
    SELECT 1 FROM public.voice_permissions vp
    WHERE vp.connection_id = c.id AND vp.grantor_id = auth.uid()
      AND vp.grantee_id = peer.id AND vp.status = 'requested'
  ) AS peer_requested_my_voice,
  EXISTS (
    SELECT 1 FROM public.voice_permissions vp
    WHERE vp.connection_id = c.id AND vp.grantor_id = peer.id
      AND vp.grantee_id = auth.uid() AND vp.status = 'requested'
  ) AS my_voice_request_pending,
  c.created_at,
  c.updated_at,
  c.status_changed_at,
  COALESCE((
    SELECT vp.status FROM public.voice_permissions vp
    WHERE vp.connection_id = c.id
      AND vp.grantor_id = peer.id
      AND vp.grantee_id = auth.uid()
  ), 'none') AS their_voice_access,
  COALESCE((
    SELECT vp.status FROM public.voice_permissions vp
    WHERE vp.connection_id = c.id
      AND vp.grantor_id = auth.uid()
      AND vp.grantee_id = peer.id
  ), 'none') AS my_voice_access,
  (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles me
      WHERE me.id = auth.uid()
        AND me.is_active
        AND NOT me.is_permanently_blocked
    )
    AND EXISTS (
      SELECT 1 FROM public.voice_profiles v
      WHERE v.user_id = auth.uid()
        AND v.clone_status = 'ready'
        AND v.is_enabled
        AND NOT v.is_deleted
    )
  ) AS my_voice_available
FROM public.connections c
JOIN public.profiles peer
  ON peer.id = CASE WHEN c.requester_id = auth.uid() THEN c.owner_id ELSE c.requester_id END
WHERE auth.uid() IS NOT NULL
  AND auth.uid() IN (c.requester_id, c.owner_id);

REVOKE ALL ON public.connection_profiles FROM anon, authenticated;
GRANT SELECT ON public.connection_profiles TO authenticated;
