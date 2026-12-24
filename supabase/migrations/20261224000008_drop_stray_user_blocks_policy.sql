-- Phase 39, migration 08: drop stray old policy on user_blocks.
-- The old policy let a blocker read only their own rows. The Phase 39 policy
-- set replaces it. RLS stays on and clients still cannot write to user_blocks.

DROP POLICY IF EXISTS blocker_view_own_blocks ON public.user_blocks;
