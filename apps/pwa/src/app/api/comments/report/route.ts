import { NextRequest, NextResponse } from 'next/server';
import { getSql } from '@/lib/neon';
import { extractBearerClaims, isAuthConfigured } from '@/lib/server-auth';
import { CommentReportSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: 'Base Neon non configurée' }, { status: 503 });
  }

  const claims = extractBearerClaims(req.headers.get('authorization'));
  if (!claims) {
    return NextResponse.json({ error: 'Connexion requise pour signaler' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 });
  }

  const parsed = CommentReportSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Motif de signalement invalide', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const sql = getSql();
    await sql`
      INSERT INTO public.comment_reports (comment_id, reporter_id, reason)
      VALUES (${parsed.data.commentId}::uuid, ${claims.sub}::uuid, ${parsed.data.reason})
      ON CONFLICT (comment_id, reporter_id) DO NOTHING
    `;
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Signalement impossible' }, { status: 400 });
  }
}
