export interface AuthSession {
  accessToken: string;
  userId: string;
  email: string;
}

const SESSION_KEY = 'kedem_supabase_session';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (parsed.accessToken && parsed.userId && parsed.email) {
      return parsed as AuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  if (typeof window === 'undefined') return;
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);
  } else {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
  mode: 'login' | 'signup',
): Promise<{ session?: AuthSession; message: string; error?: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { message: '', error: 'Supabase non configuré sur cet environnement.' };
  }

  const endpoint =
    mode === 'login' ? `${url}/auth/v1/token?grant_type=password` : `${url}/auth/v1/signup`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
    },
    body: JSON.stringify({ email, password }),
  });

  const data = (await res.json()) as {
    access_token?: string;
    user?: { id?: string; email?: string };
    error_description?: string;
    msg?: string;
  };

  if (!res.ok) {
    return {
      message: '',
      error: data.error_description ?? data.msg ?? 'Échec d’authentification.',
    };
  }

  if (data.access_token && data.user?.id && data.user?.email) {
    const session: AuthSession = {
      accessToken: data.access_token,
      userId: data.user.id,
      email: data.user.email,
    };
    saveSession(session);
    return { session, message: 'Connecté avec succès.' };
  }

  return {
    message: 'Compte créé : vérifiez votre boîte mail pour confirmer l’adresse.',
  };
}
