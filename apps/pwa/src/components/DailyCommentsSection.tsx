'use client';

import { useEffect, useState } from 'react';
import { Flag, MessageSquare, Send } from 'lucide-react';
import { getStoredSession } from '@/lib/auth-client';

interface DailyCommentRow {
  id: string;
  liturgy_date: string;
  content: string;
  created_at: string;
  author_name?: string;
}

interface DailyCommentsSectionProps {
  liturgyDate: string;
}

export function DailyCommentsSection({ liturgyDate }: DailyCommentsSectionProps) {
  const [comments, setComments] = useState<DailyCommentRow[]>([]);
  const [configured, setConfigured] = useState(true);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/comments?date=${encodeURIComponent(liturgyDate)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { comments: DailyCommentRow[]; configured: boolean };
        if (active) {
          setComments(data.comments ?? []);
          setConfigured(data.configured);
        }
      } catch {
        // Hors-ligne : section silencieusement désactivée
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [liturgyDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback('');
    const session = getStoredSession();
    if (!session) {
      setFeedback('Connectez-vous dans l’onglet Profil pour publier un partage.');
      return;
    }
    if (draft.trim().length < 2) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({ liturgyDate, content: draft.trim() }),
      });
      const data = (await res.json()) as { comment?: DailyCommentRow; error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? 'Publication impossible.');
      } else if (data.comment) {
        setComments((prev) => [data.comment!, ...prev]);
        setDraft('');
        setFeedback('Partage publié.');
      }
    } catch {
      setFeedback('Réseau indisponible.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReport(commentId: string) {
    setFeedback('');
    const session = getStoredSession();
    if (!session) {
      setFeedback('Connectez-vous dans Profil pour signaler un contenu.');
      return;
    }

    try {
      const res = await fetch('/api/comments/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({ commentId, reason: 'Contenu inapproprié signalé par un membre' }),
      });
      setFeedback(
        res.ok
          ? 'Merci : le commentaire a été signalé à la modération.'
          : 'Signalement déjà transmis ou impossible.',
      );
    } catch {
      setFeedback('Réseau indisponible.');
    }
  }

  return (
    <div className="kedem-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <MessageSquare size={16} color="var(--accent)" />
        <strong style={{ fontSize: '0.92rem' }}>Méditation communautaire du jour</strong>
      </div>

      {!configured ? (
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          Mode hors-ligne / Guest actif. La base cloud Neon n’est pas encore connectée sur cet environnement.
        </p>
      ) : (
        <>
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1000}
              placeholder="Partager une intention ou méditation du jour..."
              className="kedem-input"
            />
            <button type="submit" disabled={submitting} className="kedem-btn primary" aria-label="Publier">
              <Send size={15} />
            </button>
          </form>

          {comments.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Aucun partage publié aujourd’hui pour le moment.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {comments.map((c) => (
                <div
                  key={c.id}
                  style={{
                    paddingTop: 8,
                    borderTop: '1px solid var(--card-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    alignItems: 'flex-start',
                  }}
                >
                  <div>
                    {c.author_name && (
                      <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--liturgical)', marginBottom: 2 }}>
                        {c.author_name}
                      </div>
                    )}
                    <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>{c.content}</p>
                  </div>
                  <button
                    type="button"
                    className="kedem-btn"
                    style={{ minHeight: 34, padding: '0 10px', fontSize: '0.74rem', flexShrink: 0 }}
                    onClick={() => handleReport(c.id)}
                    title="Signaler ce commentaire"
                  >
                    <Flag size={13} />
                    Signaler
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {feedback && (
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--liturgical)' }}>{feedback}</p>
      )}
    </div>
  );
}
