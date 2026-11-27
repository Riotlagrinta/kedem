import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import webpush, { type PushSubscription } from 'web-push';
import { STARTER_VERSES } from '@/lib/starter-verses';

interface StoredSubscriptionRow {
  id: string;
  endpoint: string;
  subscription_json: PushSubscription;
  verse_frequency: number;
  window_start: string;
  window_end: string;
  timezone: string;
}

function verifyBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const provided = Buffer.from(authHeader.slice('Bearer '.length));
  const expected = Buffer.from(expectedSecret);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

function isWithinUserWindow(timezone: string, windowStart: string, windowEnd: string): boolean {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const hhmm = formatter.format(new Date());
    const start = windowStart.slice(0, 5);
    const end = windowEnd.slice(0, 5);
    if (start <= end) {
      return hhmm >= start && hhmm <= end;
    }
    return hhmm >= start || hhmm <= end;
  } catch {
    return true;
  }
}

export async function POST(req: NextRequest) {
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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Configuration Supabase serveur manquante' }, { status: 503 });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const listRes = await fetch(
    `${supabaseUrl}/rest/v1/push_subscriptions?is_active=eq.true&verse_frequency=gt.0&select=id,endpoint,subscription_json,verse_frequency,window_start,window_end,timezone`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    },
  );

  if (!listRes.ok) {
    return NextResponse.json({ error: 'Lecture abonnements impossible' }, { status: 502 });
  }

  const rows = (await listRes.json()) as StoredSubscriptionRow[];
  const verse = STARTER_VERSES[Math.floor(Math.random() * STARTER_VERSES.length)];
  const payload = JSON.stringify({
    title: `Kédem — ${verse.bookName} ${verse.chapterNumber}, ${verse.verseNumber}`,
    body: verse.text,
    url: '/',
  });

  let sent = 0;
  let deactivated = 0;

  for (const row of rows) {
    if (!isWithinUserWindow(row.timezone, row.window_start, row.window_end)) {
      continue;
    }
    try {
      await webpush.sendNotification(row.subscription_json, payload);
      sent++;
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        deactivated++;
        await fetch(`${supabaseUrl}/rest/v1/push_subscriptions?id=eq.${row.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({ is_active: false }),
        });
      }
    }
  }

  return NextResponse.json({ ok: true, checked: rows.length, sent, deactivated });
}
