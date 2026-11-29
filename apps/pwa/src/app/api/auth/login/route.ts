import { NextRequest, NextResponse } from 'next/server';
import { getSql } from '@/lib/neon';
import { isAuthConfigured, signSessionToken, verifyPassword } from '@/lib/server-auth';
import { AuthCredentialsSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: 'Base Neon ou AUTH_SECRET non configuré' }, { status: 503 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = AuthCredentialsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'E-mail ou mot de passe invalide' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const sql = getSql();
    const rows = (await sql`
      SELECT id, email, password_hash, display_name, role
      FROM public.users
      WHERE email = ${email}
      LIMIT 1
    `) as {
      id: string;
      email: string;
      password_hash: string;
      display_name: string;
      role: 'user' | 'admin';
    }[];

    const user = rows[0];
    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({ error: 'E-mail ou mot de passe incorrect' }, { status: 401 });
    }

    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur lors de la connexion' }, { status: 500 });
  }
}
