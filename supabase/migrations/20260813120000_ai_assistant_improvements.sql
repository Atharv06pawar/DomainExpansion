-- Allow the authenticated assistant route to write only its own audit events.
GRANT INSERT ON public.ai_action_log TO authenticated;
CREATE POLICY "ai log own insert" ON public.ai_action_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- A server-owned confirmation record prevents the model from authorizing a
-- cancellation with a fabricated or stale boolean argument.
CREATE TABLE public.ai_cancel_confirmations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  thread_id uuid NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_number text NOT NULL,
  confirmed_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_cancel_confirmations_thread_idx
  ON public.ai_cancel_confirmations (user_id, thread_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_cancel_confirmations TO authenticated;
GRANT ALL ON public.ai_cancel_confirmations TO service_role;
ALTER TABLE public.ai_cancel_confirmations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own cancellation confirmations"
  ON public.ai_cancel_confirmations
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());