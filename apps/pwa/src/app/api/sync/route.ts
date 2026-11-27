import { NextRequest, NextResponse } from 'next/server';
import { SyncItemsSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }
  const token = authHeader.slice('Bearer '.length);

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 });
  }

  const parsed = SyncItemsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données de synchronisation invalides', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 503 });
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) {
    return NextResponse.json({ error: 'Session invalide' }, { status: 401 });
  }
  const user = (await userRes.json()) as { id: string };

  if (parsed.data.items.length > 0) {
    const rows = parsed.data.items.map((item) => ({
      user_id: user.id,
      item_type: item.itemType,
      translation_code: item.translationCode,
      verse_ref: item.verseRef,
      color: item.color ?? null,
      note_text: item.noteText ?? null,
      updated_at: new Date().toISOString(),
    }));

    const upsertRes = await fetch(
      `${supabaseUrl}/rest/v1/user_sync_items?on_conflict=user_id,item_type,verse_ref`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify(rows),
      },
    );

    if (!upsertRes.ok) {
      return NextResponse.json({ error: 'Échec synchronisation cloud' }, { status: 502 });
    }
  }

  const fetchRes = await fetch(
    `${supabaseUrl}/rest/v1/user_sync_items?user_id=eq.${user.id}&select=item_type,verse_ref,color,note_text,updated_at`,
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!fetchRes.ok) {
    return NextResponse.json({ error: 'Échec lecture cloud' }, { status: 502 });
  }

  const cloudItems = await fetchRes.json();
  return NextResponse.json({ ok: true, items: cloudItems });
}
