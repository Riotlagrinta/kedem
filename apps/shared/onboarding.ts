import type { ThemeId } from './types.js';

export type AgeRangeId = 'under_18' | '18_25' | '26_40' | '41_59' | '60_plus';

export type SpiritualGoalId =
  | 'overcome_trial'
  | 'discover_bible'
  | 'daily_prayer'
  | 'find_peace'
  | 'strengthen_faith'
  | 'daily_verse'
  | 'forgive_love'
  | 'seek_wisdom'
  | 'bless_family'
  | 'offer_work'
  | 'grow_gratitude'
  | 'follow_liturgy';

export type GodRelationId =
  | 'close_daily'
  | 'seeking_more'
  | 'silence_doubt'
  | 'returning'
  | 'in_storm';

export type ChristianTraditionId =
  | 'catholique'
  | 'protestante'
  | 'baptiste'
  | 'evangelique'
  | 'orthodoxe'
  | 'en_chemin';

export type FaithVisionId =
  | 'daily_prayer'
  | 'scripture_listening'
  | 'love_service'
  | 'inner_peace'
  | 'praise_gratitude'
  | 'church_community';

export interface AgeRangeOption {
  id: AgeRangeId;
  labelFr: string;
}

export interface GoalOption {
  id: SpiritualGoalId;
  labelFr: string;
  themes: readonly ThemeId[];
}

export interface MultiChoiceOption<T extends string> {
  id: T;
  labelFr: string;
  subtitleFr: string;
  themes: readonly ThemeId[];
}

export interface TraditionOption {
  id: ChristianTraditionId;
  labelFr: string;
  liturgyPrimary: boolean;
}

export const OPENING_PRAYER_FR =
  'Seigneur, en ouvrant Kédem aujourd’hui, dépose Ta paix dans mon cœur, éclaire mon esprit par Ta Parole vivante et marche à mes côtés tout au long de cette journée. Amen.';

export const AGE_RANGE_OPTIONS: readonly AgeRangeOption[] = [
  { id: 'under_18', labelFr: 'Moins de 18 ans' },
  { id: '18_25', labelFr: '18 – 25 ans' },
  { id: '26_40', labelFr: '26 – 40 ans' },
  { id: '41_59', labelFr: '41 – 59 ans' },
  { id: '60_plus', labelFr: '60 ans et +' },
];

export const SPIRITUAL_GOALS: readonly GoalOption[] = [
  { id: 'overcome_trial', labelFr: 'Surmonter une épreuve difficile', themes: ['force', 'esperance'] },
  { id: 'discover_bible', labelFr: 'Découvrir ou relire la Bible', themes: ['foi', 'sagesse'] },
  { id: 'daily_prayer', labelFr: 'Installer une routine de prière', themes: ['priere'] },
  { id: 'find_peace', labelFr: 'Apaiser mon anxiété et trouver la paix', themes: ['paix'] },
  { id: 'strengthen_faith', labelFr: 'Affermir ma foi dans le doute', themes: ['foi', 'esperance'] },
  { id: 'daily_verse', labelFr: 'Méditer un verset chaque jour', themes: ['priere', 'sagesse'] },
  { id: 'forgive_love', labelFr: 'Pardonner et aimer davantage', themes: ['amour-pardon', 'misericorde'] },
  { id: 'seek_wisdom', labelFr: 'Trouver sagesse et discernement', themes: ['sagesse'] },
  { id: 'bless_family', labelFr: 'Bénir ma famille et mon foyer', themes: ['famille'] },
  { id: 'offer_work', labelFr: 'Consacrer mon travail et mes projets', themes: ['travail'] },
  { id: 'grow_gratitude', labelFr: 'Cultiver la gratitude au quotidien', themes: ['gratitude'] },
  { id: 'follow_liturgy', labelFr: 'Suivre les lectures et temps de l’année', themes: ['temps-liturgiques'] },
];

export const GOD_RELATIONS: readonly MultiChoiceOption<GodRelationId>[] = [
  {
    id: 'close_daily',
    labelFr: 'Très proche au quotidien',
    subtitleFr: 'Je prie régulièrement et je veux aller plus loin',
    themes: ['priere', 'gratitude'],
  },
  {
    id: 'seeking_more',
    labelFr: 'En quête de le connaître davantage',
    subtitleFr: 'Je souhaite mieux comprendre sa Parole',
    themes: ['foi', 'sagesse'],
  },
  {
    id: 'silence_doubt',
    labelFr: 'En période de silence ou de doute',
    subtitleFr: 'J’ai besoin de lumière et de réassurance',
    themes: ['esperance', 'foi'],
  },
  {
    id: 'returning',
    labelFr: 'De retour après une pause',
    subtitleFr: 'Je reprends doucement un chemin spirituel',
    themes: ['misericorde', 'paix'],
  },
  {
    id: 'in_storm',
    labelFr: 'Je traverse une tempête',
    subtitleFr: 'J’ai besoin de force et de consolation',
    themes: ['force', 'paix', 'misericorde'],
  },
];

export const CHRISTIAN_TRADITIONS: readonly TraditionOption[] = [
  { id: 'catholique', labelFr: 'Catholique', liturgyPrimary: true },
  { id: 'protestante', labelFr: 'Protestante', liturgyPrimary: false },
  { id: 'baptiste', labelFr: 'Baptiste', liturgyPrimary: false },
  { id: 'evangelique', labelFr: 'Évangélique / Pentecôtiste', liturgyPrimary: false },
  { id: 'orthodoxe', labelFr: 'Orthodoxe', liturgyPrimary: true },
  { id: 'en_chemin', labelFr: 'En chemin / Autre', liturgyPrimary: false },
];

export const FAITH_VISIONS: readonly MultiChoiceOption<FaithVisionId>[] = [
  {
    id: 'daily_prayer',
    labelFr: 'Une prière quotidienne fidèle',
    subtitleFr: 'Parler à Dieu matin, midi et soir',
    themes: ['priere'],
  },
  {
    id: 'scripture_listening',
    labelFr: 'L’écoute régulière des Écritures',
    subtitleFr: 'Laisser la Bible guider mes décisions',
    themes: ['sagesse', 'foi'],
  },
  {
    id: 'love_service',
    labelFr: 'L’amour concret et le service',
    subtitleFr: 'Pardonner, aider et bénir autour de moi',
    themes: ['amour-pardon', 'misericorde', 'travail'],
  },
  {
    id: 'inner_peace',
    labelFr: 'La paix intérieure malgré l’épreuve',
    subtitleFr: 'Garder confiance même dans l’incertitude',
    themes: ['paix', 'force', 'esperance'],
  },
  {
    id: 'praise_gratitude',
    labelFr: 'La louange et l’action de grâce',
    subtitleFr: 'Reconnaître chaque bénédiction du jour',
    themes: ['gratitude'],
  },
  {
    id: 'church_community',
    labelFr: 'La vie fraternelle et la famille',
    subtitleFr: 'Partager la foi en Église et à la maison',
    themes: ['famille', 'temps-liturgiques'],
  },
];

/**
 * Calcule les thèmes recommandés à partir des objectifs (12),
 * de la relation avec Dieu et de la vision de la foi.
 */
export function computeRecommendedThemes(input: {
  goals?: readonly SpiritualGoalId[];
  godRelations?: readonly GodRelationId[];
  faithVisions?: readonly FaithVisionId[];
}): ThemeId[] {
  const counts = new Map<ThemeId, number>();
  const addThemes = (themes: readonly ThemeId[], weight = 1) => {
    for (const theme of themes) {
      counts.set(theme, (counts.get(theme) ?? 0) + weight);
    }
  };

  for (const goalId of input.goals ?? []) {
    const found = SPIRITUAL_GOALS.find((g) => g.id === goalId);
    if (found) addThemes(found.themes, 2);
  }
  for (const relId of input.godRelations ?? []) {
    const found = GOD_RELATIONS.find((r) => r.id === relId);
    if (found) addThemes(found.themes, 2);
  }
  for (const visId of input.faithVisions ?? []) {
    const found = FAITH_VISIONS.find((v) => v.id === visId);
    if (found) addThemes(found.themes, 1);
  }

  if (counts.size === 0) {
    return ['paix', 'foi', 'priere'];
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([themeId]) => themeId);
}

export function isLiturgyPrimaryForTradition(tradition?: ChristianTraditionId): boolean {
  if (!tradition) return true;
  return CHRISTIAN_TRADITIONS.find((t) => t.id === tradition)?.liturgyPrimary ?? true;
}

export function getTraditionLabelFr(tradition?: ChristianTraditionId): string | undefined {
  if (!tradition) return undefined;
  return CHRISTIAN_TRADITIONS.find((t) => t.id === tradition)?.labelFr;
}
