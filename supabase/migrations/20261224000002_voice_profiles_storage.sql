-- =============================================================================
-- Chai Phase 39 - Migration 2: Voice profiles and private storage
-- =============================================================================
-- Rules enforced here:
--   * One voice per user. The owner is the only writer.
--   * elevenlabs_voice_id and storage_path never reach the client.
--   * Voice can be enabled / disabled by the owner; deletion is backend-only.
--   * Samples live in a private bucket under <auth.uid()>/...
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns and constraints
-- ---------------------------------------------------------------------------
ALTER TABLE public.voice_profiles ADD COLUMN IF NOT EXISTS consent_confirmed_at timestamptz;
ALTER TABLE public.voice_profiles ADD COLUMN IF NOT EXISTS mime_type text;
ALTER TABLE public.voice_profiles ADD COLUMN IF NOT EXISTS disabled_at timestamptz;

ALTER TABLE public.voice_profiles DROP CONSTRAINT IF EXISTS chk_consent_before_ready;
ALTER TABLE public.voice_profiles
  ADD CONSTRAINT chk_consent_before_ready
  CHECK (clone_status <> 'ready' OR consent_confirmed_at IS NOT NULL);

COMMENT ON COLUMN public.voice_profiles.consent_confirmed_at IS
  'When the owner attested that the uploaded sample is their own voice.';
COMMENT ON COLUMN public.voice_profiles.elevenlabs_voice_id IS
  'Server secret. Never expose through API views or client queries.';
COMMENT ON COLUMN public.voice_profiles.storage_path IS
  'Server secret. Path inside the private voice-files bucket.';

-- ---------------------------------------------------------------------------
-- 2. RLS: owner can read safe columns and toggle enable/disable only
-- ---------------------------------------------------------------------------
ALTER TABLE public.voice_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_voice_select ON public.voice_profiles;
DROP POLICY IF EXISTS own_voice_toggle ON public.voice_profiles;
DROP POLICY IF EXISTS grantee_check_voice_availability ON public.voice_profiles;
DROP POLICY IF EXISTS voice_profiles_select_own ON public.voice_profiles;
DROP POLICY IF EXISTS voice_profiles_update_own ON public.voice_profiles;

CREATE POLICY voice_profiles_select_own ON public.voice_profiles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY voice_profiles_update_own ON public.voice_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND is_deleted = false)
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON public.voice_profiles FROM anon, authenticated;
GRANT SELECT (
  id, user_id, clone_status, is_enabled, is_deleted, duration_seconds,
  file_size_bytes, consent_confirmed_at, mime_type, disabled_at,
  created_at, updated_at
) ON public.voice_profiles TO authenticated;
GRANT UPDATE (is_enabled) ON public.voice_profiles TO authenticated;
GRANT ALL ON public.voice_profiles TO service_role;

-- ---------------------------------------------------------------------------
-- 3. Safe owner view (no secrets)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.my_voice_profile
WITH (security_invoker = true) AS
SELECT
  id,
  clone_status,
  is_enabled,
  is_deleted,
  duration_seconds,
  file_size_bytes,
  consent_confirmed_at,
  mime_type,
  disabled_at,
  created_at,
  updated_at
FROM public.voice_profiles
WHERE user_id = auth.uid();

REVOKE ALL ON public.my_voice_profile FROM anon, authenticated;
GRANT SELECT ON public.my_voice_profile TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Storage: one private bucket, owner folder, size and type limits
-- ---------------------------------------------------------------------------
UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY[
      'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/m4a', 'audio/x-m4a',
      'audio/wav', 'audio/x-wav', 'audio/aac', 'audio/ogg', 'audio/webm'
    ]::text[]
WHERE id = 'voice-files';

-- The empty duplicate bucket voice-samples is left in place. Storage blocks direct
-- bucket deletes, and no policies exist on it, so no API role can use it. Keep
-- voice-files as the only writable bucket.

DROP POLICY IF EXISTS "Users can read own voice files" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload own voice files" ON storage.objects;
DROP POLICY IF EXISTS voice_files_select_own ON storage.objects;
DROP POLICY IF EXISTS voice_files_insert_own ON storage.objects;
DROP POLICY IF EXISTS voice_files_update_own ON storage.objects;
DROP POLICY IF EXISTS voice_files_delete_own ON storage.objects;

CREATE POLICY voice_files_select_own ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'voice-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY voice_files_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'voice-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY voice_files_update_own ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'voice-files' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'voice-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY voice_files_delete_own ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'voice-files' AND (storage.foldername(name))[1] = auth.uid()::text);
