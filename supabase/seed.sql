-- Kédem — Seed de développement (données publiques de démonstration non sensibles)
-- Aucune donnée utilisateur ou secret ne doit figurer ici.

-- Exemple de vue utilitaire de modération pour le panel admin V1
CREATE OR REPLACE VIEW public.moderation_queue AS
SELECT
  r.id AS report_id,
  r.reason,
  r.created_at AS reported_at,
  c.id AS comment_id,
  c.liturgy_date,
  c.content,
  c.status
FROM public.comment_reports r
JOIN public.daily_comments c ON c.id = r.comment_id
ORDER BY r.created_at DESC;
