-- =============================================================================
-- Chai Phase 39 - Migration 7: Fix create_share_token search path
-- =============================================================================
-- pgcrypto lives in the extensions schema on Supabase. gen_random_bytes must be
-- resolvable, so the function search path includes extensions.
-- =============================================================================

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

  v_raw := encode(gen_random_bytes(32), 'hex');

  INSERT INTO public.share_tokens (owner_id, token_hash, expires_at)
  VALUES (v_uid, encode(sha256(convert_to(v_raw, 'UTF8')), 'hex'), v_exp);

  RETURN QUERY SELECT v_raw, v_exp;
END;
$$;

REVOKE ALL ON FUNCTION public.create_share_token() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_share_token() TO authenticated;
