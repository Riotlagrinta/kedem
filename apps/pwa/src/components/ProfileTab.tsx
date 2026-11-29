'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cloud, LogOut, Sparkles, Trash2 } from 'lucide-react';
import { getTraditionLabelFr, type AmbianceMode } from '@kedem/shared';
import {
  getAllUserItems,
  mergeCloudUserItems,
  type HighlightColor,
  type LocalReminderPrefs,
  type LocalUserItem,
} from '@/lib/db';
import {
  deleteAccount,
  getStoredSession,
  saveSession,
  signInWithEmailPassword,
  type AuthSession,
} from '@/lib/auth-client';

interface ProfileTabProps {
  prefs: LocalReminderPrefs;
  onSavePrefs: (next: LocalReminderPrefs) => Promise<void>;
  onOpenOnboarding: () => void;
}

export function ProfileTab({ prefs, onSavePrefs, onOpenOnboarding }: ProfileTabProps) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [cloudReady, setCloudReady] = useState<boolean>(true);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authFeedback, setAuthFeedback] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setSession(getStoredSession());
    void fetch('/api/health')
      .then((r) => r.json())
      .then((d: { database?: string }) => {
        setCloudReady(d.database === 'connected');
      })
      .catch(() => undefined);
  }, []);

  async function handleAuth(mode: 'login' | 'signup') {
    setAuthFeedback('');
    const result = await signInWithEmailPassword(email.trim(), password, mode, displayName.trim() || undefined);
    if (result.error) {
      setAuthFeedback(result.error);
    } else {
      if (result.session) setSession(result.session);
      setPassword('');
      setAuthFeedback(result.message);
    }
  }

  async function handleCloudSync() {
    if (!session) return;
    setSyncing(true);
    setAuthFeedback('');
    try {
      const localItems = await getAllUserItems();
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          items: localItems.map((i) => ({
            itemType: i.itemType,
            verseRef: i.verseRef,
            translationCode: prefs.language === 'fr' ? 'fr_crampon' : 'en_web_ce',
            color: i.color ?? null,
            noteText: i.noteText ?? null,
          })),
        }),
      });
      if (!res.ok) {
        setAuthFeedback('Synchronisation cloud impossible.');
        return;
      }
      const data = (await res.json()) as {
        items: {
          item_type: LocalUserItem['itemType'];
          verse_ref: string;
          color?: HighlightColor | null;
          note_text?: string | null;
          updated_at: string;
        }[];
      };

      const merged: LocalUserItem[] = (data.items ?? []).map((row) => ({
        key: `${row.item_type}:${row.verse_ref}`,
        itemType: row.item_type,
        verseRef: row.verse_ref,
        color: row.color ?? undefined,
        noteText: row.note_text ?? undefined,
        updatedAt: row.updated_at,
      }));
      await mergeCloudUserItems(merged);
      setAuthFeedback(`Synchronisé (${merged.length} élément(s) sauvegardé(s) sur Neon).`);
    } catch {
      setAuthFeedback('Réseau indisponible pour la synchronisation.');
    } finally {
      setSyncing(false);
    }
  }

  async function handleDeleteAccount() {
    if (!session) return;
    const res = await deleteAccount(session.accessToken);
    if (res.ok) {
      setSession(null);
      setAuthFeedback('Compte cloud supprimé définitivement (données locales conservées).');
    } else {
      setAuthFeedback(res.error ?? 'Suppression impossible.');
    }
  }

  return (
    <section aria-label="Profil et réglages">
      <div className="kedem-card">
        <strong style={{ display: 'block', marginBottom: 4 }}>Langue biblique (73 livres)</strong>
        <div className="kedem-pill-row" style={{ marginTop: 8 }}>
          <button
            type="button"
            className={`kedem-btn ${prefs.language === 'fr' ? 'primary' : ''}`}
            onClick={() => void onSavePrefs({ ...prefs, language: 'fr' })}
          >
            Français (néo-Crampon)
          </button>
          <button
            type="button"
            className={`kedem-btn ${prefs.language === 'en' ? 'primary' : ''}`}
            onClick={() => void onSavePrefs({ ...prefs, language: 'en' })}
          >
            English (WEB Catholic)
          </button>
        </div>
      </div>

      <div className="kedem-card">
        <strong style={{ display: 'block', marginBottom: 10 }}>Ambiance lumineuse</strong>
        <div className="kedem-pill-row">
          {(
            [
              ['auto', 'Auto (Système)'],
              ['soleil', 'Soleil d’Orient'],
              ['etoiles', 'Nuit Étoilée'],
            ] as [AmbianceMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              className={`kedem-btn ${prefs.ambiance === mode ? 'primary' : ''}`}
              onClick={() => void onSavePrefs({ ...prefs, ambiance: mode })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="kedem-card">
        <strong style={{ display: 'block', marginBottom: 6 }}>Compte optionnel &amp; Synchro Cloud (Neon)</strong>
        {session ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
              Connecté en tant que <strong>{session.displayName ?? session.email}</strong> ({session.email})
            </p>
            <div className="kedem-pill-row">
              <button type="button" className="kedem-btn primary" disabled={syncing} onClick={handleCloudSync}>
                <Cloud size={15} />
                {syncing ? 'Synchronisation...' : 'Synchroniser favoris & notes'}
              </button>
              <button
                type="button"
                className="kedem-btn"
                onClick={() => {
                  saveSession(null);
                  setSession(null);
                  setAuthFeedback('Déconnecté (données locales conservées).');
                }}
              >
                <LogOut size={15} />
                Déconnexion
              </button>
              <button
                type="button"
                className="kedem-btn"
                onClick={handleDeleteAccount}
                title="Supprimer définitivement le compte cloud"
              >
                <Trash2 size={15} />
                Supprimer le compte
              </button>
            </div>
          </div>
        ) : cloudReady ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Prénom ou pseudo (pour inscription)"
              className="kedem-input"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Adresse e-mail"
              className="kedem-input"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe (8 caractères min.)"
              className="kedem-input"
            />
            <div className="kedem-pill-row">
              <button type="button" className="kedem-btn primary" onClick={() => handleAuth('login')}>
                Se connecter
              </button>
              <button type="button" className="kedem-btn" onClick={() => handleAuth('signup')}>
                Créer un compte
              </button>
            </div>
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
            Mode <strong>Guest-First</strong> actif : tout est stocké localement sur votre appareil.
          </p>
        )}
        {authFeedback && (
          <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--liturgical)' }}>{authFeedback}</p>
        )}
      </div>

      <div className="kedem-card">
        <strong style={{ display: 'block', marginBottom: 6 }}>Mon parcours spirituel</strong>
        <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          {prefs.userName ? `Prénom : ${prefs.userName} • ` : ''}
          Tradition : {getTraditionLabelFr(prefs.christianTradition) ?? 'Catholique'} •{' '}
          {prefs.selectedThemes.length} thème(s) actif(s)
        </p>
        <button type="button" className="kedem-btn" onClick={onOpenOnboarding}>
          <Sparkles size={15} />
          Refaire mon questionnaire spirituel
        </button>
      </div>

      <div className="kedem-card">
        <strong style={{ display: 'block', marginBottom: 6 }}>Sources bibliques &amp; Mentions légales</strong>
        <p style={{ margin: '0 0 10px', fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          Textes FR : <em>Sainte Bible néo-Crampon Libre</em> (© 2022 Fraternité de Tibériade, licence CC BY-SA 4.0). Textes EN : <em>World English Bible Catholic Edition</em> (Domaine public).
        </p>
        <div className="kedem-pill-row">
          <Link href="/confidentialite" className="kedem-btn" style={{ textDecoration: 'none' }}>
            Confidentialité
          </Link>
          <Link href="/conditions" className="kedem-btn" style={{ textDecoration: 'none' }}>
            Conditions &amp; Droits
          </Link>
        </div>
      </div>
    </section>
  );
}
