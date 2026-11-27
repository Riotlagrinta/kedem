/**
 * Kédem — 12 thèmes spirituels et configurations typographiques
 */

import type { FontPair, FontTokens, SpiritualTheme } from './types.js';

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
