-- ============================================================================
-- Kédem — Schéma PostgreSQL Neon
-- Tables : users, user_sync_items, daily_comments, comment_reports, push_subscriptions
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  display_name text NOT NULL DEFAULT 'Pèlerin' CHECK (char_length(trim(display_name)) BETWEEN 1 AND 60),
  preferred_lang text NOT NULL DEFAULT 'fr' CHECK (preferred_lang IN ('fr', 'en', 'ee')),
  liturgy_view_mode text NOT NULL DEFAULT 'gospel_only' CHECK (liturgy_view_mode IN ('gospel_only', 'full_missal')),
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_sync_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('bookmark', 'highlight', 'note')),
  translation_code text NOT NULL DEFAULT 'fr_crampon',
  verse_ref text NOT NULL CHECK (char_length(trim(verse_ref)) BETWEEN 3 AND 40),
  color text CHECK (color IS NULL OR color IN ('gold', 'lapis', 'olive', 'terracotta')),
  note_text text CHECK (note_text IS NULL OR char_length(note_text) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, verse_ref)
);

CREATE INDEX IF NOT EXISTS idx_user_sync_items_user ON public.user_sync_items(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.daily_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  liturgy_date date NOT NULL,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 2 AND 1000),
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_comments_date_visible
  ON public.daily_comments(liturgy_date, created_at DESC)
  WHERE status = 'visible';

CREATE TABLE IF NOT EXISTS public.comment_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL REFERENCES public.daily_comments(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (comment_id, reporter_id)
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  install_id text NOT NULL CHECK (char_length(trim(install_id)) BETWEEN 8 AND 128),
  platform text NOT NULL CHECK (platform IN ('web_ios', 'web_other', 'android')),
  endpoint text NOT NULL UNIQUE,
  subscription_json jsonb NOT NULL,
  verse_frequency integer NOT NULL DEFAULT 3 CHECK (verse_frequency BETWEEN 0 AND 12),
  window_start time NOT NULL DEFAULT '06:00',
  window_end time NOT NULL DEFAULT '21:00',
  selected_themes text[] NOT NULL DEFAULT ARRAY['paix', 'foi', 'priere'],
  prayer_schedules_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  timezone text NOT NULL DEFAULT 'Africa/Lome',
  is_active boolean NOT NULL DEFAULT true,
  last_dispatched_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active
  ON public.push_subscriptions(is_active, timezone)
  WHERE is_active = true;
