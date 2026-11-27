import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import type * as NodeSqlite from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { parseUSFM, runPipeline } from '../data-pipeline.js';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as typeof NodeSqlite;

describe('Pipeline USFM -> SQLite FTS5 & JSON', () => {
  it('parse les codes avec chiffres, ESG/DAG, ignore les titres \\s1 et nettoie \\w', () => {
    const sample = [
      '\\id 1SA 1 Samuel Crampon',
      '\\c 1',
      '\\s1 Naissance de Samuel',
      '\\v 1 Il y avait un \\w homme|strong="H0376"\\w* \\f + note \\f* de Ramathaïm.',
      '\\q1 Et son nom était Elcana.',
      '\\s2 Autre section à ne pas coller',
      '\\id ESG Esther Grec',
      '\\c 1',
      '\\v 1 Songe de Mardochée.',
    ].join('\n');

    const parsed = parseUSFM(sample);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toEqual({
      bookCode: '1SA',
      chapter: 1,
      verse: 1,
      text: 'Il y avait un homme de Ramathaïm. Et son nom était Elcana.',
    });
    expect(parsed[1].bookCode).toBe('EST');
  });

  it('génère un vrai fichier SQLite avec FTS5, 73 livres, Psaumes et JSON', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kedem-pipeline-'));
    const sourceDir = path.join(tmpDir, 'sources');
    const jsonDir = path.join(tmpDir, 'json');
    const dbPath = path.join(tmpDir, 'kedem_bible_fr.sqlite');
    fs.mkdirSync(sourceDir, { recursive: true });

    fs.writeFileSync(
      path.join(sourceDir, 'PSA.usfm'),
      '\\id PSA Psaumes\n\\c 23\n\\v 1 Le Seigneur est mon berger, rien ne me manque.\n',
      'utf-8',
    );

    const result = await runPipeline({
      sourceDir,
      outputDb: dbPath,
      outputJsonDir: jsonDir,
      language: 'fr',
    });

    expect(result.totalVerses).toBe(1);
    expect(fs.existsSync(dbPath)).toBe(true);
    expect(fs.existsSync(path.join(jsonDir, 'PSA.json'))).toBe(true);

    const db = new DatabaseSync(dbPath);
    try {
      const booksCount = db.prepare('SELECT COUNT(*) AS c FROM books').get() as { c: number };
      const ftsRow = db
        .prepare("SELECT v.id FROM verses_fts JOIN verses v ON v.rowid = verses_fts.rowid WHERE verses_fts MATCH 'berger'")
        .get() as { id: string } | undefined;
      const psalmRow = db
        .prepare('SELECT vulgate_num FROM psalm_mapping WHERE hebrew_num = 23')
        .get() as { vulgate_num: number };

      expect(booksCount.c).toBe(73);
      expect(ftsRow?.id).toBe('fr_crampon:PSA:23:1');
      expect(psalmRow.vulgate_num).toBe(22);
    } finally {
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
