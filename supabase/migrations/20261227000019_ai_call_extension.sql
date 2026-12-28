-- =============================================================================
-- Chai - Migration 19: AI-call minute extension (Rs 25 = 10 minutes)
-- =============================================================================
-- Rules:
--   * Available to all users. Pro/Premium can buy and use it whenever their
--     daily plan minutes are used up.
--   * Free users: one extension per calendar month (pending or paid order).
--   * 600 seconds per Rs 25 purchase. Minutes never expire. They stay until
--     consumed. A refund or chargeback voids the credit (service role only).
--   * AI calls only. The daily Contact Connection voice allowance
--     (plan_call_seconds / usage_daily) is not changed by this extension.
--   * Payment: an order starts as pending. Only a verified payment
--     confirmation (service role, for example a provider webhook) can mark
--     the order paid and create the credit. The client cannot mark any order
--     paid and cannot add minutes.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Entitlement rows (minute_credits) gain extension metadata
-- ---------------------------------------------------------------------------
ALTER TABLE public.minute_credits
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'ai_call_extension',
  ADD COLUMN IF NOT EXISTS plan_at_purchase text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS free_month date,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

ALTER TABLE public.minute_credits
  DROP CONSTRAINT IF EXISTS minute_credits_source_check;
ALTER TABLE public.minute_credits
  ADD CONSTRAINT minute_credits_source_check
  CHECK (source IN ('ai_call_extension'));

ALTER TABLE public.minute_credits
  DROP CONSTRAINT IF EXISTS minute_credits_plan_at_purchase_check;
ALTER TABLE public.minute_credits
  ADD CONSTRAINT minute_credits_plan_at_purchase_check
  CHECK (plan_at_purchase IN ('free', 'pro', 'premium'));

COMMENT ON COLUMN public.minute_credits.expires_at IS
  'NULL means the purchased AI-call minutes never expire; they stay until consumed.';
COMMENT ON COLUMN public.minute_credits.free_month IS
  'Calendar month (first day) of a Free-user extension. One per Free user per month.';

-- One Free-user extension credit per calendar month. This also makes the
-- monthly limit race-safe if two payments confirm at the same time.
DROP INDEX IF EXISTS public.uq_minute_credits_free_month;
CREATE UNIQUE INDEX uq_minute_credits_free_month
  ON public.minute_credits (user_id, free_month)
  WHERE free_month IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 2. Purchase orders (payment lifecycle; never marked paid by the client)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.minute_extension_orders (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  price_inr            integer NOT NULL DEFAULT 25 CHECK (price_inr = 25),
  seconds_total        integer NOT NULL DEFAULT 600 CHECK (seconds_total = 600),
  status               text NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  plan_at_purchase     text NOT NULL CHECK (plan_at_purchase IN ('free', 'pro', 'premium')),
  free_month           date,
  payment_provider     text,
  provider_order_id    text,
  provider_payment_id  text,
  credit_id            uuid REFERENCES public.minute_credits(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  paid_at              timestamptz,
  CHECK ((plan_at_purchase = 'free') = (free_month IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_minute_extension_orders_user
  ON public.minute_extension_orders (user_id, created_at DESC);

-- One active or refunded Free-user order per calendar month.
DROP INDEX IF EXISTS public.uq_minute_extension_orders_free_month;
CREATE UNIQUE INDEX uq_minute_extension_orders_free_month
  ON public.minute_extension_orders (user_id, free_month)
  WHERE free_month IS NOT NULL AND status IN ('pending', 'paid', 'refunded');

-- A provider payment can confirm only one order.
DROP INDEX IF EXISTS public.uq_minute_extension_orders_provider_payment;
CREATE UNIQUE INDEX uq_minute_extension_orders_provider_payment
  ON public.minute_extension_orders (payment_provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

DROP INDEX IF EXISTS public.uq_minute_extension_orders_provider_order;
CREATE UNIQUE INDEX uq_minute_extension_orders_provider_order
  ON public.minute_extension_orders (payment_provider, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

ALTER TABLE public.minute_extension_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS minute_extension_orders_select_own ON public.minute_extension_orders;
CREATE POLICY minute_extension_orders_select_own ON public.minute_extension_orders
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.minute_extension_orders FROM anon, authenticated;
GRANT SELECT ON public.minute_extension_orders TO authenticated;
GRANT ALL ON public.minute_extension_orders TO service_role;

DROP TRIGGER IF EXISTS trg_minute_extension_orders_updated_at ON public.minute_extension_orders;
CREATE TRIGGER trg_minute_extension_orders_updated_at
  BEFORE UPDATE ON public.minute_extension_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Consumption ledger (one row per credit used by one call)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.minute_credit_usage (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id        uuid NOT NULL REFERENCES public.minute_credits(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  call_session_id  uuid NOT NULL REFERENCES public.call_sessions(id) ON DELETE CASCADE,
  seconds_used     integer NOT NULL CHECK (seconds_used > 0),
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (call_session_id, credit_id)
);

CREATE INDEX IF NOT EXISTS idx_minute_credit_usage_user
  ON public.minute_credit_usage (user_id, created_at DESC);

ALTER TABLE public.minute_credit_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS minute_credit_usage_select_own ON public.minute_credit_usage;
CREATE POLICY minute_credit_usage_select_own ON public.minute_credit_usage
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.minute_credit_usage FROM anon, authenticated;
GRANT SELECT ON public.minute_credit_usage TO authenticated;
GRANT ALL ON public.minute_credit_usage TO service_role;

-- ---------------------------------------------------------------------------
-- 4. Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.effective_plan(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE((
    SELECT s.plan
    FROM public.subscriptions s
    WHERE s.user_id = p_user_id
      AND s.status = 'active'
      AND (s.current_period_end IS NULL OR s.current_period_end > now())
  ), 'free');
$$;

-- Remaining purchased AI-call seconds for one user.
CREATE OR REPLACE FUNCTION public.ai_extension_remaining(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(SUM(seconds_left), 0)::integer
  FROM public.minute_credits
  WHERE user_id = p_user_id
    AND voided_at IS NULL
    AND (expires_at IS NULL OR expires_at > now())
    AND seconds_left > 0;
$$;

-- Current call sessions are AI calls. Human voice-call types (not implemented
-- yet) must use a new call_type and never draw from this bucket.
CREATE OR REPLACE FUNCTION public.is_ai_call_type(p_call_type text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT p_call_type IN ('connection_voice', 'ai_extension', 'listen_mode');
$$;

-- ---------------------------------------------------------------------------
-- 5. Create a purchase order (authenticated; pending only, no payment taken)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_minute_extension_order()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_profile record;
  v_plan    text;
  v_month   date := date_trunc('month', now())::date;
  v_order   uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT is_active, is_permanently_blocked INTO v_profile
  FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR NOT v_profile.is_active OR v_profile.is_permanently_blocked THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('chai_ai_extension:' || v_uid::text, 0));

  v_plan := public.effective_plan(v_uid);

  IF v_plan = 'free' THEN
    IF EXISTS (
      SELECT 1 FROM public.minute_credits
      WHERE user_id = v_uid AND free_month = v_month
    ) OR EXISTS (
      SELECT 1 FROM public.minute_extension_orders
      WHERE user_id = v_uid AND free_month = v_month
        AND status IN ('paid', 'refunded')
    ) THEN
      RAISE EXCEPTION 'FREE_MONTHLY_LIMIT_REACHED';
    END IF;

    -- Return the same pending order so a Free user can retry payment.
    SELECT id INTO v_order
    FROM public.minute_extension_orders
    WHERE user_id = v_uid AND free_month = v_month AND status = 'pending'
    ORDER BY created_at DESC
    LIMIT 1;
    IF v_order IS NOT NULL THEN
      RETURN v_order;
    END IF;
  END IF;

  INSERT INTO public.minute_extension_orders (user_id, plan_at_purchase, free_month)
  VALUES (v_uid, v_plan, CASE WHEN v_plan = 'free' THEN v_month ELSE NULL END)
  RETURNING id INTO v_order;

  RETURN v_order;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Confirm a verified payment (service role only; called by payment webhook)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_minute_extension_payment(
  p_order_id uuid,
  p_provider text,
  p_provider_payment_id text,
  p_provider_order_id text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order  public.minute_extension_orders%ROWTYPE;
  v_credit uuid;
BEGIN
  IF p_order_id IS NULL
     OR NULLIF(btrim(COALESCE(p_provider, '')), '') IS NULL
     OR NULLIF(btrim(COALESCE(p_provider_payment_id, '')), '') IS NULL THEN
    RAISE EXCEPTION 'INVALID_PAYMENT_CONFIRMATION';
  END IF;

  SELECT * INTO v_order
  FROM public.minute_extension_orders
  WHERE id = p_order_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;

  -- Idempotent: a repeated webhook for the same payment returns the same credit.
  IF v_order.status = 'paid' THEN
    IF v_order.payment_provider IS DISTINCT FROM p_provider
       OR v_order.provider_payment_id IS DISTINCT FROM p_provider_payment_id THEN
      RAISE EXCEPTION 'ORDER_ALREADY_PAID';
    END IF;
    RETURN v_order.credit_id;
  END IF;

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'ORDER_NOT_PAYABLE';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('chai_ai_extension:' || v_order.user_id::text, 0));

  UPDATE public.minute_extension_orders
  SET status = 'paid',
      payment_provider = p_provider,
      provider_payment_id = p_provider_payment_id,
      provider_order_id = COALESCE(p_provider_order_id, provider_order_id),
      paid_at = now()
  WHERE id = p_order_id;

  INSERT INTO public.minute_credits (
    user_id, seconds_total, seconds_left, price_inr,
    provider, provider_ref,
    plan_at_purchase, free_month, expires_at
  ) VALUES (
    v_order.user_id, v_order.seconds_total, v_order.seconds_total, v_order.price_inr,
    p_provider, p_provider_payment_id,
    v_order.plan_at_purchase, v_order.free_month, NULL
  )
  RETURNING id INTO v_credit;

  UPDATE public.minute_extension_orders
  SET credit_id = v_credit
  WHERE id = p_order_id;

  RETURN v_credit;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Void a credit on refund or chargeback (service role only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.void_minute_extension_credit(
  p_credit_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_credit_id IS NULL THEN
    RAISE EXCEPTION 'CREDIT_NOT_FOUND';
  END IF;

  UPDATE public.minute_credits
  SET voided_at = now(),
      seconds_left = 0
  WHERE id = p_credit_id AND voided_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CREDIT_NOT_FOUND';
  END IF;

  UPDATE public.minute_extension_orders
  SET status = 'refunded'
  WHERE credit_id = p_credit_id AND status = 'paid';
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Consume extension seconds for one ended AI call (oldest credit first)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.consume_ai_call_extension(
  p_call_id uuid,
  p_seconds integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_call      public.call_sessions%ROWTYPE;
  v_caller    uuid;
  v_credit    public.minute_credits%ROWTYPE;
  v_remaining integer := p_seconds;
  v_take      integer;
  v_total     integer := 0;
BEGIN
  IF p_seconds IS NULL OR p_seconds <= 0 THEN
    RETURN 0;
  END IF;

  SELECT * INTO v_call FROM public.call_sessions WHERE id = p_call_id;
  IF NOT FOUND OR v_call.ended_at IS NULL THEN
    RETURN 0;
  END IF;
  IF NOT public.is_ai_call_type(v_call.call_type) THEN
    RETURN 0;
  END IF;

  SELECT cp.user_id INTO v_caller
  FROM public.call_participants cp
  WHERE cp.session_id = p_call_id AND cp.role = 'caller';
  IF v_caller IS NULL THEN
    RETURN 0;
  END IF;

  -- Charge a call session only once.
  IF EXISTS (
    SELECT 1 FROM public.minute_credit_usage WHERE call_session_id = p_call_id
  ) THEN
    RETURN 0;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('chai_ai_extension:' || v_caller::text, 0));

  FOR v_credit IN
    SELECT *
    FROM public.minute_credits
    WHERE user_id = v_caller
      AND voided_at IS NULL
      AND (expires_at IS NULL OR expires_at > now())
      AND seconds_left > 0
    ORDER BY purchased_at ASC, id ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining <= 0;

    v_take := LEAST(v_credit.seconds_left, v_remaining);

    UPDATE public.minute_credits
    SET seconds_left = seconds_left - v_take
    WHERE id = v_credit.id;

    INSERT INTO public.minute_credit_usage
      (credit_id, user_id, call_session_id, seconds_used)
    VALUES
      (v_credit.id, v_caller, p_call_id, v_take);

    v_remaining := v_remaining - v_take;
    v_total := v_total + v_take;
  END LOOP;

  RETURN v_total;
END;
$$;

-- ---------------------------------------------------------------------------
-- 9. Call authorization: extension covers time above the daily plan minutes
--    (daily plan / both-party plan rules are otherwise unchanged)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assert_connection_call_allowed(
  p_connection_id uuid,
  p_caller_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v            public.connections%ROWTYPE;
  v_owner      uuid;
  v_user       uuid;
  v_limit      integer;
  v_active     integer;
  v_perm       text;
  v_voice      public.voice_profiles%ROWTYPE;
  v_profile    record;
  v_used       integer;
  v_daily      integer;
BEGIN
  IF p_caller_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v FROM public.connections WHERE id = p_connection_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONNECTION_NOT_FOUND';
  END IF;
  IF p_caller_id NOT IN (v.requester_id, v.owner_id) THEN
    RAISE EXCEPTION 'NOT_CONNECTION_PARTY';
  END IF;
  IF v.status <> 'active' THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;

  v_owner := CASE WHEN v.requester_id = p_caller_id THEN v.owner_id ELSE v.requester_id END;

  SELECT is_active, is_permanently_blocked INTO v_profile
  FROM public.profiles WHERE id = p_caller_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;
  IF v_profile.is_permanently_blocked THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;
  IF NOT v_profile.is_active THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  SELECT is_active, is_permanently_blocked INTO v_profile
  FROM public.profiles WHERE id = v_owner;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;
  IF v_profile.is_permanently_blocked THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;
  IF NOT v_profile.is_active THEN
    RAISE EXCEPTION 'ACCOUNT_UNAVAILABLE';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.safety_alerts sa
    WHERE sa.user_id IN (p_caller_id, v_owner)
      AND sa.alert_number >= 3
  ) THEN
    RAISE EXCEPTION 'SAFETY_RESTRICTED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = p_caller_id AND b.blocked_id = v_owner)
       OR (b.blocker_id = v_owner AND b.blocked_id = p_caller_id)
  ) THEN
    IF EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE ((b.blocker_id = p_caller_id AND b.blocked_id = v_owner)
          OR (b.blocker_id = v_owner AND b.blocked_id = p_caller_id))
        AND b.block_type = 'system_permanent'
    ) THEN
      RAISE EXCEPTION 'SAFETY_RESTRICTED';
    END IF;
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  SELECT * INTO v_voice FROM public.voice_profiles WHERE user_id = v_owner;
  IF NOT FOUND OR v_voice.is_deleted OR v_voice.clone_status <> 'ready' THEN
    RAISE EXCEPTION 'VOICE_UNAVAILABLE';
  END IF;
  IF NOT v_voice.is_enabled THEN
    RAISE EXCEPTION 'VOICE_DISABLED';
  END IF;

  SELECT status INTO v_perm
  FROM public.voice_permissions
  WHERE connection_id = p_connection_id
    AND grantor_id = v_owner
    AND grantee_id = p_caller_id;
  IF v_perm IS NULL OR v_perm <> 'granted' THEN
    RAISE EXCEPTION 'VOICE_ACCESS_DENIED';
  END IF;

  FOREACH v_user IN ARRAY ARRAY[p_caller_id, v_owner] LOOP
    IF public.plan_call_seconds(v_user) = 0 THEN
      RAISE EXCEPTION 'PLAN_REQUIRED';
    END IF;
    v_limit := public.plan_connection_limit(v_user);
    IF v_limit = 0 THEN
      RAISE EXCEPTION 'PLAN_REQUIRED';
    END IF;

    SELECT count(*) INTO v_active
    FROM public.connections c
    WHERE c.status = 'active'
      AND (c.requester_id = v_user OR c.owner_id = v_user)
      AND EXISTS (
        SELECT 1 FROM public.voice_permissions vp
        WHERE vp.connection_id = c.id
          AND vp.status = 'granted'
          AND (vp.grantor_id = v_user OR vp.grantee_id = v_user)
      );

    IF v_active > v_limit THEN
      RAISE EXCEPTION 'CONNECTION_LIMIT_REACHED';
    END IF;
  END LOOP;

  -- Daily plan minutes first. Purchased AI-call extension minutes cover the
  -- time above the daily allowance.
  v_daily := public.plan_call_seconds(p_caller_id);
  IF v_daily = 0 THEN
    RAISE EXCEPTION 'PLAN_REQUIRED';
  END IF;
  SELECT COALESCE(seconds_used, 0) INTO v_used
  FROM public.usage_daily
  WHERE user_id = p_caller_id AND usage_date = current_date;
  IF COALESCE(v_used, 0) >= v_daily
     AND public.ai_extension_remaining(p_caller_id) = 0 THEN
    RAISE EXCEPTION 'DAILY_LIMIT_REACHED';
  END IF;

  RETURN v_owner;
END;
$$;

CREATE OR REPLACE FUNCTION public.authorize_connection_call(
  p_call_id uuid,
  p_user_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_call    public.call_sessions%ROWTYPE;
  v_caller  uuid;
  v_owner   uuid;
  v_daily   integer;
  v_used    integer;
  v_elapsed integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT * INTO v_call FROM public.call_sessions WHERE id = p_call_id;
  IF NOT FOUND OR v_call.ended_at IS NOT NULL OR v_call.status <> 'active' THEN
    RAISE EXCEPTION 'CALL_NOT_ACTIVE';
  END IF;

  SELECT cp.user_id INTO v_caller
  FROM public.call_participants cp
  WHERE cp.session_id = p_call_id AND cp.role = 'caller';
  IF v_caller IS NULL OR v_caller <> p_user_id THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;

  IF v_call.connection_id IS NULL THEN
    RAISE EXCEPTION 'CONNECTION_NOT_ACTIVE';
  END IF;

  v_owner := public.assert_connection_call_allowed(v_call.connection_id, p_user_id);
  IF v_owner <> v_call.voice_owner_id THEN
    RAISE EXCEPTION 'VOICE_ACCESS_DENIED';
  END IF;

  -- Stop the running call when daily plan plus purchased AI-call minutes
  -- are used up.
  v_daily := public.plan_call_seconds(p_user_id);
  SELECT COALESCE(seconds_used, 0) INTO v_used
  FROM public.usage_daily
  WHERE user_id = p_user_id AND usage_date = current_date;
  v_elapsed := GREATEST(
    0,
    floor(extract(epoch FROM (now() - COALESCE(v_call.connected_at, v_call.initiated_at))))::integer
  );
  IF v_daily > 0
     AND COALESCE(v_used, 0) + v_elapsed >= v_daily + public.ai_extension_remaining(p_user_id) THEN
    RAISE EXCEPTION 'DAILY_LIMIT_REACHED';
  END IF;

  RETURN v_owner;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. End a call: daily usage first, then extension seconds above the plan
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.end_call(p_call_id uuid, p_reason text DEFAULT 'user_hangup')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid        uuid := auth.uid();
  v_role       text;
  v_call       public.call_sessions%ROWTYPE;
  v_reason     text;
  v_status     text;
  v_duration   integer;
  v_caller     uuid;
  v_used_before integer;
  v_daily      integer;
  v_overage    integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT cp.role INTO v_role
  FROM public.call_participants cp
  WHERE cp.session_id = p_call_id AND cp.user_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_CALL_PARTICIPANT';
  END IF;

  SELECT * INTO v_call FROM public.call_sessions WHERE id = p_call_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALL_NOT_FOUND';
  END IF;
  IF v_call.ended_at IS NOT NULL THEN
    RETURN;
  END IF;

  v_reason := left(COALESCE(NULLIF(btrim(p_reason), ''), 'user_hangup'), 100);

  IF v_reason IN ('rejected', 'declined') AND v_role <> 'receiver' THEN
    RAISE EXCEPTION 'NOT_CALL_RECEIVER';
  END IF;

  v_status := CASE
    WHEN v_reason IN ('cancel', 'cancelled', 'canceled') THEN 'cancelled'
    WHEN v_reason IN ('reject', 'rejected', 'decline', 'declined') THEN 'rejected'
    WHEN v_reason IN ('missed', 'no_answer', 'timeout', 'unanswered') THEN 'missed'
    WHEN v_reason IN (
      'failed', 'permission_revoked', 'voice_unavailable', 'voice_disabled',
      'voice_deleted', 'connection_removed', 'user_blocked', 'account_blocked',
      'safety_restricted'
    ) THEN 'failed'
    ELSE 'completed'
  END;

  v_duration := CASE
    WHEN v_status IN ('missed', 'rejected', 'cancelled') THEN 0
    ELSE GREATEST(
      0,
      floor(extract(epoch FROM (now() - COALESCE(v_call.connected_at, v_call.initiated_at))))::integer
    )
  END;

  UPDATE public.call_sessions
  SET status = v_status,
      ended_at = now(),
      duration_seconds = v_duration,
      end_reason = v_reason,
      safety_state = CASE
        WHEN v_status = 'failed'
         AND v_reason IN ('user_blocked', 'account_blocked', 'safety_restricted')
          THEN 'blocked'
        ELSE safety_state
      END
  WHERE id = p_call_id AND ended_at IS NULL;

  IF FOUND AND v_status IN ('completed', 'failed') THEN
    SELECT cp.user_id INTO v_caller
    FROM public.call_participants cp
    WHERE cp.session_id = p_call_id AND cp.role = 'caller';

    IF v_caller IS NOT NULL THEN
      SELECT COALESCE(seconds_used, 0) INTO v_used_before
      FROM public.usage_daily
      WHERE user_id = v_caller AND usage_date = current_date
      FOR UPDATE;

      INSERT INTO public.usage_daily (user_id, usage_date, seconds_used, calls_count, updated_at)
      VALUES (v_caller, current_date, COALESCE(v_duration, 0), 1, now())
      ON CONFLICT (user_id, usage_date) DO UPDATE
      SET seconds_used = public.usage_daily.seconds_used + EXCLUDED.seconds_used,
          calls_count   = public.usage_daily.calls_count + 1,
          updated_at    = now();

      -- Contact Connection voice minutes remain the daily plan minutes.
      -- Only seconds above that daily allowance, and only for AI calls, are
      -- taken from the purchased Rs 25 AI-call extension.
      v_daily := public.plan_call_seconds(v_caller);
      v_overage := GREATEST(0, COALESCE(v_used_before, 0) + COALESCE(v_duration, 0) - v_daily);
      IF v_overage > 0 AND public.is_ai_call_type(v_call.call_type) THEN
        PERFORM public.consume_ai_call_extension(p_call_id, v_overage);
      END IF;
    END IF;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 11. Function privileges
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.effective_plan(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_extension_remaining(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_ai_call_type(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_minute_extension_order() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirm_minute_extension_payment(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.void_minute_extension_credit(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.consume_ai_call_extension(uuid, integer) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.assert_connection_call_allowed(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.authorize_connection_call(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.end_call(uuid, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.effective_plan(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_extension_remaining(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_ai_call_type(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_minute_extension_order() TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_minute_extension_payment(uuid, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.void_minute_extension_credit(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_ai_call_extension(uuid, integer) TO service_role;

GRANT EXECUTE ON FUNCTION public.authorize_connection_call(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.start_connection_call(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_call(uuid, text) TO authenticated;
