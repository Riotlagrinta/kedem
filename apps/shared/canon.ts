/**
 * Kédem — Canon biblique catholique (73 livres) et table de correspondance des Psaumes
 */

import type { BookCode, BookMetadata, PsalmMapping } from './types.js';

export const CATHOLIC_CANON: readonly BookMetadata[] = [
  // Pentateuque (5)
  { code: 'GEN', order: 1, slug: 'genese', nameFr: 'Genèse', nameEn: 'Genesis', abbreviationFr: 'Gn', abbreviationEn: 'Gen', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'EXO', order: 2, slug: 'exode', nameFr: 'Exode', nameEn: 'Exodus', abbreviationFr: 'Ex', abbreviationEn: 'Exod', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'LEV', order: 3, slug: 'levitique', nameFr: 'Lévitique', nameEn: 'Leviticus', abbreviationFr: 'Lv', abbreviationEn: 'Lev', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'NUM', order: 4, slug: 'nombres', nameFr: 'Nombres', nameEn: 'Numbers', abbreviationFr: 'Nb', abbreviationEn: 'Num', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'DEU', order: 5, slug: 'deuteronome', nameFr: 'Deutéronome', nameEn: 'Deuteronomy', abbreviationFr: 'Dt', abbreviationEn: 'Deut', testament: 'Ancien', isDeuterocanonical: false },

  // Livres historiques (16)
  { code: 'JOS', order: 6, slug: 'josue', nameFr: 'Josué', nameEn: 'Joshua', abbreviationFr: 'Jos', abbreviationEn: 'Josh', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'JDG', order: 7, slug: 'juges', nameFr: 'Juges', nameEn: 'Judges', abbreviationFr: 'Jg', abbreviationEn: 'Judg', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'RUT', order: 8, slug: 'ruth', nameFr: 'Ruth', nameEn: 'Ruth', abbreviationFr: 'Rt', abbreviationEn: 'Ruth', testament: 'Ancien', isDeuterocanonical: false },
  { code: '1SA', order: 9, slug: '1-samuel', nameFr: '1 Samuel', nameEn: '1 Samuel', abbreviationFr: '1 S', abbreviationEn: '1 Sam', testament: 'Ancien', isDeuterocanonical: false },
  { code: '2SA', order: 10, slug: '2-samuel', nameFr: '2 Samuel', nameEn: '2 Samuel', abbreviationFr: '2 S', abbreviationEn: '2 Sam', testament: 'Ancien', isDeuterocanonical: false },
  { code: '1KI', order: 11, slug: '1-rois', nameFr: '1 Rois', nameEn: '1 Kings', abbreviationFr: '1 R', abbreviationEn: '1 Kgs', testament: 'Ancien', isDeuterocanonical: false },
  { code: '2KI', order: 12, slug: '2-rois', nameFr: '2 Rois', nameEn: '2 Kings', abbreviationFr: '2 R', abbreviationEn: '2 Kgs', testament: 'Ancien', isDeuterocanonical: false },
  { code: '1CH', order: 13, slug: '1-chroniques', nameFr: '1 Chroniques', nameEn: '1 Chronicles', abbreviationFr: '1 Ch', abbreviationEn: '1 Chr', testament: 'Ancien', isDeuterocanonical: false },
  { code: '2CH', order: 14, slug: '2-chroniques', nameFr: '2 Chroniques', nameEn: '2 Chronicles', abbreviationFr: '2 Ch', abbreviationEn: '2 Chr', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'EZR', order: 15, slug: 'esdras', nameFr: 'Esdras', nameEn: 'Ezra', abbreviationFr: 'Esd', abbreviationEn: 'Ezra', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'NEH', order: 16, slug: 'nehemie', nameFr: 'Néhémie', nameEn: 'Nehemiah', abbreviationFr: 'Ne', abbreviationEn: 'Neh', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'TOB', order: 17, slug: 'tobie', nameFr: 'Tobie', nameEn: 'Tobit', abbreviationFr: 'Tb', abbreviationEn: 'Tob', testament: 'Ancien', isDeuterocanonical: true },
  { code: 'JDT', order: 18, slug: 'judith', nameFr: 'Judith', nameEn: 'Judith', abbreviationFr: 'Jdt', abbreviationEn: 'Jdt', testament: 'Ancien', isDeuterocanonical: true },
  { code: 'EST', order: 19, slug: 'esther', nameFr: 'Esther', nameEn: 'Esther', abbreviationFr: 'Est', abbreviationEn: 'Esth', testament: 'Ancien', isDeuterocanonical: false },
  { code: '1MA', order: 20, slug: '1-maccabees', nameFr: '1 Maccabées', nameEn: '1 Maccabees', abbreviationFr: '1 M', abbreviationEn: '1 Macc', testament: 'Ancien', isDeuterocanonical: true },
  { code: '2MA', order: 21, slug: '2-maccabees', nameFr: '2 Maccabées', nameEn: '2 Maccabees', abbreviationFr: '2 M', abbreviationEn: '2 Macc', testament: 'Ancien', isDeuterocanonical: true },

  // Livres poétiques et sapientiaux (7)
  { code: 'JOB', order: 22, slug: 'job', nameFr: 'Job', nameEn: 'Job', abbreviationFr: 'Jb', abbreviationEn: 'Job', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'PSA', order: 23, slug: 'psaumes', nameFr: 'Psaumes', nameEn: 'Psalms', abbreviationFr: 'Ps', abbreviationEn: 'Ps', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'PRO', order: 24, slug: 'proverbes', nameFr: 'Proverbes', nameEn: 'Proverbs', abbreviationFr: 'Pr', abbreviationEn: 'Prov', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'ECC', order: 25, slug: 'ecclesiaste', nameFr: 'Ecclésiaste (Qohélet)', nameEn: 'Ecclesiastes', abbreviationFr: 'Qo', abbreviationEn: 'Eccl', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'SNG', order: 26, slug: 'cantique', nameFr: 'Cantique des Cantiques', nameEn: 'Song of Songs', abbreviationFr: 'Ct', abbreviationEn: 'Song', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'WIS', order: 27, slug: 'sagesse', nameFr: 'Sagesse', nameEn: 'Wisdom', abbreviationFr: 'Sg', abbreviationEn: 'Wis', testament: 'Ancien', isDeuterocanonical: true },
  { code: 'SIR', order: 28, slug: 'siracide', nameFr: 'Siracide (Ecclésiastique)', nameEn: 'Sirach', abbreviationFr: 'Si', abbreviationEn: 'Sir', testament: 'Ancien', isDeuterocanonical: true },

  // Livres prophétiques (18)
  { code: 'ISA', order: 29, slug: 'isaie', nameFr: 'Isaïe', nameEn: 'Isaiah', abbreviationFr: 'Is', abbreviationEn: 'Isa', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'JER', order: 30, slug: 'jeremie', nameFr: 'Jérémie', nameEn: 'Jeremiah', abbreviationFr: 'Jr', abbreviationEn: 'Jer', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'LAM', order: 31, slug: 'lamentations', nameFr: 'Lamentations', nameEn: 'Lamentations', abbreviationFr: 'Lm', abbreviationEn: 'Lam', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'BAR', order: 32, slug: 'baruch', nameFr: 'Baruch', nameEn: 'Baruch', abbreviationFr: 'Ba', abbreviationEn: 'Bar', testament: 'Ancien', isDeuterocanonical: true },
  { code: 'EZK', order: 33, slug: 'ezechiel', nameFr: 'Ézéchiel', nameEn: 'Ezekiel', abbreviationFr: 'Ez', abbreviationEn: 'Ezek', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'DAN', order: 34, slug: 'daniel', nameFr: 'Daniel', nameEn: 'Daniel', abbreviationFr: 'Dn', abbreviationEn: 'Dan', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'HOS', order: 35, slug: 'osee', nameFr: 'Osée', nameEn: 'Hosea', abbreviationFr: 'Os', abbreviationEn: 'Hos', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'JOL', order: 36, slug: 'joel', nameFr: 'Joël', nameEn: 'Joel', abbreviationFr: 'Jl', abbreviationEn: 'Joel', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'AMO', order: 37, slug: 'amos', nameFr: 'Amos', nameEn: 'Amos', abbreviationFr: 'Am', abbreviationEn: 'Amos', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'OBA', order: 38, slug: 'abdias', nameFr: 'Abdias', nameEn: 'Obadiah', abbreviationFr: 'Ab', abbreviationEn: 'Obad', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'JON', order: 39, slug: 'jonas', nameFr: 'Jonas', nameEn: 'Jonah', abbreviationFr: 'Jon', abbreviationEn: 'Jonah', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'MIC', order: 40, slug: 'michee', nameFr: 'Michée', nameEn: 'Micah', abbreviationFr: 'Mi', abbreviationEn: 'Mic', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'NAM', order: 41, slug: 'nahum', nameFr: 'Nahum', nameEn: 'Nahum', abbreviationFr: 'Na', abbreviationEn: 'Nah', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'HAB', order: 42, slug: 'habacuc', nameFr: 'Habacuc', nameEn: 'Habakkuk', abbreviationFr: 'Ha', abbreviationEn: 'Hab', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'ZEP', order: 43, slug: 'sophonie', nameFr: 'Sophonie', nameEn: 'Zephaniah', abbreviationFr: 'So', abbreviationEn: 'Zeph', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'HAG', order: 44, slug: 'aggee', nameFr: 'Aggée', nameEn: 'Haggai', abbreviationFr: 'Ag', abbreviationEn: 'Hag', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'ZEC', order: 45, slug: 'zacharie', nameFr: 'Zacharie', nameEn: 'Zechariah', abbreviationFr: 'Za', abbreviationEn: 'Zech', testament: 'Ancien', isDeuterocanonical: false },
  { code: 'MAL', order: 46, slug: 'malachie', nameFr: 'Malachie', nameEn: 'Malachi', abbreviationFr: 'Ml', abbreviationEn: 'Mal', testament: 'Ancien', isDeuterocanonical: false },

  // Nouveau Testament (27)
  { code: 'MAT', order: 47, slug: 'matthieu', nameFr: 'Matthieu', nameEn: 'Matthew', abbreviationFr: 'Mt', abbreviationEn: 'Matt', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'MRK', order: 48, slug: 'marc', nameFr: 'Marc', nameEn: 'Mark', abbreviationFr: 'Mc', abbreviationEn: 'Mark', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'LUK', order: 49, slug: 'luc', nameFr: 'Luc', nameEn: 'Luke', abbreviationFr: 'Lc', abbreviationEn: 'Luke', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'JHN', order: 50, slug: 'jean', nameFr: 'Jean', nameEn: 'John', abbreviationFr: 'Jn', abbreviationEn: 'John', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'ACT', order: 51, slug: 'actes', nameFr: 'Actes des Apôtres', nameEn: 'Acts', abbreviationFr: 'Ac', abbreviationEn: 'Acts', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'ROM', order: 52, slug: 'romains', nameFr: 'Romains', nameEn: 'Romans', abbreviationFr: 'Rm', abbreviationEn: 'Rom', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '1CO', order: 53, slug: '1-corinthiens', nameFr: '1 Corinthiens', nameEn: '1 Corinthians', abbreviationFr: '1 Co', abbreviationEn: '1 Cor', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '2CO', order: 54, slug: '2-corinthiens', nameFr: '2 Corinthiens', nameEn: '2 Corinthians', abbreviationFr: '2 Co', abbreviationEn: '2 Cor', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'GAL', order: 55, slug: 'galates', nameFr: 'Galates', nameEn: 'Galatians', abbreviationFr: 'Ga', abbreviationEn: 'Gal', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'EPH', order: 56, slug: 'ephesiens', nameFr: 'Éphésiens', nameEn: 'Ephesians', abbreviationFr: 'Ep', abbreviationEn: 'Eph', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'PHP', order: 57, slug: 'philippiens', nameFr: 'Philippiens', nameEn: 'Philippians', abbreviationFr: 'Ph', abbreviationEn: 'Phil', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'COL', order: 58, slug: 'colossiens', nameFr: 'Colossiens', nameEn: 'Colossians', abbreviationFr: 'Col', abbreviationEn: 'Col', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '1TH', order: 59, slug: '1-thessaloniciens', nameFr: '1 Thessaloniciens', nameEn: '1 Thessalonians', abbreviationFr: '1 Th', abbreviationEn: '1 Thess', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '2TH', order: 60, slug: '2-thessaloniciens', nameFr: '2 Thessaloniciens', nameEn: '2 Thessalonians', abbreviationFr: '2 Th', abbreviationEn: '2 Thess', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '1TI', order: 61, slug: '1-timothee', nameFr: '1 Timothée', nameEn: '1 Timothy', abbreviationFr: '1 Tm', abbreviationEn: '1 Tim', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '2TI', order: 62, slug: '2-timothee', nameFr: '2 Timothée', nameEn: '2 Timothy', abbreviationFr: '2 Tm', abbreviationEn: '2 Tim', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'TIT', order: 63, slug: 'tite', nameFr: 'Tite', nameEn: 'Titus', abbreviationFr: 'Tt', abbreviationEn: 'Titus', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'PHM', order: 64, slug: 'philemon', nameFr: 'Philémon', nameEn: 'Philemon', abbreviationFr: 'Phm', abbreviationEn: 'Phlm', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'HEB', order: 65, slug: 'hebreux', nameFr: 'Hébreux', nameEn: 'Hebrews', abbreviationFr: 'He', abbreviationEn: 'Heb', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'JAS', order: 66, slug: 'jacques', nameFr: 'Jacques', nameEn: 'James', abbreviationFr: 'Jc', abbreviationEn: 'Jas', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '1PE', order: 67, slug: '1-pierre', nameFr: '1 Pierre', nameEn: '1 Peter', abbreviationFr: '1 P', abbreviationEn: '1 Pet', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '2PE', order: 68, slug: '2-pierre', nameFr: '2 Pierre', nameEn: '2 Peter', abbreviationFr: '2 P', abbreviationEn: '2 Pet', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '1JN', order: 69, slug: '1-jean', nameFr: '1 Jean', nameEn: '1 John', abbreviationFr: '1 Jn', abbreviationEn: '1 John', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '2JN', order: 70, slug: '2-jean', nameFr: '2 Jean', nameEn: '2 John', abbreviationFr: '2 Jn', abbreviationEn: '2 John', testament: 'Nouveau', isDeuterocanonical: false },
  { code: '3JN', order: 71, slug: '3-jean', nameFr: '3 Jean', nameEn: '3 John', abbreviationFr: '3 Jn', abbreviationEn: '3 John', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'JUD', order: 72, slug: 'jude', nameFr: 'Jude', nameEn: 'Jude', abbreviationFr: 'Jude', abbreviationEn: 'Jude', testament: 'Nouveau', isDeuterocanonical: false },
  { code: 'REV', order: 73, slug: 'apocalypse', nameFr: 'Apocalypse', nameEn: 'Revelation', abbreviationFr: 'Ap', abbreviationEn: 'Rev', testament: 'Nouveau', isDeuterocanonical: false },
];

export const BOOK_BY_CODE: ReadonlyMap<BookCode, BookMetadata> = new Map(
  CATHOLIC_CANON.map((book) => [book.code, book]),
);

const CODE_ALIASES: Record<string, BookCode> = {
  ESR: 'EZR',
  ESG: 'EST',
  DAG: 'DAN',
  PHIL: 'PHP',
  JUDE: 'JUD',
  APC: 'REV',
  APO: 'REV',
  '1MAC': '1MA',
  '2MAC': '2MA',
  '1MACC': '1MA',
  '2MACC': '2MA',
  TOBIE: 'TOB',
  SAG: 'WIS',
  ECCL: 'SIR',
  CANT: 'SNG',
};

/** Normalise un code livre USFM ou courant vers le BookCode canonique à 73 livres */
export function normalizeBookCode(raw: string): BookCode | null {
  const upper = raw.trim().toUpperCase();
  if (BOOK_BY_CODE.has(upper as BookCode)) {
    return upper as BookCode;
  }
  return CODE_ALIASES[upper] ?? null;
}

/**
 * Table complète de correspondance des 150 Psaumes (numérotation Vulgate/LXX ↔ Hébreu).
 * Indispensable pour le missel catholique (ex: Ps 22 Vulgate = Ps 23 Hébreu).
 */
export const PSALM_MAPPINGS: readonly PsalmMapping[] = (() => {
  const rows: PsalmMapping[] = [];
  for (let hebrew = 1; hebrew <= 150; hebrew++) {
    let vulgate = hebrew;
    let notes: string | undefined;

    if (hebrew === 9) {
      vulgate = 9;
      notes = 'Ps 9 et 10 (Hébreu) réunis dans Ps 9 (Vulgate)';
    } else if (hebrew === 10) {
      vulgate = 9;
      notes = 'Seconde partie du Ps 9 (Vulgate)';
    } else if (hebrew >= 11 && hebrew <= 113) {
      vulgate = hebrew - 1;
    } else if (hebrew === 114 || hebrew === 115) {
      vulgate = 113;
      notes = 'Ps 114 et 115 (Hébreu) réunis dans Ps 113 (Vulgate)';
    } else if (hebrew === 116) {
      vulgate = 114;
      notes = 'Ps 116 (Hébreu) divisé en Ps 114 et 115 (Vulgate)';
    } else if (hebrew >= 117 && hebrew <= 146) {
      vulgate = hebrew - 1;
    } else if (hebrew === 147) {
      vulgate = 146;
      notes = 'Ps 147 (Hébreu) divisé en Ps 146 et 147 (Vulgate)';
    }

    rows.push({ vulgateNum: vulgate, hebrewNum: hebrew, notes });
  }
  return rows;
})();

export function hebrewToVulgatePsalm(hebrewNum: number): number {
  const match = PSALM_MAPPINGS.find((p) => p.hebrewNum === hebrewNum);
  return match ? match.vulgateNum : hebrewNum;
}

export function vulgateToHebrewPsalm(vulgateNum: number): number[] {
  return PSALM_MAPPINGS.filter((p) => p.vulgateNum === vulgateNum).map((p) => p.hebrewNum);
}
