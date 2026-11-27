#!/usr/bin/env node
/**
 * Kédem — Script de génération des données bibliques (SQLite FTS5 + JSON IndexedDB)
 * Copie automatiquement les sorties vers apps/pwa/public/bible et apps/android/app/src/main/assets.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPipeline, type PipelineConfig } from '@kedem/shared/pipeline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(DATA_ROOT, '..');

async function main() {
  const rawLang = process.argv[2] ?? 'fr';
  if (rawLang !== 'fr' && rawLang !== 'en') {
    console.error(`❌ Langue invalide "${rawLang}". Valeurs attendues : "fr" ou "en".`);
    process.exit(1);
  }

  const lectionaryPath = path.join(DATA_ROOT, 'lectionary', 'starter-lectionary.json');
  const themesPath = path.join(DATA_ROOT, 'themes', 'starter-themes.json');
  const outputSqlite = path.join(DATA_ROOT, 'output', `kedem_bible_${rawLang}.sqlite`);
  const outputJsonDir = path.join(DATA_ROOT, 'output', 'json', rawLang);

  const config: PipelineConfig = {
    sourceDir: path.join(DATA_ROOT, 'sources', rawLang),
    outputDb: outputSqlite,
    outputJsonDir,
    language: rawLang,
    lectionaryPath: fs.existsSync(lectionaryPath) ? lectionaryPath : undefined,
    themesPath: fs.existsSync(themesPath) ? themesPath : undefined,
  };

  try {
    const { totalVerses, sqlitePath } = await runPipeline(config);

    // Synchroniser les paquets JSON + lectionnaire + thèmes vers la PWA (public/bible/<lang>)
    const pwaBibleRoot = path.join(REPO_ROOT, 'apps', 'pwa', 'public', 'bible');
    const pwaBibleDir = path.join(pwaBibleRoot, rawLang);
    fs.mkdirSync(pwaBibleDir, { recursive: true });
    for (const file of fs.readdirSync(outputJsonDir)) {
      if (file.endsWith('.json')) {
        fs.copyFileSync(path.join(outputJsonDir, file), path.join(pwaBibleDir, file));
      }
    }
    if (fs.existsSync(lectionaryPath)) {
      fs.copyFileSync(lectionaryPath, path.join(pwaBibleRoot, 'lectionary.json'));
    }
    if (fs.existsSync(themesPath)) {
      fs.copyFileSync(themesPath, path.join(pwaBibleRoot, 'themes.json'));
    }

    // Synchroniser la base SQLite FTS5 vers Android (assets/)
    const androidAssetsDir = path.join(REPO_ROOT, 'apps', 'android', 'app', 'src', 'main', 'assets');
    fs.mkdirSync(androidAssetsDir, { recursive: true });
    const androidDbTarget = path.join(androidAssetsDir, `kedem_bible_${rawLang}.sqlite`);
    fs.copyFileSync(sqlitePath, androidDbTarget);

    console.log(`✅ Génération ${rawLang.toUpperCase()} terminée (${totalVerses} versets)`);
    console.log(`📁 SQLite FTS5 : ${sqlitePath} (+ copie Android assets)`);
    console.log(`📁 JSON IndexedDB : ${outputJsonDir} (+ copie PWA public/bible/${rawLang})`);
  } catch (error) {
    console.error('❌ Erreur pipeline :', error);
    process.exit(1);
  }
}

main();
