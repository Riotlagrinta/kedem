import { NextRequest, NextResponse } from 'next/server';
import { getSql } from '@/lib/neon';
import { extractBearerClaims, isAuthConfigured } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: 'Auth non configurée' }, { status: 503 });
  }
  const claims = extractBearerClaims(req.headers.get('authorization'));
  if (!claims) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const sql = getSql();
  const rows = (await sql`
    SELECT id, email, display_name, preferred_lang, liturgy_view_mode, role
    FROM public.users
    WHERE id = ${claims.sub}::uuid
    LIMIT 1
  `) as {
    id: string;
    email: string;
    display_name: string;
    preferred_lang: string;
    liturgy_view_mode: string;
    role: string;
  }[];

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 });
  }

  const user = rows[0];
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      preferredLang: user.preferred_lang,
      liturgyViewMode: user.liturgy_view_mode,
      role: user.role,
    },
  });
}

export async function DELETE(req: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: 'Auth non configurée' }, { status: 503 });
  }
  const claims = extractBearerClaims(req.headers.get('authorization'));
  if (!claims) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const sql = getSql();
  await sql`DELETE FROM public.users WHERE id = ${claims.sub}::uuid`;
  return NextResponse.json({ ok: true });
}
