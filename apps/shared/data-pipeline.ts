/**
 * Kédem — Pipeline Node.js de génération des données (SQLite FTS5 + JSON IndexedDB)
 * Utilise le module natif `node:sqlite` (Node 22+) sans dépendance C++ externe.
 */

import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import type * as NodeSqlite from 'node:sqlite';
import { BOOK_BY_CODE, CATHOLIC_CANON, PSALM_MAPPINGS, normalizeBookCode } from './canon.js';
import { SPIRITUAL_THEMES } from './themes.js';
import type { BookCode, LectionaryReading, ThemedVerseEntry, TranslationCode } from './types.js';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as typeof NodeSqlite;

export interface RawVerse {
  bookCode: BookCode;
  chapter: number;
  verse: number;
  text: string;
}

export interface PipelineConfig {
  sourceDir: string;
  outputDb: string;
  outputJsonDir: string;
  language: 'fr' | 'en';
  translationCode?: TranslationCode;
  translationName?: string;
  lectionaryPath?: string;
  themesPath?: string;
}

const CONTINUATION_PARAGRAPH_MARKERS = new Set(['\\p', '\\q', '\\q1', '\\q2', '\\q3', '\\m', '\\mi', '\\nb', '\\pc', '\\pi1', '\\li1']);

/** Nettoie les balises USFM inline courantes (notes, renvois, Strong, marqueurs poétiques). */
export function cleanUSFMText(raw: string): string {
  return raw
    .replace(/\\f\s.*?\\f\*/g, ' ')
    .replace(/\\x\s.*?\\x\*/g, ' ')
    .replace(/\\rq\s.*?\\rq\*/g, ' ')
    .replace(/\\va\s.*?\\va\*/g, ' ')
    .replace(/\\\+?w\s+([^|\\]+)\|[^\\]*\\\+?w\*/g, '$1')
    .replace(/\\\+?[a-z]+\d*\*?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse un fichier USFM complet vers un tableau de versets canoniques (73 livres).
 * Gère les codes avec chiffres (1SA, 2CO, 1MA), ESG/DAG, ignore les titres (\s1, \mt, \d, \r)
 * et nettoie les balises inline (\w, \+w, \f, \x).
 */
export function parseUSFM(content: string): RawVerse[] {
  const verses: RawVerse[] = [];
  let currentBook: BookCode | null = null;
  let currentChapter = 0;

  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // \id GEN ou \id 1SA Bible Crampon
    const bookMatch = trimmed.match(/^\\id\s+([0-9A-Za-z]{2,5})(?:\s+.*)?$/);
    if (bookMatch) {
      currentBook = normalizeBookCode(bookMatch[1]);
      currentChapter = 0;
      continue;
    }

    // \c 1
    const chapMatch = trimmed.match(/^\\c\s+(\d+)(?:\s+.*)?$/);
    if (chapMatch) {
      currentChapter = parseInt(chapMatch[1], 10);
      continue;
    }

    // \v 1 texte... ou \v 1-2 texte...
    const verseMatch = trimmed.match(/^\\v\s+(\d+)(?:-\d+)?\s*(.*)$/);
    if (verseMatch && currentBook && currentChapter > 0) {
      const verseNum = parseInt(verseMatch[1], 10);
      const cleaned = cleanUSFMText(verseMatch[2]);
      if (cleaned.length > 0) {
        verses.push({
          bookCode: currentBook,
          chapter: currentChapter,
          verse: verseNum,
          text: cleaned,
        });
      }
      continue;
    }

    // Ligne de continuation : uniquement texte nu ou marqueur de paragraphe/poésie (\p, \q1, \q2, \m...)
    if (currentBook && currentChapter > 0 && verses.length > 0) {
      const markerMatch = trimmed.match(/^(\\[a-zA-Z0-9+]+)/);
      if (markerMatch && !CONTINUATION_PARAGRAPH_MARKERS.has(markerMatch[1])) {
        continue;
      }
      const last = verses[verses.length - 1];
      if (last.bookCode === currentBook && last.chapter === currentChapter) {
        const cleanedCont = cleanUSFMText(trimmed);
        if (cleanedCont.length > 0) {
          last.text = `${last.text} ${cleanedCont}`.trim();
        }
      }
    }
  }

  return verses;
}

/** Schéma SQLite complet avec FTS5, canon 73 livres, Psaumes Vulgate/Hébreu, thèmes et lectionnaire. */
export function generateSQLSchema(): string {
  return `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS translations (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  language TEXT NOT NULL,
  book_count INTEGER NOT NULL DEFAULT 73,
  is_public_domain INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS books (
  code TEXT PRIMARY KEY,
  book_order INTEGER NOT NULL,
  slug TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  abbreviation_fr TEXT NOT NULL,
  abbreviation_en TEXT NOT NULL,
  testament TEXT NOT NULL CHECK(testament IN ('Ancien', 'Nouveau')),
  is_deuterocanonical INTEGER NOT NULL DEFAULT 0,
  total_verses INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS verses (
  id TEXT PRIMARY KEY,
  translation_code TEXT NOT NULL,
  book_code TEXT NOT NULL,
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  text TEXT NOT NULL,
  FOREIGN KEY (translation_code) REFERENCES translations(code),
  FOREIGN KEY (book_code) REFERENCES books(code)
);

CREATE INDEX IF NOT EXISTS idx_verses_lookup ON verses(translation_code, book_code, chapter, verse);

CREATE VIRTUAL TABLE IF NOT EXISTS verses_fts USING fts5(
  text,
  content='verses',
  content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS verses_ai AFTER INSERT ON verses BEGIN
  INSERT INTO verses_fts(rowid, text) VALUES (new.rowid, new.text);
END;

CREATE TRIGGER IF NOT EXISTS verses_ad AFTER DELETE ON verses BEGIN
  INSERT INTO verses_fts(verses_fts, rowid, text) VALUES ('delete', old.rowid, old.text);
END;

CREATE TRIGGER IF NOT EXISTS verses_au AFTER UPDATE ON verses BEGIN
  INSERT INTO verses_fts(verses_fts, rowid, text) VALUES ('delete', old.rowid, old.text);
  INSERT INTO verses_fts(rowid, text) VALUES (new.rowid, new.text);
END;

CREATE TABLE IF NOT EXISTS psalm_mapping (
  hebrew_num INTEGER PRIMARY KEY,
  vulgate_num INTEGER NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS themes (
  id TEXT PRIMARY KEY,
  label_fr TEXT NOT NULL,
  label_en TEXT NOT NULL,
  description_fr TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS verse_themes (
  verse_ref TEXT NOT NULL,
  theme_id TEXT NOT NULL,
  PRIMARY KEY (verse_ref, theme_id),
  FOREIGN KEY (theme_id) REFERENCES themes(id)
);

CREATE TABLE IF NOT EXISTS lectionary_readings (
  cycle_key TEXT NOT NULL,
  reading_type TEXT NOT NULL CHECK(reading_type IN ('first_reading', 'psalm', 'second_reading', 'gospel')),
  ref_display_fr TEXT NOT NULL,
  ref_display_en TEXT NOT NULL,
  book_code TEXT NOT NULL,
  chapter_start INTEGER NOT NULL,
  verse_start INTEGER NOT NULL,
  chapter_end INTEGER NOT NULL,
  verse_end INTEGER NOT NULL,
  PRIMARY KEY (cycle_key, reading_type)
);
`.trim();
}

/** Exporte les versets par livre + métadonnées pour IndexedDB côté PWA. */
export function exportVersesToJSON(
  verses: RawVerse[],
  outputDir: string,
  language: 'fr' | 'en',
  translationCode: TranslationCode,
): void {
  fs.mkdirSync(outputDir, { recursive: true });

  const byBook = new Map<BookCode, RawVerse[]>();
  for (const v of verses) {
    const list = byBook.get(v.bookCode) ?? [];
    list.push(v);
    byBook.set(v.bookCode, list);
  }

  for (const [code, bookVerses] of byBook.entries()) {
    const meta = BOOK_BY_CODE.get(code);
    const bookName = meta ? (language === 'fr' ? meta.nameFr : meta.nameEn) : code;
    const payload = bookVerses.map((v) => ({
      id: `${translationCode}:${v.bookCode}:${v.chapter}:${v.verse}`,
      translationCode,
      bookCode: v.bookCode,
      bookName,
      chapterNumber: v.chapter,
      verseNumber: v.verse,
      text: v.text,
    }));
    fs.writeFileSync(path.join(outputDir, `${code}.json`), JSON.stringify(payload), 'utf-8');
  }

  const manifest = {
    translationCode,
    language,
    booksAvailable: Array.from(byBook.keys()),
    totalBooksInCanon: CATHOLIC_CANON.length,
    totalVerses: verses.length,
    generatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
}

/** Exécute le pipeline complet : parse USFM -> écrit le vrai fichier `.sqlite` FTS5 + JSON IndexedDB. */
export async function runPipeline(config: PipelineConfig): Promise<{ totalVerses: number; sqlitePath: string }> {
  const sourcePath = path.resolve(config.sourceDir);
  const outputSqlitePath = path.resolve(
    config.outputDb.endsWith('.sqlite') ? config.outputDb : `${config.outputDb}.sqlite`,
  );
  const outputJsonDir = path.resolve(config.outputJsonDir);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Répertoire source introuvable: ${sourcePath}`);
  }

  fs.mkdirSync(path.dirname(outputSqlitePath), { recursive: true });
  if (fs.existsSync(outputSqlitePath)) {
    fs.unlinkSync(outputSqlitePath);
  }

  const translationCode: TranslationCode =
    config.translationCode ?? (config.language === 'fr' ? 'fr_crampon' : 'en_web_ce');
  const translationName =
    config.translationName ??
    (config.language === 'fr'
      ? 'Sainte Bible néo-Crampon Libre (CC BY-SA 4.0)'
      : 'World English Bible Catholic Edition (Public Domain)');

  const usfmFiles = fs.readdirSync(sourcePath).filter((f) => f.endsWith('.usfm')).sort();
  let allVerses: RawVerse[] = [];
  for (const file of usfmFiles) {
    const content = fs.readFileSync(path.join(sourcePath, file), 'utf-8');
    allVerses = allVerses.concat(parseUSFM(content));
  }

  const db = new DatabaseSync(outputSqlitePath);
  try {
    const schema = generateSQLSchema();
    db.exec(schema);
    fs.writeFileSync(`${outputSqlitePath}.schema.sql`, schema, 'utf-8');

    db.exec('BEGIN TRANSACTION;');

    const insertTranslation = db.prepare(
      'INSERT OR REPLACE INTO translations (code, name, language, book_count, is_public_domain) VALUES (?, ?, ?, ?, ?)',
    );
    insertTranslation.run(
      translationCode,
      translationName,
      config.language,
      CATHOLIC_CANON.length,
      config.language === 'en' ? 1 : 0,
    );

    const verseCountByBook = new Map<BookCode, number>();
    for (const v of allVerses) {
      verseCountByBook.set(v.bookCode, (verseCountByBook.get(v.bookCode) ?? 0) + 1);
    }

    const insertBook = db.prepare(
      'INSERT OR REPLACE INTO books (code, book_order, slug, name_fr, name_en, abbreviation_fr, abbreviation_en, testament, is_deuterocanonical, total_verses) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (const b of CATHOLIC_CANON) {
      insertBook.run(
        b.code,
        b.order,
        b.slug,
        b.nameFr,
        b.nameEn,
        b.abbreviationFr,
        b.abbreviationEn,
        b.testament,
        b.isDeuterocanonical ? 1 : 0,
        verseCountByBook.get(b.code) ?? 0,
      );
    }

    const insertVerse = db.prepare(
      'INSERT OR REPLACE INTO verses (id, translation_code, book_code, chapter, verse, text) VALUES (?, ?, ?, ?, ?, ?)',
    );
    for (const v of allVerses) {
      const id = `${translationCode}:${v.bookCode}:${v.chapter}:${v.verse}`;
      insertVerse.run(id, translationCode, v.bookCode, v.chapter, v.verse, v.text);
    }

    const insertPsalm = db.prepare(
      'INSERT OR REPLACE INTO psalm_mapping (hebrew_num, vulgate_num, notes) VALUES (?, ?, ?)',
    );
    for (const p of PSALM_MAPPINGS) {
      insertPsalm.run(p.hebrewNum, p.vulgateNum, p.notes ?? null);
    }

    const insertTheme = db.prepare(
      'INSERT OR REPLACE INTO themes (id, label_fr, label_en, description_fr) VALUES (?, ?, ?, ?)',
    );
    for (const t of SPIRITUAL_THEMES) {
      insertTheme.run(t.id, t.labelFr, t.labelEn, t.descriptionFr);
    }

    if (config.themesPath && fs.existsSync(config.themesPath)) {
      const entries = JSON.parse(fs.readFileSync(config.themesPath, 'utf-8')) as ThemedVerseEntry[];
      const insertVerseTheme = db.prepare(
        'INSERT OR IGNORE INTO verse_themes (verse_ref, theme_id) VALUES (?, ?)',
      );
      for (const entry of entries) {
        insertVerseTheme.run(entry.verseRef, entry.themeId);
      }
    }

    if (config.lectionaryPath && fs.existsSync(config.lectionaryPath)) {
      const readings = JSON.parse(fs.readFileSync(config.lectionaryPath, 'utf-8')) as LectionaryReading[];
      const insertReading = db.prepare(
        'INSERT OR REPLACE INTO lectionary_readings (cycle_key, reading_type, ref_display_fr, ref_display_en, book_code, chapter_start, verse_start, chapter_end, verse_end) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      );
      for (const r of readings) {
        insertReading.run(
          r.cycleKey,
          r.readingType,
          r.refDisplayFr,
          r.refDisplayEn,
          r.bookCode,
          r.chapterStart,
          r.verseStart,
          r.chapterEnd,
          r.verseEnd,
        );
      }
    }

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.close();
  }

  exportVersesToJSON(allVerses, outputJsonDir, config.language, translationCode);

  return { totalVerses: allVerses.length, sqlitePath: outputSqlitePath };
}
