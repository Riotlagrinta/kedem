export interface AuthSession {
  accessToken: string;
  userId: string;
  email: string;
  displayName?: string;
}

const SESSION_KEY = 'kedem_auth_session';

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
  displayName?: string,
): Promise<{ session?: AuthSession; message: string; error?: string }> {
  const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName }),
    });

    const data = (await res.json()) as {
      token?: string;
      user?: { id: string; email: string; displayName?: string };
      error?: string;
    };

    if (!res.ok || !data.token || !data.user) {
      return {
        message: '',
        error: data.error ?? 'Échec d’authentification.',
      };
    }

    const session: AuthSession = {
      accessToken: data.token,
      userId: data.user.id,
      email: data.user.email,
      displayName: data.user.displayName,
    };
    saveSession(session);
    return {
      session,
      message: mode === 'login' ? 'Connecté avec succès.' : 'Compte créé et connecté.',
    };
  } catch {
    return { message: '', error: 'Réseau indisponible.' };
  }
}

export async function deleteAccount(accessToken: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      return { ok: false, error: data.error ?? 'Suppression impossible.' };
    }
    saveSession(null);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Réseau indisponible.' };
  }
}
