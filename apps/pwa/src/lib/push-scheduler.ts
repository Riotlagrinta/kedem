import type { Verse } from '@kedem/shared';
import { STARTER_VERSES } from './starter-verses';

export interface PrayerScheduleSlot {
  key: string;
  time: string;
  label: string;
}

export interface ThemeVerseRef {
  verseRef: string;
  themeId: string;
}

export interface PushSubscriptionScheduleRow {
  id: string;
  verse_frequency: number;
  window_start: string;
  window_end: string;
  selected_themes: string[];
  prayer_schedules_json: PrayerScheduleSlot[] | null;
  timezone: string;
  last_dispatched_at: string | null;
}

export type DispatchAction =
  | { kind: 'prayer'; slot: PrayerScheduleSlot }
  | { kind: 'verse' };

export interface LocalClock {
  dateKey: string;
  minutesOfDay: number;
}

/** Convertit "HH:MM" ou "HH:MM:SS" en minutes depuis minuit. */
export function parseTimeToMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Extrait la date (YYYY-MM-DD) et la minute locale dans le fuseau de l'utilisateur. */
export function getLocalClock(timezone: string, instant: Date): LocalClock {
  const safeZone = timezone?.trim() || 'UTC';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: safeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(instant);

    const map = new Map(parts.map((p) => [p.type, p.value]));
    const year = map.get('year') ?? '1970';
    const month = map.get('month') ?? '01';
    const day = map.get('day') ?? '01';
    const rawHour = Number(map.get('hour') ?? '0');
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number(map.get('minute') ?? '0');

    return {
      dateKey: `${year}-${month}-${day}`,
      minutesOfDay: hour * 60 + minute,
    };
  } catch {
    return getLocalClock('UTC', instant);
  }
}

export function isWithinTimeWindow(minutesOfDay: number, startMin: number, endMin: number): boolean {
  if (startMin <= endMin) {
    return minutesOfDay >= startMin && minutesOfDay <= endMin;
  }
  return minutesOfDay >= startMin || minutesOfDay <= endMin;
}

/**
 * Calcule l'espacement minimum entre deux versets selon la fenêtre active et la fréquence (1-12/j),
 * avec une tolérance de 5 min pour absorber la gigue d'un cron externe (cron-job.org).
 */
export const MAX_VERSE_FREQUENCY = 12;

export function computeMinVerseIntervalMinutes(
  windowStart: string,
  windowEnd: string,
  verseFrequency: number,
): number {
  const startMin = parseTimeToMinutes(windowStart) ?? 360;
  const endMin = parseTimeToMinutes(windowEnd) ?? 1260;
  const rawSpan = endMin >= startMin ? endMin - startMin : 1440 - startMin + endMin;
  const span = Math.max(60, rawSpan);
  const freq = Math.max(1, Math.min(MAX_VERSE_FREQUENCY, verseFrequency));
  return Math.max(25, Math.floor(span / freq) - 5);
}

/**
 * Détermine si un appareil abonné doit recevoir une notification maintenant
 * (créneau de prière prioritaire ou verset espacé selon la fréquence quotidienne).
 */
export function evaluateDispatchAction(
  row: PushSubscriptionScheduleRow,
  now: Date = new Date(),
): DispatchAction | null {
  const localNow = getLocalClock(row.timezone, now);
  const lastDate = row.last_dispatched_at ? new Date(row.last_dispatched_at) : null;
  const validLastDate = lastDate && !Number.isNaN(lastDate.getTime()) ? lastDate : null;
  const lastLocal = validLastDate ? getLocalClock(row.timezone, validLastDate) : null;

  const prayerSlots = Array.isArray(row.prayer_schedules_json) ? row.prayer_schedules_json : [];
  for (const slot of prayerSlots) {
    const slotMin = parseTimeToMinutes(slot.time);
    if (slotMin === null) continue;

    const minutesSinceSlot = (localNow.minutesOfDay - slotMin + 1440) % 1440;
    if (minutesSinceSlot <= 14) {
      const alreadySentInThisSlot =
        lastLocal !== null &&
        lastLocal.dateKey === localNow.dateKey &&
        (lastLocal.minutesOfDay - slotMin + 1440) % 1440 <= 14;

      if (!alreadySentInThisSlot) {
        return { kind: 'prayer', slot };
      }
    }
  }

  if (row.verse_frequency <= 0) {
    return null;
  }

  const startMin = parseTimeToMinutes(row.window_start) ?? 360;
  const endMin = parseTimeToMinutes(row.window_end) ?? 1260;
  if (!isWithinTimeWindow(localNow.minutesOfDay, startMin, endMin)) {
    return null;
  }

  if (!validLastDate || !lastLocal || lastLocal.dateKey !== localNow.dateKey) {
    return { kind: 'verse' };
  }

  const elapsedMinutes = (now.getTime() - validLastDate.getTime()) / 60_000;
  const minInterval = computeMinVerseIntervalMinutes(
    row.window_start,
    row.window_end,
    row.verse_frequency,
  );

  return elapsedMinutes >= minInterval ? { kind: 'verse' } : null;
}

/** Choisit une référence thématique adaptée aux thèmes de l'utilisateur en évitant les doublons récents. */
export function pickThemeVerseRef(
  themeRefs: readonly ThemeVerseRef[],
  selectedThemes: readonly string[],
  randomValue: number = Math.random(),
  excludeRefs?: ReadonlySet<string>,
): ThemeVerseRef | null {
  if (themeRefs.length === 0) return null;
  const preferred =
    selectedThemes.length > 0
      ? themeRefs.filter((entry) => selectedThemes.includes(entry.themeId))
      : [];
  const basePool = preferred.length > 0 ? preferred : themeRefs;
  const freshPool =
    excludeRefs && excludeRefs.size > 0
      ? basePool.filter((entry) => !excludeRefs.has(entry.verseRef))
      : basePool;
  const pool = freshPool.length > 0 ? freshPool : basePool;
  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(randomValue * pool.length)));
  return pool[index];
}

/** Formate la notification iOS/Android pour qu'elle reste lisible directement sur l'écran verrouillé. */
export function buildPushNotificationPayload(
  action: DispatchAction,
  verse: Verse,
): { title: string; body: string; url: string } {
  const refLabel = `${verse.bookName} ${verse.chapterNumber}, ${verse.verseNumber}`;
  if (action.kind === 'prayer') {
    return {
      title: `Kédem • ${action.slot.label}`,
      body: `« ${verse.text} » — ${refLabel}`,
      url: '/app',
    };
  }
  return {
    title: `Kédem • ${refLabel}`,
    body: verse.text,
    url: '/app',
  };
}

export function getFallbackStarterVerse(randomValue: number = Math.random()): Verse {
  const index = Math.min(
    STARTER_VERSES.length - 1,
    Math.max(0, Math.floor(randomValue * STARTER_VERSES.length)),
  );
  return STARTER_VERSES[index];
}
