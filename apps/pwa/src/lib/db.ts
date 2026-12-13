import {
  CATHOLIC_CANON,
  getEmotionalStateById,
  type AgeRangeId,
  type BookCode,
  type ChristianTraditionId,
  type EmotionalStateId,
  type FaithVisionId,
  type GodRelationId,
  type LectionaryReading,
  type LiturgicalSeason,
  type SpiritualGoalId,
  type ThemeId,
  type ThemedVerseEntry,
  type Verse,
} from '@kedem/shared';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { STARTER_VERSES } from './starter-verses';

export type SyncItemType = 'bookmark' | 'highlight' | 'note';
export type HighlightColor = 'gold' | 'lapis' | 'olive' | 'terracotta';

export interface LocalUserItem {
  key: string; // `${itemType}:${verseRef}`
  itemType: SyncItemType;
  verseRef: string;
  color?: HighlightColor;
  noteText?: string;
  updatedAt: string;
}

export interface LocalReminderPrefs {
  id: 'default';
  installId: string;
  language: 'fr' | 'en';
  fontSize: 'sm' | 'md' | 'lg';
  verseFrequency: number;
  windowStart: string;
  windowEnd: string;
  selectedThemes: ThemeId[];
  customPrayerTime: string;
  customPrayerEnabled: boolean;
  prayerPresets: {
    morning: boolean;
    angelus12: boolean;
    angelus18: boolean;
    evening: boolean;
  };
  liturgyViewMode: 'gospel_only' | 'full_missal';
  ambiance: 'auto' | 'soleil' | 'etoiles';
  onboardingCompleted: boolean;
  emotionalState?: EmotionalStateId;
  userName?: string;
  ageRange?: AgeRangeId;
  spiritualGoals?: SpiritualGoalId[];
  godRelations?: GodRelationId[];
  christianTradition?: ChristianTraditionId;
  faithVisions?: FaithVisionId[];
}

export interface ReceivedNotificationItem {
  id: string;
  kind: 'verse' | 'prayer';
  title: string;
  body: string;
  verseRef?: string;
  bookName?: string;
  chapterNumber?: number;
  verseNumber?: number;
  verseText?: string;
  sentAt: string;
}

interface KedemDBSchema extends DBSchema {
  verses: {
    key: string;
    value: Verse;
    indexes: {
      'by-book': BookCode;
    };
  };
  userItems: {
    key: string;
    value: LocalUserItem;
    indexes: {
      'by-type': SyncItemType;
    };
  };
  settings: {
    key: 'default';
    value: LocalReminderPrefs;
  };
  receivedNotifications: {
    key: string;
    value: ReceivedNotificationItem;
    indexes: {
      'by-sentAt': string;
    };
  };
}

const DB_NAME = 'kedem-offline-db';
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<KedemDBSchema>> | null = null;

export function getOfflineDB(): Promise<IDBPDatabase<KedemDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<KedemDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('verses')) {
          const verseStore = db.createObjectStore('verses', { keyPath: 'id' });
          verseStore.createIndex('by-book', 'bookCode', { unique: false });
        }
        if (!db.objectStoreNames.contains('userItems')) {
          const itemStore = db.createObjectStore('userItems', { keyPath: 'key' });
          itemStore.createIndex('by-type', 'itemType', { unique: false });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('receivedNotifications')) {
          const notifStore = db.createObjectStore('receivedNotifications', { keyPath: 'id' });
          notifStore.createIndex('by-sentAt', 'sentAt', { unique: false });
        }
      },
    });
  }
  return dbPromise;
}

export async function ensureStarterVerses(): Promise<number> {
  const db = await getOfflineDB();
  const count = await db.count('verses');
  if (count === 0) {
    const tx = db.transaction('verses', 'readwrite');
    for (const v of STARTER_VERSES) {
      await tx.store.put(v);
    }
    await tx.done;
    return STARTER_VERSES.length;
  }
  return count;
}

export async function getVersesByBook(
  bookCode: BookCode,
  language: 'fr' | 'en' = 'fr',
): Promise<Verse[]> {
  await ensureStarterVerses();
  const db = await getOfflineDB();
  const expectedPrefix = language === 'fr' ? 'fr_crampon:' : 'en_web_ce:';
  const existing = (await db.getAllFromIndex('verses', 'by-book', bookCode)).filter((v) =>
    v.id.startsWith(expectedPrefix),
  );

  // Si on n'a pas encore téléchargé le livre complet (ou seulement 1-3 versets starter), tenter de charger le JSON complet
  if (existing.length < 5 && typeof fetch !== 'undefined') {
    try {
      const res = await fetch(`/bible/${language}/${bookCode}.json`);
      if (res.ok) {
        const fetched = (await res.json()) as Verse[];
        if (Array.isArray(fetched) && fetched.length > 0) {
          const tx = db.transaction('verses', 'readwrite');
          for (const v of fetched) {
            await tx.store.put(v);
          }
          await tx.done;
          return fetched.sort(
            (a, b) => a.chapterNumber - b.chapterNumber || a.verseNumber - b.verseNumber,
          );
        }
      }
    } catch {
      // Hors-ligne sans paquet téléchargé pour ce livre
    }
  }

  return existing.sort(
    (a, b) => a.chapterNumber - b.chapterNumber || a.verseNumber - b.verseNumber,
  );
}

/** Télécharge et met en cache IndexedDB l'intégralité des 73 livres pour un usage 100 % hors-ligne. */
export async function downloadAllBooksOffline(
  language: 'fr' | 'en',
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const db = await getOfflineDB();
  let loadedBooks = 0;
  const total = CATHOLIC_CANON.length;

  for (const book of CATHOLIC_CANON) {
    try {
      const res = await fetch(`/bible/${language}/${book.code}.json`);
      if (res.ok) {
        const verses = (await res.json()) as Verse[];
        const tx = db.transaction('verses', 'readwrite');
        for (const v of verses) {
          await tx.store.put(v);
        }
        await tx.done;
      }
    } catch {
      // Poursuivre même si un livre échoue
    }
    loadedBooks++;
    onProgress?.(loadedBooks, total);
  }
  return loadedBooks;
}

/** Parse une référence courante ("Jean 3, 16", "Jn 3:16", "Ps 23 1"). */
export function parseReferenceQuery(
  query: string,
): { bookCode: BookCode; chapter?: number; verse?: number } | null {
  const normalized = query
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const match = normalized.match(/^([1-3]?\s*[a-z]+)\s*(\d+)?(?:[,:\s]+(\d+))?$/);
  if (!match) return null;

  const bookQuery = match[1].replace(/\s+/g, '');
  const chapter = match[2] ? parseInt(match[2], 10) : undefined;
  const verse = match[3] ? parseInt(match[3], 10) : undefined;

  const found = CATHOLIC_CANON.find((b) => {
    const nameFr = b.nameFr
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '');
    const abbrFr = b.abbreviationFr
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '');
    const nameEn = b.nameEn.toLowerCase().replace(/\s+/g, '');
    return (
      b.code.toLowerCase() === bookQuery ||
      nameFr.startsWith(bookQuery) ||
      abbrFr === bookQuery ||
      nameEn.startsWith(bookQuery)
    );
  });

  if (!found) return null;
  return { bookCode: found.code, chapter, verse };
}

export async function searchVersesOffline(
  query: string,
  language: 'fr' | 'en' = 'fr',
): Promise<Verse[]> {
  await ensureStarterVerses();
  const db = await getOfflineDB();
  const trimmed = query.trim();
  if (!trimmed) return [];

  const expectedPrefix = language === 'fr' ? 'fr_crampon:' : 'en_web_ce:';
  const ref = parseReferenceQuery(trimmed);
  if (ref) {
    const bookVerses = await getVersesByBook(ref.bookCode, language);
    return bookVerses.filter((v) => {
      if (ref.chapter !== undefined && v.chapterNumber !== ref.chapter) return false;
      if (ref.verse !== undefined && v.verseNumber !== ref.verse) return false;
      return true;
    });
  }

  const needle = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const all = (await db.getAll('verses')).filter((v) => v.id.startsWith(expectedPrefix));
  return all
    .filter((v) =>
      v.text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(needle),
    )
    .slice(0, 60);
}

export interface ResolvedReading {
  reading: LectionaryReading;
  verses: Verse[];
}

function seasonToPoolPrefix(season: LiturgicalSeason): string {
  switch (season) {
    case 'Avent':
      return 'SEASON_AVENT';
    case 'Noël':
      return 'SEASON_NOEL';
    case 'Carême':
      return 'SEASON_CAREME';
    case 'Pâques':
      return 'SEASON_PAQUES';
    default:
      return 'SEASON_ORDINAIRE';
  }
}

export async function loadLectionaryReadings(
  cycleKey: string,
  season: LiturgicalSeason,
  language: 'fr' | 'en',
  isoDate?: string,
): Promise<ResolvedReading[]> {
  if (typeof fetch === 'undefined') return [];
  try {
    const res = await fetch('/bible/lectionary.json');
    if (!res.ok) return [];
    const all = (await res.json()) as LectionaryReading[];

    let selected = all.filter((r) => r.cycleKey === cycleKey);
    if (selected.length === 0) {
      const prefix = seasonToPoolPrefix(season);
      const poolKeys = Array.from(
        new Set(
          all
            .filter(
              (r) =>
                r.cycleKey.startsWith(prefix) ||
                (season === 'Noël' && r.cycleKey === 'FIXED_12_25'),
            )
            .map((r) => r.cycleKey),
        ),
      ).sort();

      if (poolKeys.length > 0) {
        const daySeed = isoDate ?? new Date().toISOString().slice(0, 10);
        let hash = 0;
        for (let i = 0; i < daySeed.length; i++) {
          hash = (hash * 31 + daySeed.charCodeAt(i)) >>> 0;
        }
        const chosenKey = poolKeys[hash % poolKeys.length];
        selected = all.filter((r) => r.cycleKey === chosenKey);
      }
    }

    const resolved: ResolvedReading[] = [];
    for (const reading of selected) {
      const bookVerses = await getVersesByBook(reading.bookCode, language);
      const excerpt = bookVerses.filter((v) => {
        if (v.chapterNumber < reading.chapterStart || v.chapterNumber > reading.chapterEnd) {
          return false;
        }
        if (v.chapterNumber === reading.chapterStart && v.verseNumber < reading.verseStart) {
          return false;
        }
        if (v.chapterNumber === reading.chapterEnd && v.verseNumber > reading.verseEnd) {
          return false;
        }
        return true;
      });
      resolved.push({ reading, verses: excerpt });
    }
    return resolved;
  } catch {
    return [];
  }
}

export async function toggleBookmark(verseRef: string): Promise<boolean> {
  const db = await getOfflineDB();
  const key = `bookmark:${verseRef}`;
  const existing = await db.get('userItems', key);
  if (existing) {
    await db.delete('userItems', key);
    return false;
  }
  await db.put('userItems', {
    key,
    itemType: 'bookmark',
    verseRef,
    updatedAt: new Date().toISOString(),
  });
  return true;
}

export async function setHighlight(
  verseRef: string,
  color: HighlightColor | null,
): Promise<void> {
  const db = await getOfflineDB();
  const key = `highlight:${verseRef}`;
  if (!color) {
    await db.delete('userItems', key);
    return;
  }
  await db.put('userItems', {
    key,
    itemType: 'highlight',
    verseRef,
    color,
    updatedAt: new Date().toISOString(),
  });
}

export async function saveVerseNote(verseRef: string, noteText: string): Promise<void> {
  const db = await getOfflineDB();
  const key = `note:${verseRef}`;
  const trimmed = noteText.trim();
  if (!trimmed) {
    await db.delete('userItems', key);
    return;
  }
  await db.put('userItems', {
    key,
    itemType: 'note',
    verseRef,
    noteText: trimmed.slice(0, 4000),
    updatedAt: new Date().toISOString(),
  });
}

export async function getAllUserItems(): Promise<LocalUserItem[]> {
  const db = await getOfflineDB();
  return db.getAll('userItems');
}

export async function mergeCloudUserItems(items: LocalUserItem[]): Promise<void> {
  const db = await getOfflineDB();
  const tx = db.transaction('userItems', 'readwrite');
  for (const item of items) {
    const existing = await tx.store.get(item.key);
    if (!existing || item.updatedAt > existing.updatedAt) {
      await tx.store.put(item);
    }
  }
  await tx.done;
}

export function createDefaultPrefs(): LocalReminderPrefs {
  const installId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `kedem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  return {
    id: 'default',
    installId,
    language: 'fr',
    fontSize: 'md',
    verseFrequency: 3,
    windowStart: '06:00',
    windowEnd: '21:00',
    selectedThemes: ['paix', 'foi', 'priere'],
    customPrayerTime: '15:00',
    customPrayerEnabled: false,
    prayerPresets: {
      morning: true,
      angelus12: true,
      angelus18: false,
      evening: true,
    },
    liturgyViewMode: 'gospel_only',
    ambiance: 'auto',
    onboardingCompleted: false,
  };
}

export async function loadReminderPrefs(): Promise<LocalReminderPrefs> {
  const db = await getOfflineDB();
  const existing = await db.get('settings', 'default');
  if (existing) {
    return { ...createDefaultPrefs(), ...existing };
  }
  const defaults = createDefaultPrefs();
  await db.put('settings', defaults);
  return defaults;
}

export async function saveReminderPrefs(prefs: LocalReminderPrefs): Promise<void> {
  const db = await getOfflineDB();
  await db.put('settings', prefs);
}

/**
 * Sélectionne un verset du jour adapté à l'état émotionnel / thèmes choisis.
 * Déterministe par date + état pour garder le même verset tout au long de la journée.
 */
export async function loadPersonalizedVerseForDay(
  emotionalState: EmotionalStateId | undefined,
  selectedThemes: readonly ThemeId[],
  language: 'fr' | 'en',
  isoDate: string,
): Promise<Verse> {
  const emotionMeta = getEmotionalStateById(emotionalState);
  const targetThemes =
    selectedThemes.length > 0
      ? selectedThemes
      : emotionMeta?.recommendedThemes ?? [];

  const seedStr = `${isoDate}:${emotionalState ?? targetThemes.join(',')}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/bible/themes.json');
      if (res.ok) {
        const entries = (await res.json()) as ThemedVerseEntry[];
        const matching =
          targetThemes.length > 0
            ? entries.filter((entry) => targetThemes.includes(entry.themeId))
            : entries;
        const pool = matching.length > 0 ? matching : entries;
        if (pool.length > 0) {
          const picked = pool[hash % pool.length];
          const [bookRaw, chapStr, verseStr] = picked.verseRef.split(':');
          const chapterNumber = Number(chapStr);
          const verseNumber = Number(verseStr);
          const bookVerses = await getVersesByBook(bookRaw as BookCode, language);
          const resolved = bookVerses.find(
            (v) => v.chapterNumber === chapterNumber && v.verseNumber === verseNumber,
          );
          if (resolved) return resolved;
        }
      }
    } catch {
      // Repli silencieux sur STARTER_VERSES hors-ligne
    }
  }

  return STARTER_VERSES[hash % STARTER_VERSES.length];
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/** Ajoute une notification reçue localement et purge celles de plus de 24h. */
export async function saveLocalNotificationItem(item: ReceivedNotificationItem): Promise<void> {
  const db = await getOfflineDB();
  const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;
  const tx = db.transaction('receivedNotifications', 'readwrite');
  const existing = await tx.store.getAll();
  for (const row of existing) {
    const t = Date.parse(row.sentAt);
    if (!Number.isFinite(t) || t < cutoff) {
      await tx.store.delete(row.id);
    }
  }
  await tx.store.put(item);
  await tx.done;
}

/**
 * Charge l'historique des versets & prières reçus dans les dernières 24h
 * (fusionne Neon /api/push/history et cache local IndexedDB, puis purge > 24h).
 */
export async function loadNotificationHistory24h(
  installId: string,
): Promise<ReceivedNotificationItem[]> {
  const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;

  if (typeof fetch !== 'undefined' && installId.length >= 8) {
    try {
      const res = await fetch(`/api/push/history?installId=${encodeURIComponent(installId)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          items?: {
            id: string;
            kind: 'verse' | 'prayer';
            title: string;
            body: string;
            verse_ref?: string | null;
            book_name?: string | null;
            chapter_number?: number | null;
            verse_number?: number | null;
            verse_text?: string | null;
            sent_at: string;
          }[];
        };
        if (Array.isArray(data.items) && data.items.length > 0) {
          const db = await getOfflineDB();
          const tx = db.transaction('receivedNotifications', 'readwrite');
          for (const row of data.items) {
            await tx.store.put({
              id: row.id,
              kind: row.kind,
              title: row.title,
              body: row.body,
              verseRef: row.verse_ref ?? undefined,
              bookName: row.book_name ?? undefined,
              chapterNumber: row.chapter_number ?? undefined,
              verseNumber: row.verse_number ?? undefined,
              verseText: row.verse_text ?? undefined,
              sentAt: row.sent_at,
            });
          }
          await tx.done;
        }
      }
    } catch {
      // Hors-ligne : on lit le cache local IndexedDB ci-dessous
    }
  }

  const db = await getOfflineDB();
  const tx = db.transaction('receivedNotifications', 'readwrite');
  const all = await tx.store.getAll();
  const valid: ReceivedNotificationItem[] = [];
  for (const row of all) {
    const t = Date.parse(row.sentAt);
    if (!Number.isFinite(t) || t < cutoff) {
      await tx.store.delete(row.id);
    } else {
      valid.push(row);
    }
  }
  await tx.done;

  return valid.sort((a, b) => Date.parse(b.sentAt) - Date.parse(a.sentAt));
}
