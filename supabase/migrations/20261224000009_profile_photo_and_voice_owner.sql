-- =============================================================================
-- Chai Phase 40 - Migration 9: Profile photos and own-voice ownership
-- =============================================================================
-- Rules:
--   * Avatar bucket is public-read, owner-write under <auth.uid()>/...
--   * About Me and About Character have length limits.
--   * Voice enable/disable stays owner-only (column grant from Phase 39).
--     Voice clone, replace and delete are backend-only (service role), so the
--     external voice model is always removed together with the row.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Profile photos: public-read bucket, owner-write folder
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS avatars_read ON storage.objects;
DROP POLICY IF EXISTS avatars_insert_own ON storage.objects;
DROP POLICY IF EXISTS avatars_update_own ON storage.objects;
DROP POLICY IF EXISTS avatars_delete_own ON storage.objects;

CREATE POLICY avatars_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY avatars_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY avatars_update_own ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY avatars_delete_own ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 2. Profile text limits
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS chk_about_lengths;
ALTER TABLE public.profiles
  ADD CONSTRAINT chk_about_lengths
  CHECK (
    (about_me IS NULL OR length(about_me) <= 1000)
    AND (about_character IS NULL OR length(about_character) <= 300)
  );

COMMENT ON COLUMN public.profiles.about_me IS
  'Public self description. Written by the owner. AI drafts need owner approval.';
COMMENT ON COLUMN public.profiles.about_character IS
  'Context for call introductions. Shown only to active connections.';
COMMENT ON COLUMN public.profiles.memory_text IS
  'Private AI memory. Never shown to other users and never sent to AI expansion.';

-- ---------------------------------------------------------------------------
-- 3. voice_profiles.updated_at
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_voice_profiles_updated_at ON public.voice_profiles;
CREATE TRIGGER trg_voice_profiles_updated_at
  BEFORE UPDATE ON public.voice_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
