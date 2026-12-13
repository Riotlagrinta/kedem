import { NextRequest, NextResponse } from 'next/server';
import { getSql, isDatabaseConfigured } from '@/lib/neon';

export const dynamic = 'force-dynamic';

/**
 * Retourne les notifications (versets & prières) envoyées à cet appareil
 * au cours des dernières 24 heures pour partage en statut WhatsApp / réseaux.
 */
export async function GET(req: NextRequest) {
  const installId = req.nextUrl.searchParams.get('installId')?.trim() ?? '';
  if (installId.length < 8 || installId.length > 128) {
    return NextResponse.json({ error: 'installId invalide' }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ items: [], configured: false }, { status: 200 });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT
        id,
        kind,
        title,
        body,
        verse_ref,
        book_name,
        chapter_number,
        verse_number,
        verse_text,
        sent_at
      FROM public.push_notification_history
      WHERE install_id = ${installId}
        AND sent_at >= now() - interval '24 hours'
      ORDER BY sent_at DESC
      LIMIT 40
    `;
    return NextResponse.json({ items: rows, configured: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Erreur de lecture historique Neon' }, { status: 502 });
  }
}
