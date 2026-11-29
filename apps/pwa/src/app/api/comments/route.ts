import { NextRequest, NextResponse } from 'next/server';
import { getSql, isDatabaseConfigured } from '@/lib/neon';
import { extractBearerClaims, isAuthConfigured } from '@/lib/server-auth';
import { DailyCommentSchema } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const dateParam = req.nextUrl.searchParams.get('date') ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return NextResponse.json({ error: 'Format de date invalide' }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ comments: [], configured: false });
  }

  try {
    const sql = getSql();
    const comments = await sql`
      SELECT c.id, c.liturgy_date::text AS liturgy_date, c.content, c.created_at, u.display_name AS author_name
      FROM public.daily_comments c
      JOIN public.users u ON u.id = c.user_id
      WHERE c.liturgy_date = ${dateParam}::date
        AND c.status = 'visible'
      ORDER BY c.created_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ comments, configured: true });
  } catch {
    return NextResponse.json({ error: 'Erreur lecture commentaires' }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: 'Base Neon non configurée' }, { status: 503 });
  }

  const claims = extractBearerClaims(req.headers.get('authorization'));
  if (!claims) {
    return NextResponse.json({ error: 'Connexion requise pour commenter' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 });
  }

  const parsed = DailyCommentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Commentaire invalide', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  if (parsed.data.liturgyDate !== todayIso) {
    return NextResponse.json(
      { error: 'Les commentaires sont limités à la liturgie du jour même' },
      { status: 403 },
    );
  }

  try {
    const sql = getSql();
    const rows = (await sql`
      INSERT INTO public.daily_comments (liturgy_date, user_id, content, status)
      VALUES (${parsed.data.liturgyDate}::date, ${claims.sub}::uuid, ${parsed.data.content}, 'visible')
      RETURNING id, liturgy_date::text AS liturgy_date, content, created_at
    `) as { id: string; liturgy_date: string; content: string; created_at: string }[];

    const userRows = (await sql`
      SELECT display_name FROM public.users WHERE id = ${claims.sub}::uuid LIMIT 1
    `) as { display_name: string }[];

    return NextResponse.json(
      {
        comment: rows[0]
          ? { ...rows[0], author_name: userRows[0]?.display_name ?? 'Pèlerin' }
          : null,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: 'Impossible de publier ce commentaire' }, { status: 500 });
  }
}
