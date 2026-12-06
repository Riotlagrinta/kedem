-- Migration non destructive : autoriser jusqu'à 12 versets/jour (ex: 1 toutes les 2h)
ALTER TABLE public.push_subscriptions
  DROP CONSTRAINT IF EXISTS push_subscriptions_verse_frequency_check;

ALTER TABLE public.push_subscriptions
  ADD CONSTRAINT push_subscriptions_verse_frequency_check
  CHECK (verse_frequency BETWEEN 0 AND 12);
