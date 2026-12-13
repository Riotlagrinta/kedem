import { timingSafeEqual } from 'node:crypto';
import type { Verse } from '@kedem/shared';
import { NextRequest, NextResponse } from 'next/server';
import webpush, { type PushSubscription } from 'web-push';
import { getSql, isDatabaseConfigured } from '@/lib/neon';
import {
  buildPushNotificationPayload,
  evaluateDispatchAction,
  getFallbackStarterVerse,
  pickThemeVerseRef,
  type PushSubscriptionScheduleRow,
  type ThemeVerseRef,
} from '@/lib/push-scheduler';

interface StoredSubscriptionRow extends PushSubscriptionScheduleRow {
  install_id: string;
  endpoint: string;
  subscription_json: PushSubscription;
}

function verifyBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const provided = Buffer.from(authHeader.slice('Bearer '.length));
  const expected = Buffer.from(expectedSecret);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

async function loadThemeRefs(origin: string): Promise<ThemeVerseRef[]> {
  try {
    const res = await fetch(`${origin}/bible/themes.json`, { cache: 'force-cache' });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as ThemeVerseRef[]) : [];
  } catch {
    return [];
  }
}

async function resolveVerseForThemes(
  origin: string,
  themeRefs: readonly ThemeVerseRef[],
  selectedThemes: readonly string[],
  bookCache: Map<string, Verse[]>,
  excludeRefs?: ReadonlySet<string>,
): Promise<Verse> {
  const picked = pickThemeVerseRef(themeRefs, selectedThemes, Math.random(), excludeRefs);
  if (!picked) {
    return getFallbackStarterVerse();
  }

  const [bookCode, chapterStr, verseStr] = picked.verseRef.split(':');
  const chapterNumber = Number(chapterStr);
  const verseNumber = Number(verseStr);
  if (!bookCode || !Number.isFinite(chapterNumber) || !Number.isFinite(verseNumber)) {
    return getFallbackStarterVerse();
  }

  let bookVerses = bookCache.get(bookCode);
  if (!bookVerses) {
    try {
      const res = await fetch(`${origin}/bible/fr/${encodeURIComponent(bookCode)}.json`, {
        cache: 'force-cache',
      });
      if (res.ok) {
        const parsed = (await res.json()) as unknown;
        if (Array.isArray(parsed)) {
          bookVerses = parsed as Verse[];
          bookCache.set(bookCode, bookVerses);
        }
      }
    } catch {
      // Repli vers STARTER_VERSES si le CDN ne répond pas.
    }
  }

  const found = bookVerses?.find(
    (v) => v.chapterNumber === chapterNumber && v.verseNumber === verseNumber,
  );
  return found ?? getFallbackStarterVerse();
}

async function handleDispatch(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET non configuré' }, { status: 503 });
  }

  if (!verifyBearerSecret(req.headers.get('authorization'), cronSecret)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT ?? 'mailto:contact@kedem.app';

  if (!vapidPublic || !vapidPrivate) {
    return NextResponse.json({ error: 'Clés VAPID manquantes' }, { status: 503 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'DATABASE_URL Neon manquant' }, { status: 503 });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const sql = getSql();
  const rows = (await sql`
    SELECT
      id,
      install_id,
      endpoint,
      subscription_json,
      verse_frequency,
      window_start::text,
      window_end::text,
      selected_themes,
      prayer_schedules_json,
      timezone,
      last_dispatched_at::text
    FROM public.push_subscriptions
    WHERE is_active = true
      AND (verse_frequency > 0 OR jsonb_array_length(prayer_schedules_json) > 0)
  `) as StoredSubscriptionRow[];

  // Nettoyage automatique de l'historique > 24h et récupération des versets récents (anti-doublon)
  await sql`DELETE FROM public.push_notification_history WHERE sent_at < now() - interval '24 hours'`;
  const recentRows = (await sql`
    SELECT subscription_id, verse_ref
    FROM public.push_notification_history
    WHERE verse_ref IS NOT NULL AND sent_at >= now() - interval '24 hours'
  `) as { subscription_id: string; verse_ref: string }[];

  const recentBySub = new Map<string, Set<string>>();
  for (const r of recentRows) {
    const set = recentBySub.get(r.subscription_id) ?? new Set<string>();
    set.add(r.verse_ref);
    recentBySub.set(r.subscription_id, set);
  }

  const now = new Date();
  const origin = req.nextUrl.origin;
  const forceDispatch = req.nextUrl.searchParams.get('force') === '1';
  const themeRefs = await loadThemeRefs(origin);
  const bookCache = new Map<string, Verse[]>();

  let sent = 0;
  let skipped = 0;
  let deactivated = 0;
  let failed = 0;

  for (const row of rows) {
    const action = forceDispatch
      ? { kind: 'verse' as const }
      : evaluateDispatchAction(row, now);
    if (!action) {
      skipped++;
      continue;
    }

    const excludeRefs = recentBySub.get(row.id);
    const verse = await resolveVerseForThemes(
      origin,
      themeRefs,
      Array.isArray(row.selected_themes) ? row.selected_themes : [],
      bookCache,
      excludeRefs,
    );
    const notification = buildPushNotificationPayload(action, verse);
    const payload = JSON.stringify(notification);
    const verseRef = `${verse.bookCode}:${verse.chapterNumber}:${verse.verseNumber}`;

    try {
      await webpush.sendNotification(row.subscription_json, payload, {
        TTL: 86_400,
        urgency: 'high',
      });
      sent++;
      await sql`
        UPDATE public.push_subscriptions
        SET last_dispatched_at = now()
        WHERE id = ${row.id}::uuid
      `;
      await sql`
        INSERT INTO public.push_notification_history (
          subscription_id, install_id, kind, title, body, verse_ref,
          book_name, chapter_number, verse_number, verse_text
        )
        VALUES (
          ${row.id}::uuid,
          ${row.install_id},
          ${action.kind},
          ${notification.title},
          ${notification.body},
          ${verseRef},
          ${verse.bookName},
          ${verse.chapterNumber},
          ${verse.verseNumber},
          ${verse.text}
        )
      `;
    } catch (err: unknown) {
      failed++;
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        deactivated++;
        await sql`UPDATE public.push_subscriptions SET is_active = false WHERE id = ${row.id}::uuid`;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checked: rows.length,
    sent,
    skipped,
    failed,
    deactivated,
    forced: forceDispatch,
  });
}

export async function POST(req: NextRequest) {
  return handleDispatch(req);
}

export async function GET(req: NextRequest) {
  return handleDispatch(req);
}
