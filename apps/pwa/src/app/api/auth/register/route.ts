import { NextRequest, NextResponse } from 'next/server';
import { getSql } from '@/lib/neon';
import { hashPassword, isAuthConfigured, signSessionToken } from '@/lib/server-auth';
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Identifiants invalides' },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const displayName = parsed.data.displayName?.trim() || email.split('@')[0].slice(0, 40) || 'Pèlerin';
  const passwordHash = hashPassword(parsed.data.password);

  try {
    const sql = getSql();
    const rows = (await sql`
      INSERT INTO public.users (email, password_hash, display_name)
      VALUES (${email}, ${passwordHash}, ${displayName})
      ON CONFLICT (email) DO NOTHING
      RETURNING id, email, display_name, role
    `) as { id: string; email: string; display_name: string; role: 'user' | 'admin' }[];

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Un compte existe déjà avec cette adresse e-mail' }, { status: 409 });
    }

    const user = rows[0];
    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });

    return NextResponse.json(
      {
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          role: user.role,
        },
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: 'Erreur lors de la création du compte' }, { status: 500 });
  }
}
