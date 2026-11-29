import { NextRequest, NextResponse } from 'next/server';
import { getSql, isDatabaseConfigured } from '@/lib/neon';
import { extractBearerClaims } from '@/lib/server-auth';
import { PushSubscribeSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = PushSubscribeSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Paramètres d’abonnement invalides', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        mode: 'local_only',
        message: 'DATABASE_URL absent : préférences conservées en local uniquement.',
      },
      { status: 202 },
    );
  }

  const data = parsed.data;
  const claims = extractBearerClaims(req.headers.get('authorization'));

  try {
    const sql = getSql();
    await sql`
      INSERT INTO public.push_subscriptions (
        user_id, install_id, platform, endpoint, subscription_json,
        verse_frequency, window_start, window_end, selected_themes, prayer_schedules_json,
        timezone, is_active, updated_at
      )
      VALUES (
        ${claims?.sub ?? null}::uuid,
        ${data.installId},
        ${data.platform},
        ${data.subscription.endpoint},
        ${JSON.stringify(data.subscription)}::jsonb,
        ${data.verseFrequency},
        ${data.windowStart}::time,
        ${data.windowEnd}::time,
        ${data.selectedThemes},
        ${JSON.stringify(data.prayerSchedules)}::jsonb,
        ${data.timezone},
        ${data.verseFrequency > 0 || data.prayerSchedules.length > 0},
        now()
      )
      ON CONFLICT (endpoint)
      DO UPDATE SET
        user_id = COALESCE(EXCLUDED.user_id, public.push_subscriptions.user_id),
        install_id = EXCLUDED.install_id,
        platform = EXCLUDED.platform,
        subscription_json = EXCLUDED.subscription_json,
        verse_frequency = EXCLUDED.verse_frequency,
        window_start = EXCLUDED.window_start,
        window_end = EXCLUDED.window_end,
        selected_themes = EXCLUDED.selected_themes,
        prayer_schedules_json = EXCLUDED.prayer_schedules_json,
        timezone = EXCLUDED.timezone,
        is_active = EXCLUDED.is_active,
        updated_at = now()
    `;
    return NextResponse.json({ ok: true, mode: 'stored_cloud' }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Échec de persistance Neon' }, { status: 502 });
  }
}
