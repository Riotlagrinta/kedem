import { NextRequest, NextResponse } from 'next/server';
import { DailyCommentSchema } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const dateParam = req.nextUrl.searchParams.get('date') ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return NextResponse.json({ error: 'Format de date invalide' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ comments: [], configured: false });
  }

  const res = await fetch(
    `${supabaseUrl}/rest/v1/daily_comments?liturgy_date=eq.${dateParam}&status=eq.visible&select=id,liturgy_date,content,created_at,user_id&order=created_at.desc&limit=50`,
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      cache: 'no-store',
    },
  );

  if (!res.ok) {
    return NextResponse.json({ error: 'Erreur lecture commentaires' }, { status: 502 });
  }

  const comments = await res.json();
  return NextResponse.json({ comments, configured: true });
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Connexion requise pour commenter' }, { status: 401 });
  }
  const token = authHeader.slice('Bearer '.length);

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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 503 });
  }

  // Vérifier l'utilisateur réel auprès de Supabase Auth
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) {
    return NextResponse.json({ error: 'Session expirée ou invalide' }, { status: 401 });
  }
  const user = (await userRes.json()) as { id: string };

  const insertRes = await fetch(`${supabaseUrl}/rest/v1/daily_comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      liturgy_date: parsed.data.liturgyDate,
      user_id: user.id,
      content: parsed.data.content,
      status: 'visible',
    }),
  });

  if (!insertRes.ok) {
    return NextResponse.json(
      { error: 'Publication refusée (commentaires limités au jour même)' },
      { status: 403 },
    );
  }

  const created = await insertRes.json();
  return NextResponse.json({ comment: created[0] ?? null }, { status: 201 });
}
