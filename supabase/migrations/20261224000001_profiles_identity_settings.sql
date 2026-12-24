-- =============================================================================
-- Chai Phase 39 - Migration 1: Profiles, ContactID, settings, subscriptions
-- =============================================================================
-- Strategy notes:
--   * public.profiles already exists with 0 rows. We keep it, remove the
--     legacy email copy (auth.users owns email), and add safe profile fields.
--   * public.settings held old call setup fields plus plan. It is renamed to
--     settings_legacy and locked. Plan moves to subscriptions (server only).
--   * ContactID stays a display identifier only. It is never a lookup key.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles DROP COLUMN IF EXISTS email;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_path text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS memory_opt_in boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS memory_text text;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS chk_memory_text_length;
ALTER TABLE public.profiles
  ADD CONSTRAINT chk_memory_text_length
  CHECK (memory_text IS NULL OR length(memory_text) <= 2000);

-- Profiles must die with the auth user.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_id_fkey
  FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- ContactID is required and unique.
ALTER TABLE public.profiles ALTER COLUMN contact_id SET NOT NULL;
DROP INDEX IF EXISTS public.idx_profiles_contact_id;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_contact_id_key;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_contact_id_key UNIQUE (contact_id);

-- ---------------------------------------------------------------------------
-- 2. ContactID generation (race-safe through the unique constraint)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_contact_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  chars     text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  candidate text;
  i         integer;
BEGIN
  LOOP
    candidate := 'CHAI-';
    FOR i IN 1..8 LOOP
      candidate := candidate ||
        substr(chars, 1 + floor(random() * length(chars))::integer, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.profiles WHERE contact_id = candidate
    );
  END LOOP;
  RETURN candidate;
END;
$$;

CREATE OR REPLACE FUNCTION public.auto_assign_contact_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.contact_id IS NULL THEN
    NEW.contact_id := public.generate_contact_id();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_assign_contact_id ON public.profiles;
CREATE TRIGGER trg_profiles_assign_contact_id
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.auto_assign_contact_id();

-- ---------------------------------------------------------------------------
-- 3. user_settings (private preferences; replaces old settings)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id                   uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- NULL = keep summaries until the user deletes them. 30 / 60 = auto purge.
  summary_retention_days    integer CHECK (summary_retention_days IS NULL OR summary_retention_days IN (30, 60)) DEFAULT 30,
  call_notifications_enabled boolean NOT NULL DEFAULT true,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

COMMENT ON COLUMN public.user_settings.summary_retention_days IS
  '30 or 60 days. NULL means keep the summary until the user deletes it.';

-- ---------------------------------------------------------------------------
-- 4. subscriptions (server-owned source of truth for plan and limits)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  user_id             uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan                text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'premium')),
  status              text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled', 'expired')),
  provider            text,
  provider_ref        text,
  current_period_end  timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 5. New-user trigger: profile + ContactID + settings + free subscription
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      split_part(COALESCE(NEW.email, ''), '@', 1)
    )
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.subscriptions (user_id, plan) VALUES (NEW.id, 'free')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 6. Backfill existing users (does not overwrite existing rows)
-- ---------------------------------------------------------------------------
INSERT INTO public.profiles (id, full_name)
SELECT
  u.id,
  COALESCE(
    NULLIF(u.raw_user_meta_data->>'full_name', ''),
    split_part(COALESCE(u.email, ''), '@', 1)
  )
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

INSERT INTO public.user_settings (user_id)
SELECT u.id FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.subscriptions (user_id, plan)
SELECT u.id, 'free' FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 7. RLS: own profile only, safe columns only
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_profile_full_access ON public.profiles;
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;

CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT (
  id, full_name, avatar_path, contact_id, about_me, about_character,
  memory_opt_in, memory_text, push_token, is_active,
  is_permanently_blocked, created_at, updated_at
) ON public.profiles TO authenticated;
GRANT UPDATE (
  full_name, avatar_path, about_me, about_character,
  memory_opt_in, memory_text, push_token
) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- ---------------------------------------------------------------------------
-- 8. RLS: user_settings
-- ---------------------------------------------------------------------------
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_settings_select_own ON public.user_settings;
DROP POLICY IF EXISTS user_settings_update_own ON public.user_settings;

CREATE POLICY user_settings_select_own ON public.user_settings
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY user_settings_update_own ON public.user_settings
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON public.user_settings FROM anon, authenticated;
GRANT SELECT ON public.user_settings TO authenticated;
GRANT UPDATE (summary_retention_days, call_notifications_enabled)
  ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;

DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 9. RLS: subscriptions are read-only for the user
-- ---------------------------------------------------------------------------
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS subscriptions_select_own ON public.subscriptions;

CREATE POLICY subscriptions_select_own ON public.subscriptions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.subscriptions FROM anon, authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 10. Lock the old settings table (keep the data)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.settings') IS NOT NULL THEN
    ALTER TABLE public.settings RENAME TO settings_legacy;
  END IF;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.settings_legacy') IS NOT NULL THEN
    DROP POLICY IF EXISTS own_settings_full_access ON public.settings_legacy;
    ALTER TABLE public.settings_legacy ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.settings_legacy FROM anon, authenticated;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 11. Function privileges: no API access to trigger helpers
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.generate_contact_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.auto_assign_contact_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
