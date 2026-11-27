import { NextRequest, NextResponse } from 'next/server';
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

  const data = parsed.data;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      {
        ok: true,
        mode: 'local_only',
        message: 'Variables Supabase absentes : préférences conservées en local uniquement.',
      },
      { status: 202 },
    );
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/push_subscriptions?on_conflict=endpoint`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      install_id: data.installId,
      platform: data.platform,
      endpoint: data.subscription.endpoint,
      subscription_json: data.subscription,
      verse_frequency: data.verseFrequency,
      window_start: data.windowStart,
      window_end: data.windowEnd,
      selected_themes: data.selectedThemes,
      timezone: data.timezone,
      is_active: data.verseFrequency > 0,
      updated_at: new Date().toISOString(),
    }),
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: 'Échec de persistance Supabase', status: response.status },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, mode: 'stored_cloud' }, { status: 200 });
}
