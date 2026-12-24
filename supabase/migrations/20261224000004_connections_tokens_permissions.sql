-- =============================================================================
-- Chai Phase 39 - Migration 4: Share tokens, connections, voice permissions
-- =============================================================================
-- Rules enforced here:
--   * A share link is a 64-char token. Only its SHA-256 hash is stored.
--   * Links expire after 1 hour, are single use, and only the owner creates them.
--   * Opening a link creates a pending request. The owner must approve.
--   * Voice permission is directional: (grantor = voice owner, grantee = user).
--   * Only the grantor can grant. Either party can revoke.
--   * All writes go through SECURITY DEFINER functions; tables are read-only.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. share_tokens: store a hash, add revoke, remove client insert
-- ---------------------------------------------------------------------------
ALTER TABLE public.share_tokens RENAME COLUMN token TO token_hash;
ALTER TABLE public.share_tokens ADD COLUMN IF NOT EXISTS revoked_at timestamptz;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'share_tokens_token_key'
             AND conrelid = 'public.share_tokens'::regclass) THEN
    ALTER TABLE public.share_tokens RENAME CONSTRAINT share_tokens_token_key TO share_tokens_token_hash_key;
  END IF;
END;
$$;

ALTER TABLE public.share_tokens DROP CONSTRAINT IF EXISTS chk_token_format;
ALTER TABLE public.share_tokens
  ADD CONSTRAINT chk_token_hash_format CHECK (token_hash ~ '^[0-9a-f]{64}$');

DROP POLICY IF EXISTS owner_create_tokens ON public.share_tokens;
DROP POLICY IF EXISTS owner_view_own_tokens ON public.share_tokens;
DROP POLICY IF EXISTS share_tokens_select_own ON public.share_tokens;

ALTER TABLE public.share_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY share_tokens_select_own ON public.share_tokens
  FOR SELECT TO authenticated USING (owner_id = auth.uid());

REVOKE ALL ON public.share_tokens FROM anon, authenticated;
GRANT SELECT (id, owner_id, created_at, expires_at, is_used, used_at, revoked_at)
  ON public.share_tokens TO authenticated;
GRANT ALL ON public.share_tokens TO service_role;

CREATE OR REPLACE VIEW public.my_share_tokens
WITH (security_invoker = true) AS
SELECT id, created_at, expires_at, is_used, used_at, revoked_at
FROM public.share_tokens
WHERE owner_id = auth.uid();

REVOKE ALL ON public.my_share_tokens FROM anon, authenticated;
GRANT SELECT ON public.my_share_tokens TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. connections: one row per unordered pair, server writes only
-- ---------------------------------------------------------------------------
ALTER TABLE public.connections ADD COLUMN IF NOT EXISTS user_low uuid
  GENERATED ALWAYS AS (LEAST(requester_id, owner_id)) STORED;
ALTER TABLE public.connections ADD COLUMN IF NOT EXISTS user_high uuid
  GENERATED ALWAYS AS (GREATEST(requester_id, owner_id)) STORED;

ALTER TABLE public.connections DROP CONSTRAINT IF EXISTS uq_connection_pair;
CREATE UNIQUE INDEX IF NOT EXISTS uq_connections_pair
  ON public.connections (user_low, user_high);

DROP POLICY IF EXISTS requester_creates_connection ON public.connections;
DROP POLICY IF EXISTS participants_update_connection ON public.connections;
DROP POLICY IF EXISTS participants_view_connection ON public.connections;
DROP POLICY IF EXISTS connections_select_party ON public.connections;

ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY connections_select_party ON public.connections
  FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = owner_id);

REVOKE ALL ON public.connections FROM anon, authenticated;
GRANT SELECT ON public.connections TO authenticated;
GRANT ALL ON public.connections TO service_role;

-- ---------------------------------------------------------------------------
-- 3. voice_permissions: add requested state, server writes only
-- ---------------------------------------------------------------------------
ALTER TABLE public.voice_permissions ALTER COLUMN granted_at DROP NOT NULL;
ALTER TABLE public.voice_permissions ALTER COLUMN granted_at DROP DEFAULT;

ALTER TABLE public.voice_permissions DROP CONSTRAINT IF EXISTS voice_permissions_status_check;
ALTER TABLE public.voice_permissions
  ADD CONSTRAINT voice_permissions_status_check
  CHECK (status IN ('requested', 'granted', 'revoked'));

ALTER TABLE public.voice_permissions DROP CONSTRAINT IF EXISTS chk_revoke_fields_consistent;
ALTER TABLE public.voice_permissions
  ADD CONSTRAINT chk_permission_state
  CHECK (
    (status IN ('requested', 'granted') AND revoked_at IS NULL)
    OR
    (status = 'revoked' AND revoked_at IS NOT NULL)
  );

DROP POLICY IF EXISTS grantor_creates_permission ON public.voice_permissions;
DROP POLICY IF EXISTS grantor_revokes_permission ON public.voice_permissions;
DROP POLICY IF EXISTS parties_view_voice_permission ON public.voice_permissions;
DROP POLICY IF EXISTS voice_permissions_select_party ON public.voice_permissions;

ALTER TABLE public.voice_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY voice_permissions_select_party ON public.voice_permissions
  FOR SELECT TO authenticated
  USING (auth.uid() = grantor_id OR auth.uid() = grantee_id);

REVOKE ALL ON public.voice_permissions FROM anon, authenticated;
GRANT SELECT ON public.voice_permissions TO authenticated;
GRANT ALL ON public.voice_permissions TO service_role;

-- ---------------------------------------------------------------------------
-- 4. user_blocks: blocking goes through a function so access ends at once
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS user_create_block ON public.user_blocks;
DROP POLICY IF EXISTS user_remove_own_initiated_block ON public.user_blocks;
DROP POLICY IF EXISTS user_blocks_select_own ON public.user_blocks;

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_blocks_select_own ON public.user_blocks
  FOR SELECT TO authenticated USING (blocker_id = auth.uid());

REVOKE ALL ON public.user_blocks FROM anon, authenticated;
GRANT SELECT ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;

-- ---------------------------------------------------------------------------
-- 5. Create a share token (returns the raw token once)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_share_token()
RETURNS TABLE (share_token text, token_expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_raw text;
  v_exp timestamptz := now() + interval '1 hour';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = v_uid AND p.is_active AND NOT p.is_permanently_blocked
  ) THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  -- One active link per owner: old unused links stop working.
  UPDATE public.share_tokens
  SET revoked_at = now()
  WHERE owner_id = v_uid AND is_used = false AND revoked_at IS NULL;

  v_raw := replace(gen_random_uuid()::text, '-', '') ||
           replace(gen_random_uuid()::text, '-', '');

  INSERT INTO public.share_tokens (owner_id, token_hash, expires_at)
  VALUES (v_uid, encode(sha256(convert_to(v_raw, 'UTF8')), 'hex'), v_exp);

  RETURN QUERY SELECT v_raw, v_exp;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Preview a link (no consumption, no internal IDs)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.preview_share_token(p_token text)
RETURNS TABLE (full_name text, avatar_path text, about_character text, contact_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p.full_name, p.avatar_path, p.about_character, p.contact_id
  FROM public.share_tokens st
  JOIN public.profiles p ON p.id = st.owner_id
  WHERE st.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    AND st.is_used = false
    AND st.revoked_at IS NULL
    AND st.expires_at > now()
    AND p.is_active = true
    AND p.is_permanently_blocked = false
  LIMIT 1;
$$;

-- ---------------------------------------------------------------------------
-- 7. Request a connection from a share link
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
    IF v_conn.status IN ('pending', 'active') THEN
      RAISE EXCEPTION 'CONNECTION_ALREADY_EXISTS';
    END IF;

    UPDATE public.connections
    SET requester_id = v_uid,
        owner_id = v_tok.owner_id,
        share_token_id = v_tok.id,
        status = 'pending',
        status_changed_by = NULL,
        status_changed_at = NULL,
        request_message = left(p_message, 200),
        updated_at = now()
    WHERE id = v_conn.id
    RETURNING id INTO v_id;
  ELSE
    INSERT INTO public.connections
      (requester_id, owner_id, share_token_id, status, request_message)
    VALUES
      (v_uid, v_tok.owner_id, v_tok.id, 'pending', left(p_message, 200))
    RETURNING id INTO v_id;
  END IF;

  UPDATE public.share_tokens
  SET is_used = true, used_by = v_uid, used_at = now()
  WHERE id = v_tok.id;

  RETURN v_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Approve or reject a request (owner only)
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
      updated_at = now()
  WHERE id = p_connection_id;

  RETURN CASE WHEN p_approve THEN 'active' ELSE 'rejected' END;
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. End a connection (either party). Ends both permission directions.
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

  UPDATE public.connections
  SET status = 'revoked',
      status_changed_by = v_uid,
      status_changed_at = now(),
      updated_at = now()
  WHERE id = p_connection_id;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Connection removed',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested');
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. Voice access: request, grant, revoke (directional)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_voice_access(p_connection_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v         public.connections%ROWTYPE;
  v_grantor uuid;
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

  v_grantor := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v_uid AND b.blocked_id = v_grantor)
       OR (b.blocker_id = v_grantor AND b.blocked_id = v_uid)
  ) THEN
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id IN (v_uid, v_grantor)
      AND (NOT p.is_active OR p.is_permanently_blocked)
  ) THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.voice_profiles vp
    WHERE vp.user_id = v_grantor
      AND vp.clone_status = 'ready'
      AND vp.is_enabled
      AND NOT vp.is_deleted
  ) THEN
    RAISE EXCEPTION 'VOICE_UNAVAILABLE';
  END IF;

  INSERT INTO public.voice_permissions
    (connection_id, grantor_id, grantee_id, status, granted_at, revoked_at, revoke_reason)
  VALUES
    (p_connection_id, v_grantor, v_uid, 'requested', NULL, NULL, NULL)
  ON CONFLICT (grantor_id, grantee_id) DO UPDATE
    SET connection_id = EXCLUDED.connection_id,
        status = 'requested',
        granted_at = NULL,
        revoked_at = NULL,
        revoke_reason = NULL,
        updated_at = now()
    WHERE public.voice_permissions.status <> 'granted';
END;
$$;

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

CREATE OR REPLACE FUNCTION public.revoke_voice_access(p_connection_id uuid)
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

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Revoked by user',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested')
    AND (grantor_id = v_uid OR grantee_id = v_uid);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PERMISSION_NOT_FOUND';
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 11. Connection-facing view (no user IDs, no email, no voice secrets)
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
  c.status_changed_at
FROM public.connections c
JOIN public.profiles peer
  ON peer.id = CASE WHEN c.requester_id = auth.uid() THEN c.owner_id ELSE c.requester_id END
WHERE auth.uid() IS NOT NULL
  AND auth.uid() IN (c.requester_id, c.owner_id);

REVOKE ALL ON public.connection_profiles FROM anon, authenticated;
GRANT SELECT ON public.connection_profiles TO authenticated;

-- ---------------------------------------------------------------------------
-- 12. Drop the old plaintext-token consumer (replaced by request_connection)
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.consume_share_token(text, uuid);

-- ---------------------------------------------------------------------------
-- 13. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.create_share_token() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.preview_share_token(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.request_connection(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.respond_connection(uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.remove_connection(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.request_voice_access(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_voice_access(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.revoke_voice_access(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_share_token() TO authenticated;
GRANT EXECUTE ON FUNCTION public.preview_share_token(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_connection(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_connection(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_connection(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_voice_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.grant_voice_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_voice_access(uuid) TO authenticated;
