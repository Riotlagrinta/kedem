-- ============================================================================
-- Kédem — Migration Initiale PostgreSQL + Supabase RLS
-- Tables : profiles, user_sync_items, daily_comments, comment_reports, push_subscriptions
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Pèlerin' CHECK (char_length(trim(display_name)) BETWEEN 1 AND 60),
  preferred_lang text NOT NULL DEFAULT 'fr' CHECK (preferred_lang IN ('fr', 'en', 'ee')),
  liturgy_view_mode text NOT NULL DEFAULT 'gospel_only' CHECK (liturgy_view_mode IN ('gospel_only', 'full_missal')),
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

-- Helper sécurisé pour vérifier le rôle admin sans récursion RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Trigger anti-escalade de privilèges : un utilisateur ne peut jamais modifier sa propre colonne role
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_setting('role', true) NOT IN ('service_role', 'postgres') AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Modification du rôle non autorisée';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();

-- Auto-création du profil lors de l'inscription Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
      'Pèlerin'
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'user');

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 2. USER_SYNC_ITEMS (favoris, surlignages, notes personnelles)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_sync_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

ALTER TABLE public.user_sync_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sync_items FORCE ROW LEVEL SECURITY;

CREATE POLICY "user_sync_items_select_own"
  ON public.user_sync_items FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "user_sync_items_insert_own"
  ON public.user_sync_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_sync_items_update_own"
  ON public.user_sync_items FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_sync_items_delete_own"
  ON public.user_sync_items FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. DAILY_COMMENTS (commentaires sous la liturgie du jour)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  liturgy_date date NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 2 AND 1000),
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_comments_date_visible
  ON public.daily_comments(liturgy_date, created_at DESC)
  WHERE status = 'visible';

CREATE INDEX IF NOT EXISTS idx_daily_comments_user ON public.daily_comments(user_id);

ALTER TABLE public.daily_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_comments FORCE ROW LEVEL SECURITY;

CREATE POLICY "daily_comments_select_visible"
  ON public.daily_comments FOR SELECT
  TO anon, authenticated
  USING (status = 'visible' OR auth.uid() = user_id OR public.is_admin());

CREATE POLICY "daily_comments_insert_today"
  ON public.daily_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'visible'
    AND liturgy_date = CURRENT_DATE
  );

CREATE POLICY "daily_comments_update_admin"
  ON public.daily_comments FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "daily_comments_delete_own_or_admin"
  ON public.daily_comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. COMMENT_REPORTS (signalement obligatoire Google Play UGC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.comment_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL REFERENCES public.daily_comments(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (comment_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS idx_comment_reports_comment ON public.comment_reports(comment_id);

ALTER TABLE public.comment_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_reports FORCE ROW LEVEL SECURITY;

CREATE POLICY "comment_reports_insert_authenticated"
  ON public.comment_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "comment_reports_select_admin"
  ON public.comment_reports FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "comment_reports_delete_admin"
  ON public.comment_reports FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. PUSH_SUBSCRIPTIONS (notifications iOS PWA Web Push & préférences)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  install_id text NOT NULL CHECK (char_length(trim(install_id)) BETWEEN 8 AND 128),
  platform text NOT NULL CHECK (platform IN ('web_ios', 'web_other', 'android')),
  endpoint text NOT NULL UNIQUE,
  subscription_json jsonb NOT NULL,
  verse_frequency integer NOT NULL DEFAULT 3 CHECK (verse_frequency BETWEEN 0 AND 6),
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

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user
  ON public.push_subscriptions(user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions FORCE ROW LEVEL SECURITY;

-- Les abonnements authentifiés sont isolés par auth.uid().
-- Les abonnements Guest PWA sans compte sont gérés exclusivement côté serveur (service_role) via l'API Next.js.
CREATE POLICY "push_subscriptions_select_own"
  ON public.push_subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "push_subscriptions_insert_own"
  ON public.push_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "push_subscriptions_update_own"
  ON public.push_subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "push_subscriptions_delete_own"
  ON public.push_subscriptions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
