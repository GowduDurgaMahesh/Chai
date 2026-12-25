-- =============================================================================
-- Chai Phase 40 fix - Migration 10: Unblock restores the connection
-- =============================================================================
-- Bug: unblock_connection deleted the caller's block row but left the
-- connection status at 'blocked'. The connection could never become active
-- again. This version deletes the caller's block and, when no block remains
-- between the two users, puts a blocked connection back to 'active'.
-- =============================================================================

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

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id FOR UPDATE;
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

  IF v.status = 'blocked' AND NOT EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v.requester_id AND b.blocked_id = v.owner_id)
       OR (b.blocker_id = v.owner_id AND b.blocked_id = v.requester_id)
  ) THEN
    UPDATE public.connections
    SET status = 'active',
        status_changed_by = v_uid,
        status_changed_at = now(),
        updated_at = now()
    WHERE id = p_connection_id;
  END IF;
END;
$$;
