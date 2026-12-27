-- =============================================================================
-- Chai - Migration 17: Account and connection safety lifecycle
-- =============================================================================
-- BLOCK POLICY (one user blocks another user):
--   * The connection becomes 'blocked'. The blocker gets a user_initiated
--     user_blocks row. A blocked connection cannot be used by any call or
--     request function.
--   * Both voice permission directions on the connection are revoked at once.
--   * Active calls on the connection end as failed / user_blocked / blocked.
--   * start_connection_call() and authorize_connection_call() refuse the pair.
--   * Unblock is allowed only for a user block and never for a permanently
--     blocked account. After an allowed unblock the connection returns to its
--     earlier state (active, or cancelled/rejected for a pending request), but
--     voice access stays revoked until the voice owner grants it again.
--
-- PERMANENT BLOCK (third confirmed safety alert):
--   * profiles.is_permanently_blocked = true and is_active = false. A trigger
--     locks both flags, so no client can clear them or change a blocked
--     profile.
--   * All active calls of the account end at once (safety_state = blocked).
--   * Every voice permission in both directions is revoked.
--   * All connections are blocked and get a system_permanent block row.
--   * Share tokens are revoked. The account cannot use share links, connection
--     requests, voice access or calls.
--   * Alerts 1 and 2 can still be appealed. The third alert cannot be appealed.
--     An approved appeal of an earlier alert never lifts the permanent block.
--
-- DATA DELETION LIFECYCLE AFTER PERMANENT BLOCKING:
--   Step 1 (inside the blocking transaction):
--     purge_permanently_blocked_account() deletes or scrubs the personal data
--     and content of the account, writes one data_deletion_log row and queues
--     external cleanup jobs. The database cleanup is done at once.
--   Step 2 (backend cleanup worker):
--     data_cleanup_jobs removes stored media, removes the provider voice model
--     and bans the login. When every job is done the log row becomes
--     'completed'. Both tables are append-only audit records.
--
-- DELETED AT PERMANENT BLOCK:
--   Profile identity and content (name, original contact id, photo, About Me,
--   About Character, private AI memory, push token), voice profile row, every call
--   summary owned by the account, share tokens, user settings, and connection
--   request messages.
-- RETAINED (minimum needed legally or operationally):
--   safety_alerts and moderation_events (immutable safety and moderation
--   record), call_sessions and call_participants metadata (call history of the
--   other participant, and safety records reference them), user_reports,
--   revoked voice_permissions (proof that access ended), blocked connections
--   and system_permanent user_blocks (enforcement), subscriptions and
--   usage_daily (billing and usage records), the deletion log and its jobs.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Deletion audit log and external cleanup queue (service role only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.data_deletion_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  deletion_reason text NOT NULL
    CHECK (deletion_reason IN ('permanent_block')),
  policy_version text NOT NULL DEFAULT '2026-12-27',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'failed')),
  deleted_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  retained_categories jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  completed_at timestamp with time zone
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_data_deletion_log_user_reason
  ON public.data_deletion_log (user_id, deletion_reason);

CREATE TABLE IF NOT EXISTS public.data_cleanup_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deletion_log_id uuid NOT NULL
    REFERENCES public.data_deletion_log(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  job_type text NOT NULL
    CHECK (job_type IN ('storage_object', 'provider_voice', 'auth_ban')),
  bucket text,
  object_path text,
  provider_voice_id text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'done', 'failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  completed_at timestamp with time zone,
  CONSTRAINT chk_storage_job_fields CHECK (
    job_type <> 'storage_object'
    OR (bucket IS NOT NULL AND object_path IS NOT NULL)
  ),
  CONSTRAINT chk_provider_job_fields CHECK (
    job_type <> 'provider_voice' OR provider_voice_id IS NOT NULL
  )
);

CREATE INDEX IF NOT EXISTS idx_data_cleanup_jobs_work
  ON public.data_cleanup_jobs (status, created_at)
  WHERE status IN ('pending', 'failed');
CREATE INDEX IF NOT EXISTS idx_data_cleanup_jobs_log
  ON public.data_cleanup_jobs (deletion_log_id);

COMMENT ON TABLE public.data_deletion_log IS
  'Append-only audit of data deletion. status pending = database data is already deleted, external cleanup jobs are not finished.';
COMMENT ON TABLE public.data_cleanup_jobs IS
  'External cleanup tasks queued by a data deletion. Processed by the backend worker.';

ALTER TABLE public.data_deletion_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_cleanup_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.data_deletion_log FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.data_cleanup_jobs FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.data_deletion_log TO service_role;
GRANT ALL ON public.data_cleanup_jobs TO service_role;

-- Audit rows cannot be deleted. Only progress fields can change.
CREATE OR REPLACE FUNCTION public.prevent_deletion_record_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_data_deletion_log_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.id <> OLD.id
     OR NEW.user_id <> OLD.user_id
     OR NEW.deletion_reason <> OLD.deletion_reason
     OR NEW.policy_version <> OLD.policy_version
     OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
  END IF;
  -- Result fields are written once, then locked.
  IF NEW.deleted_counts IS DISTINCT FROM OLD.deleted_counts
     AND OLD.deleted_counts <> '{}'::jsonb THEN
    RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
  END IF;
  IF NEW.retained_categories IS DISTINCT FROM OLD.retained_categories
     AND jsonb_array_length(OLD.retained_categories) > 0 THEN
    RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
  END IF;
  IF OLD.status = 'completed' AND NEW.status <> 'completed' THEN
    RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_data_cleanup_job_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.id <> OLD.id
     OR NEW.deletion_log_id <> OLD.deletion_log_id
     OR NEW.user_id <> OLD.user_id
     OR NEW.job_type <> OLD.job_type
     OR NEW.bucket IS DISTINCT FROM OLD.bucket
     OR NEW.object_path IS DISTINCT FROM OLD.object_path
     OR NEW.provider_voice_id IS DISTINCT FROM OLD.provider_voice_id
     OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
  END IF;
  IF OLD.status = 'done' AND NEW.status <> 'done' THEN
    RAISE EXCEPTION 'DELETION_RECORD_IMMUTABLE';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_deletion_record_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_data_deletion_log_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_data_cleanup_job_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_data_deletion_log_no_delete ON public.data_deletion_log;
CREATE TRIGGER trg_data_deletion_log_no_delete
  BEFORE DELETE ON public.data_deletion_log
  FOR EACH ROW EXECUTE FUNCTION public.prevent_deletion_record_delete();

DROP TRIGGER IF EXISTS trg_data_deletion_log_guard ON public.data_deletion_log;
CREATE TRIGGER trg_data_deletion_log_guard
  BEFORE UPDATE ON public.data_deletion_log
  FOR EACH ROW EXECUTE FUNCTION public.guard_data_deletion_log_update();

DROP TRIGGER IF EXISTS trg_data_cleanup_jobs_no_delete ON public.data_cleanup_jobs;
CREATE TRIGGER trg_data_cleanup_jobs_no_delete
  BEFORE DELETE ON public.data_cleanup_jobs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_deletion_record_delete();

DROP TRIGGER IF EXISTS trg_data_cleanup_jobs_guard ON public.data_cleanup_jobs;
CREATE TRIGGER trg_data_cleanup_jobs_guard
  BEFORE UPDATE ON public.data_cleanup_jobs
  FOR EACH ROW EXECUTE FUNCTION public.guard_data_cleanup_job_update();

-- ---------------------------------------------------------------------------
-- 2. Permanent block flags cannot be cleared or changed by a client
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_permanent_block()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Clients cannot change the account state flags in either direction.
  IF current_user IN ('authenticated', 'anon')
     AND (NEW.is_permanently_blocked IS DISTINCT FROM OLD.is_permanently_blocked
          OR NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
    RAISE EXCEPTION 'ACCOUNT_FLAGS_PROTECTED';
  END IF;

  IF OLD.is_permanently_blocked THEN
    -- The permanent block is final for every role.
    IF NEW.is_permanently_blocked IS NOT TRUE OR NEW.is_active IS TRUE THEN
      RAISE EXCEPTION 'PERMANENT_BLOCK_IMMUTABLE';
    END IF;
    -- A blocked account cannot edit its own profile row.
    IF current_user IN ('authenticated', 'anon') THEN
      RAISE EXCEPTION 'ACCOUNT_PERMANENTLY_BLOCKED';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profile_permanent_block() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_guard_permanent_block ON public.profiles;
CREATE TRIGGER trg_profiles_guard_permanent_block
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_permanent_block();

-- ---------------------------------------------------------------------------
-- 3. Purge a permanently blocked account (idempotent, service role only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purge_permanently_blocked_account(p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing   uuid;
  v_log        uuid;
  v_avatar     text;
  v_voice      public.voice_profiles%ROWTYPE;
  v_deleted    jsonb := '{}'::jsonb;
  v_retained   jsonb;
  v_count      integer;
  v_voice_del  integer := 0;
  v_jobs       integer := 0;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'USER_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_user_id AND is_permanently_blocked
  ) THEN
    RAISE EXCEPTION 'NOT_PERMANENTLY_BLOCKED';
  END IF;

  SELECT id INTO v_existing
  FROM public.data_deletion_log
  WHERE user_id = p_user_id AND deletion_reason = 'permanent_block';
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  INSERT INTO public.data_deletion_log (user_id, deletion_reason)
  VALUES (p_user_id, 'permanent_block')
  RETURNING id INTO v_log;

  -- Profile photo: queue the stored file for removal.
  SELECT avatar_path INTO v_avatar FROM public.profiles WHERE id = p_user_id;
  IF v_avatar IS NOT NULL THEN
    INSERT INTO public.data_cleanup_jobs
      (deletion_log_id, user_id, job_type, bucket, object_path)
    VALUES (v_log, p_user_id, 'storage_object', 'avatars', v_avatar);
  END IF;

  -- Voice: queue sample and provider model removal, then delete the row.
  SELECT * INTO v_voice FROM public.voice_profiles WHERE user_id = p_user_id;
  IF FOUND THEN
    IF v_voice.storage_path IS NOT NULL THEN
      INSERT INTO public.data_cleanup_jobs
        (deletion_log_id, user_id, job_type, bucket, object_path)
      VALUES (v_log, p_user_id, 'storage_object', 'voice-files', v_voice.storage_path);
    END IF;
    IF v_voice.elevenlabs_voice_id IS NOT NULL THEN
      INSERT INTO public.data_cleanup_jobs
        (deletion_log_id, user_id, job_type, provider_voice_id)
      VALUES (v_log, p_user_id, 'provider_voice', v_voice.elevenlabs_voice_id);
    END IF;
    DELETE FROM public.voice_profiles WHERE user_id = p_user_id;
    GET DIAGNOSTICS v_voice_del = ROW_COUNT;
  END IF;

  -- Keep only the row keys and account state flags on the profile.
  UPDATE public.profiles
  SET full_name = 'Blocked account',
      contact_id = public.generate_contact_id(),
      avatar_path = NULL,
      about_me = NULL,
      about_character = NULL,
      memory_opt_in = false,
      memory_text = NULL,
      push_token = NULL,
      updated_at = now()
  WHERE id = p_user_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := jsonb_set(v_deleted, '{profile_fields_scrubbed}', to_jsonb(v_count), true);

  -- Private summaries owned by the blocked account.
  DELETE FROM public.call_summaries WHERE user_id = p_user_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := jsonb_set(v_deleted, '{call_summaries_deleted}', to_jsonb(v_count), true);

  -- Share links and settings of the blocked account.
  DELETE FROM public.share_tokens WHERE owner_id = p_user_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := jsonb_set(v_deleted, '{share_tokens_deleted}', to_jsonb(v_count), true);

  DELETE FROM public.user_settings WHERE user_id = p_user_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := jsonb_set(v_deleted, '{user_settings_deleted}', to_jsonb(v_count), true);

  -- Connection rows stay blocked for enforcement. Remove the request note.
  UPDATE public.connections
  SET request_message = NULL,
      updated_at = now()
  WHERE (requester_id = p_user_id OR owner_id = p_user_id)
    AND request_message IS NOT NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := jsonb_set(v_deleted, '{connection_messages_cleared}', to_jsonb(v_count), true);

  -- Ban the login so the account cannot sign in again.
  INSERT INTO public.data_cleanup_jobs (deletion_log_id, user_id, job_type)
  VALUES (v_log, p_user_id, 'auth_ban');

  SELECT count(*) INTO v_jobs
  FROM public.data_cleanup_jobs
  WHERE deletion_log_id = v_log;

  v_deleted := v_deleted || jsonb_build_object(
    'voice_profiles_deleted', v_voice_del,
    'cleanup_jobs_queued', v_jobs
  );

  v_retained := '[
    {"category":"safety_alerts","reason":"Immutable legal and safety enforcement record."},
    {"category":"moderation_events","reason":"Immutable moderation record."},
    {"category":"call_sessions_and_participants","reason":"Call metadata for the other participant and for safety records."},
    {"category":"user_reports","reason":"Safety reports."},
    {"category":"voice_permissions_revoked","reason":"Proof that voice access ended in both directions."},
    {"category":"connections_and_blocks","reason":"Enforces the permanent block."},
    {"category":"subscriptions_and_usage","reason":"Billing and usage records."},
    {"category":"deletion_audit","reason":"This deletion record and its cleanup jobs."}
  ]'::jsonb;

  UPDATE public.data_deletion_log
  SET deleted_counts = v_deleted,
      retained_categories = v_retained,
      status = 'pending'
  WHERE id = v_log;

  RETURN v_log;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_permanently_blocked_account(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_permanently_blocked_account(uuid) TO service_role;

-- ---------------------------------------------------------------------------
-- 4a. Normal connection revoke: end active calls before voice permissions
--     are revoked, so calls keep end_reason = connection_removed.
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
  IF v.status <> 'active' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;

  UPDATE public.connections
  SET status = 'revoked',
      status_changed_by = v_uid,
      status_changed_at = now(),
      blocked_from_status = NULL,
      updated_at = now()
  WHERE id = p_connection_id;

  -- End active calls FIRST, before the permission revoke trigger runs.
  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'connection_removed',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE connection_id = p_connection_id
    AND ended_at IS NULL;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Connection removed',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested');
END;
$$;

REVOKE ALL ON FUNCTION public.remove_connection(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remove_connection(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Block: end active calls before voice permissions are revoked
--    The permission revoke trigger also ends calls. The block must close
--    calls first so they carry end_reason = user_blocked and
--    safety_state = blocked.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.block_connection(
  p_connection_id uuid,
  p_reason text DEFAULT NULL
)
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
  IF v.status = 'blocked' THEN
    RAISE EXCEPTION 'CONNECTION_ALREADY_BLOCKED';
  END IF;
  IF v.status NOT IN ('pending', 'active') THEN
    RAISE EXCEPTION 'INVALID_STATE';
  END IF;

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  INSERT INTO public.user_blocks (blocker_id, blocked_id, block_type, reason)
  VALUES (v_uid, v_peer, 'user_initiated', left(p_reason, 500))
  ON CONFLICT (blocker_id, blocked_id) DO NOTHING;

  UPDATE public.connections
  SET status = 'blocked',
      blocked_from_status = v.status,
      status_changed_by = v_uid,
      status_changed_at = now(),
      updated_at = now()
  WHERE id = p_connection_id;

  -- End active calls FIRST, before the permission revoke trigger runs.
  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'user_blocked',
      safety_state = 'blocked',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE connection_id = p_connection_id AND ended_at IS NULL;

  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'User blocked',
      updated_at = now()
  WHERE connection_id = p_connection_id
    AND status IN ('granted', 'requested');
END;
$$;

REVOKE ALL ON FUNCTION public.block_connection(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.block_connection(uuid, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 5. Third alert: permanent block, immediate termination and data purge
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

  -- End affected calls FIRST so they keep safety_state = 'blocked'.
  UPDATE public.call_sessions
  SET status = 'failed',
      ended_at = now(),
      end_reason = 'account_blocked',
      safety_state = 'blocked',
      duration_seconds = GREATEST(
        0,
        floor(extract(epoch FROM (now() - COALESCE(connected_at, initiated_at))))::integer
      )
  WHERE ended_at IS NULL
    AND (
      voice_owner_id = NEW.user_id
      OR id IN (SELECT session_id FROM public.call_participants WHERE user_id = NEW.user_id)
    );

  -- Terminate every voice permission in both directions.
  UPDATE public.voice_permissions
  SET status = 'revoked',
      revoked_at = now(),
      revoke_reason = 'Account permanently blocked',
      updated_at = now()
  WHERE (grantor_id = NEW.user_id OR grantee_id = NEW.user_id)
    AND status IN ('granted', 'requested');

  -- Stop all connection access.
  UPDATE public.connections
  SET blocked_from_status = status,
      status = 'blocked',
      status_changed_by = NEW.user_id,
      status_changed_at = now(),
      updated_at = now()
  WHERE (requester_id = NEW.user_id OR owner_id = NEW.user_id)
    AND status IN ('pending', 'active');

  -- Stop all share links.
  UPDATE public.share_tokens
  SET revoked_at = now()
  WHERE owner_id = NEW.user_id
    AND is_used = false
    AND revoked_at IS NULL;

  -- Permanent system block between the account and every connected person.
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

  -- Delete personal data and queue external cleanup in the same transaction.
  PERFORM public.purge_permanently_blocked_account(NEW.user_id);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_permanent_block() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Unblock: a permanent block can never be lifted
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.unblock_connection(p_connection_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v         public.connections%ROWTYPE;
  v_peer    uuid;
  v_restore text;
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
  IF v.status <> 'blocked' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_BLOCKED';
  END IF;

  -- A system permanent block or a permanently blocked account is final.
  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE ((b.blocker_id = v.requester_id AND b.blocked_id = v.owner_id)
        OR (b.blocker_id = v.owner_id AND b.blocked_id = v.requester_id))
      AND b.block_type = 'system_permanent'
  ) OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id IN (v.requester_id, v.owner_id)
      AND p.is_permanently_blocked
  ) THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;

  v_peer := CASE WHEN v.requester_id = v_uid THEN v.owner_id ELSE v.requester_id END;

  DELETE FROM public.user_blocks
  WHERE blocker_id = v_uid AND blocked_id = v_peer
    AND block_type = 'user_initiated';

  IF NOT EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v.requester_id AND b.blocked_id = v.owner_id)
       OR (b.blocker_id = v.owner_id AND b.blocked_id = v.requester_id)
  ) THEN
    IF v.blocked_from_status = 'pending' THEN
      IF v.status_changed_by = v.requester_id THEN
        v_restore := 'cancelled';
      ELSE
        v_restore := 'rejected';
      END IF;
    ELSE
      v_restore := 'active';
    END IF;

    UPDATE public.connections
    SET status = v_restore,
        status_changed_by = v_uid,
        status_changed_at = now(),
        blocked_from_status = NULL,
        updated_at = now()
    WHERE id = p_connection_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.unblock_connection(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.unblock_connection(uuid) TO authenticated;
