/**
 * Kédem — Exports publics navigateur-compatibles (PWA & Android/TS)
 * Note: le pipeline Node (node:fs / node:sqlite) est exposé séparément via '@kedem/shared/pipeline'.
 */

export type {
  AmbianceMode,
  BookCode,
  BookMetadata,
  FontPair,
  FontTokens,
  LectionaryReading,
  LiturgicalColor,
  LiturgicalCycle,
  LiturgicalDay,
  LiturgicalSeason,
  PsalmMapping,
  ReadingType,
  SearchResult,
  SpiritualTheme,
  ThemeId,
  ThemedVerseEntry,
  TranslationCode,
  TranslationMeta,
  Verse,
  VerseRef,
  WeekdayCycle,
} from './types.js';

export {
  BOOK_BY_CODE,
  CATHOLIC_CANON,
  PSALM_MAPPINGS,
  hebrewToVulgatePsalm,
  normalizeBookCode,
  vulgateToHebrewPsalm,
} from './canon.js';

export {
  formatIsoDate,
  getBaptismOfTheLord,
  getEasterDate,
  getFirstSundayOfAdvent,
  getLiturgicalDay,
  getSundayCycle,
  getWeekdayCycle,
} from './liturgy.js';

export { FONT_PAIR_TOKENS, SPIRITUAL_THEMES } from './themes.js';
