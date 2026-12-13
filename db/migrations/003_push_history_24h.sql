-- Migration 003 : Historique 24h des notifications Push reçues pour partage en statut
CREATE TABLE IF NOT EXISTS public.push_notification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  install_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('verse', 'prayer')),
  title text NOT NULL,
  body text NOT NULL,
  verse_ref text,
  book_name text,
  chapter_number integer,
  verse_number integer,
  verse_text text,
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_history_install_recent
  ON public.push_notification_history(install_id, sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_push_history_sent_at
  ON public.push_notification_history(sent_at);
