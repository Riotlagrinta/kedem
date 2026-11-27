import { NextRequest, NextResponse } from 'next/server';
import { CommentReportSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Connexion requise pour signaler' }, { status: 401 });
  }
  const token = authHeader.slice('Bearer '.length);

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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 503 });
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) {
    return NextResponse.json({ error: 'Session expirée ou invalide' }, { status: 401 });
  }
  const user = (await userRes.json()) as { id: string };

  const insertRes = await fetch(`${supabaseUrl}/rest/v1/comment_reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      comment_id: parsed.data.commentId,
      reporter_id: user.id,
      reason: parsed.data.reason,
    }),
  });

  if (!insertRes.ok) {
    return NextResponse.json({ error: 'Signalement déjà enregistré ou impossible' }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
