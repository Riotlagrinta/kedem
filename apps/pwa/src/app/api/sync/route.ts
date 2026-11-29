import { NextRequest, NextResponse } from 'next/server';
import { getSql } from '@/lib/neon';
import { extractBearerClaims, isAuthConfigured } from '@/lib/server-auth';
import { SyncItemsSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: 'Base Neon non configurée' }, { status: 503 });
  }

  const claims = extractBearerClaims(req.headers.get('authorization'));
  if (!claims) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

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

  try {
    const sql = getSql();
    for (const item of parsed.data.items) {
      await sql`
        INSERT INTO public.user_sync_items (user_id, item_type, translation_code, verse_ref, color, note_text, updated_at)
        VALUES (
          ${claims.sub}::uuid,
          ${item.itemType},
          ${item.translationCode},
          ${item.verseRef},
          ${item.color ?? null},
          ${item.noteText ?? null},
          now()
        )
        ON CONFLICT (user_id, item_type, verse_ref)
        DO UPDATE SET
          translation_code = EXCLUDED.translation_code,
          color = EXCLUDED.color,
          note_text = EXCLUDED.note_text,
          updated_at = now()
      `;
    }

    const items = await sql`
      SELECT item_type, verse_ref, color, note_text, updated_at
      FROM public.user_sync_items
      WHERE user_id = ${claims.sub}::uuid
      ORDER BY updated_at DESC
    `;

    return NextResponse.json({ ok: true, items });
  } catch {
    return NextResponse.json({ error: 'Échec synchronisation Neon' }, { status: 502 });
  }
}
