/**
 * Kédem — 12 thèmes spirituels et configurations typographiques
 */

import type {
  EmotionalStateId,
  EmotionalStateOption,
  FontPair,
  FontTokens,
  SpiritualTheme,
} from './types.js';

export const EMOTIONAL_STATES: readonly EmotionalStateOption[] = [
  {
    id: 'anxieux',
    labelFr: 'Anxieux ou inquiet',
    labelEn: 'Anxious or worried',
    subtitleFr: 'Retrouver le calme intérieur et la paix du Christ',
    recommendedThemes: ['paix', 'esperance', 'priere'],
    defaultFrequency: 3,
  },
  {
    id: 'eprouve',
    labelFr: 'Fatigué ou éprouvé',
    labelEn: 'Tired or struggling',
    subtitleFr: 'Puiser force, courage et réconfort',
    recommendedThemes: ['force', 'esperance', 'misericorde'],
    defaultFrequency: 3,
  },
  {
    id: 'reconnaissant',
    labelFr: 'Reconnaissant & joyeux',
    labelEn: 'Grateful & joyful',
    subtitleFr: 'Rendre grâce et louer le Seigneur chaque jour',
    recommendedThemes: ['gratitude', 'amour-pardon', 'famille'],
    defaultFrequency: 2,
  },
  {
    id: 'doute',
    labelFr: 'Dans le doute ou un choix',
    labelEn: 'Seeking guidance',
    subtitleFr: 'Chercher la sagesse, la lumière et la foi',
    recommendedThemes: ['foi', 'sagesse', 'temps-liturgiques'],
    defaultFrequency: 3,
  },
  {
    id: 'seul',
    labelFr: 'Seul ou cœur blessé',
    labelEn: 'Lonely or hurt',
    subtitleFr: 'Accueillir la tendresse, le pardon et la présence',
    recommendedThemes: ['misericorde', 'amour-pardon', 'famille'],
    defaultFrequency: 4,
  },
  {
    id: 'travail',
    labelFr: 'Tourné vers mes projets',
    labelEn: 'Focused on work',
    subtitleFr: 'Offrir son effort et agir avec droiture',
    recommendedThemes: ['travail', 'sagesse', 'foi'],
    defaultFrequency: 2,
  },
];

export function getEmotionalStateById(id?: EmotionalStateId | null): EmotionalStateOption | undefined {
  if (!id) return undefined;
  return EMOTIONAL_STATES.find((state) => state.id === id);
}

export const SPIRITUAL_THEMES: readonly SpiritualTheme[] = [
  { id: 'paix', labelFr: 'Paix', labelEn: 'Peace', descriptionFr: 'Apaiser le cœur et demeurer dans la confiance' },
  { id: 'foi', labelFr: 'Foi', labelEn: 'Faith', descriptionFr: 'Affermir sa confiance en la Parole vivante' },
  { id: 'force', labelFr: 'Force', labelEn: 'Strength', descriptionFr: 'Persévérance et courage dans l’épreuve' },
  { id: 'gratitude', labelFr: 'Gratitude', labelEn: 'Gratitude', descriptionFr: 'Action de grâce et louange quotidienne' },
  { id: 'amour-pardon', labelFr: 'Amour & Pardon', labelEn: 'Love & Forgiveness', descriptionFr: 'Charité fraternelle et réconciliation' },
  { id: 'sagesse', labelFr: 'Sagesse', labelEn: 'Wisdom', descriptionFr: 'Discernement et lumière dans les choix' },
  { id: 'priere', labelFr: 'Prière', labelEn: 'Prayer', descriptionFr: 'Veiller, écouter et parler au Père' },
  { id: 'famille', labelFr: 'Famille', labelEn: 'Family', descriptionFr: 'Bénédiction du foyer, des époux et des enfants' },
  { id: 'esperance', labelFr: 'Espérance', labelEn: 'Hope', descriptionFr: 'Garder les yeux fixés sur les promesses de Dieu' },
  { id: 'travail', labelFr: 'Travail', labelEn: 'Work', descriptionFr: 'Offrir son labeur et servir avec droiture' },
  { id: 'misericorde', labelFr: 'Miséricorde', labelEn: 'Mercy', descriptionFr: 'Accueil de la tendresse infinie du Seigneur' },
  { id: 'temps-liturgiques', labelFr: 'Temps liturgiques', labelEn: 'Liturgical Seasons', descriptionFr: 'Avent, Noël, Carême, Pâques et Pentecôte' },
];

export const FONT_PAIR_TOKENS: Record<FontPair, FontTokens> = {
  'monastique-lisible': {
    serif: 'Literata',
    sans: 'DM Sans',
    specimen: 'Au commencement était le Verbe.',
  },
  'missel-moderne': {
    serif: 'Newsreader',
    sans: 'Plus Jakarta Sans',
    specimen: 'Au commencement était le Verbe.',
  },
  'classique-sacree': {
    serif: 'Source Serif 4',
    sans: 'Outfit',
    specimen: 'Au commencement était le Verbe.',
  },
};
