/**
 * Kédem — Types communs partagés (PWA, Android & Pipeline)
 * Canon catholique complet à 73 livres
 */

export type BookCode =
  // Pentateuque (5)
  | 'GEN' | 'EXO' | 'LEV' | 'NUM' | 'DEU'
  // Livres historiques (16, incluant Tobie, Judith, 1 & 2 Maccabées)
  | 'JOS' | 'JDG' | 'RUT' | '1SA' | '2SA' | '1KI' | '2KI' | '1CH' | '2CH'
  | 'EZR' | 'NEH' | 'TOB' | 'JDT' | 'EST' | '1MA' | '2MA'
  // Livres poétiques et sapientiaux (7, incluant Sagesse & Siracide)
  | 'JOB' | 'PSA' | 'PRO' | 'ECC' | 'SNG' | 'WIS' | 'SIR'
  // Livres prophétiques (18, incluant Baruch)
  | 'ISA' | 'JER' | 'LAM' | 'BAR' | 'EZK' | 'DAN'
  | 'HOS' | 'JOL' | 'AMO' | 'OBA' | 'JON' | 'MIC' | 'NAM' | 'HAB' | 'ZEP' | 'HAG' | 'ZEC' | 'MAL'
  // Nouveau Testament (27)
  | 'MAT' | 'MRK' | 'LUK' | 'JHN' | 'ACT'
  | 'ROM' | '1CO' | '2CO' | 'GAL' | 'EPH' | 'PHP' | 'COL'
  | '1TH' | '2TH' | '1TI' | '2TI' | 'TIT' | 'PHM' | 'HEB'
  | 'JAS' | '1PE' | '2PE' | '1JN' | '2JN' | '3JN' | 'JUD' | 'REV';

export type TranslationCode = 'fr_crampon' | 'en_douay' | 'en_web_ce' | 'ee_biblia';

export interface TranslationMeta {
  code: TranslationCode;
  name: string;
  language: 'fr' | 'en' | 'ee';
  bookCount: number;
  isPublicDomain: boolean;
}

export interface VerseRef {
  book: BookCode;
  chapter: number;
  verse: number;
}

export interface Verse {
  id: string; // "<translation>:<book>:<chapter>:<verse>" ou "<book>:<chapter>:<verse>"
  translationCode?: TranslationCode;
  bookCode: BookCode;
  bookName: string;
  chapterNumber: number;
  verseNumber: number;
  text: string;
}

export interface BookMetadata {
  code: BookCode;
  order: number; // 1..73
  slug: string;
  nameFr: string;
  nameEn: string;
  abbreviationFr: string;
  abbreviationEn: string;
  testament: 'Ancien' | 'Nouveau';
  isDeuterocanonical: boolean;
}

export interface SearchResult {
  verse: Verse;
  score: number;
}

export interface PsalmMapping {
  vulgateNum: number;
  hebrewNum: number;
  notes?: string;
}

export type ThemeId =
  | 'paix'
  | 'foi'
  | 'force'
  | 'gratitude'
  | 'amour-pardon'
  | 'sagesse'
  | 'priere'
  | 'famille'
  | 'esperance'
  | 'travail'
  | 'misericorde'
  | 'temps-liturgiques';

export interface SpiritualTheme {
  id: ThemeId;
  labelFr: string;
  labelEn: string;
  descriptionFr: string;
}

export interface ThemedVerseEntry {
  verseRef: string; // ex: "PSA:23:1" ou "JHN:14:27"
  themeId: ThemeId;
}

export type EmotionalStateId =
  | 'anxieux'
  | 'eprouve'
  | 'reconnaissant'
  | 'doute'
  | 'seul'
  | 'travail';

export interface EmotionalStateOption {
  id: EmotionalStateId;
  labelFr: string;
  labelEn: string;
  subtitleFr: string;
  recommendedThemes: readonly ThemeId[];
  defaultFrequency: number;
}

export type ReadingType = 'first_reading' | 'psalm' | 'second_reading' | 'gospel';

export interface LectionaryReading {
  cycleKey: string; // ex: "SUNDAY_A_ORD_2" ou "FIXED_12_25"
  readingType: ReadingType;
  refDisplayFr: string;
  refDisplayEn: string;
  bookCode: BookCode;
  chapterStart: number;
  verseStart: number;
  chapterEnd: number;
  verseEnd: number;
}

/** Configuration de la paire typographique active */
export type FontPair =
  | 'monastique-lisible'
  | 'missel-moderne'
  | 'classique-sacree';

export interface FontTokens {
  serif: string;
  sans: string;
  specimen: string;
}

export type AmbianceMode = 'auto' | 'soleil' | 'etoiles';

export type LiturgicalCycle = 'A' | 'B' | 'C';
export type WeekdayCycle = 'I' | 'II';
export type LiturgicalSeason = 'Avent' | 'Noël' | 'Carême' | 'Pâques' | 'Ordinaire';
export type LiturgicalColor = 'Vert' | 'Blanc' | 'Violet' | 'Rouge';

export interface LiturgicalDay {
  isoDate: string; // YYYY-MM-DD
  day: number;
  month: number;
  year: number;
  isSunday: boolean;
  sundayCycle: LiturgicalCycle;
  weekdayCycle: WeekdayCycle;
  season: LiturgicalSeason;
  color: LiturgicalColor;
  weekNumber: number;
  celebrationTitleFr: string;
  celebrationTitleEn: string;
  cycleKey: string;
}
