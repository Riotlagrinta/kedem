'use client';

import { useCallback, useEffect, useState } from 'react';
import { Clock, Image as ImageIcon, RefreshCw, Sparkles } from 'lucide-react';
import {
  loadNotificationHistory24h,
  type ReceivedNotificationItem,
} from '@/lib/db';

interface Received24hSectionProps {
  installId: string;
  onShareStatus: (payload: { text: string; ref: string }) => void;
  title?: string;
}

function formatRelativeFr(isoDate: string): { relative: string; remainingHours: number; clock: string } {
  const sentMs = Date.parse(isoDate);
  if (!Number.isFinite(sentMs)) {
    return { relative: 'Récent', remainingHours: 24, clock: '' };
  }
  const diffMin = Math.max(0, Math.round((Date.now() - sentMs) / 60_000));
  const remainingHours = Math.max(1, Math.ceil((24 * 60 - diffMin) / 60));
  const clock = new Date(sentMs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  if (diffMin < 1) return { relative: 'À l’instant', remainingHours, clock };
  if (diffMin < 60) return { relative: `Il y a ${diffMin} min`, remainingHours, clock };
  const hours = Math.floor(diffMin / 60);
  return { relative: `Il y a ${hours} h`, remainingHours, clock };
}

function extractSharePayload(item: ReceivedNotificationItem): { text: string; ref: string } {
  const text = (item.verseText && item.verseText.trim()) || item.body.trim();
  const hasStructuredRef =
    item.bookName && item.chapterNumber != null && item.verseNumber != null;
  const cleanTitleRef = item.title
    .replace(/^Kédem\s*[•—-]\s*/i, '')
    .trim();
  const ref = hasStructuredRef
    ? `${item.bookName} ${item.chapterNumber}, ${item.verseNumber}`
    : cleanTitleRef || 'Parole du jour';
  return { text, ref };
}

export function Received24hSection({
  installId,
  onShareStatus,
  title = 'Reçus ces dernières 24h',
}: Received24hSectionProps) {
  const [items, setItems] = useState<ReceivedNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const list = await loadNotificationHistory24h(installId);
      setItems(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [installId]);

  useEffect(() => {
    void refresh();

    const onFocusOrVisible = () => {
      if (document.visibilityState !== 'hidden') {
        void refresh();
      }
    };
    const onLocalPushUpdated = () => {
      void refresh();
    };
    const onSwMessage = (event: MessageEvent) => {
      if (event.data && typeof event.data === 'object' && event.data.type === 'KEDEM_PUSH_RECEIVED') {
        void refresh();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('kedem-push-updated', onLocalPushUpdated);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('kedem-push-updated', onLocalPushUpdated);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [refresh]);

  return (
    <article className="kedem-card" aria-label={title}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={17} color="var(--accent)" />
          <div>
            <strong style={{ display: 'block', fontSize: '0.96rem' }}>{title}</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
              Conservés 24h pour publication en statut WhatsApp
            </span>
          </div>
        </div>
        <button
          type="button"
          className="kedem-btn"
          onClick={() => void refresh()}
          disabled={refreshing}
          aria-label="Actualiser les versets reçus"
          style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
        >
          <RefreshCw size={14} />
          {refreshing ? '…' : 'Actualiser'}
        </button>
      </div>

      {loading ? (
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          Chargement des notifications récentes…
        </p>
      ) : items.length === 0 ? (
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
          Aucun verset reçu dans les dernières 24 heures. Dès qu’une notification arrive (ou après un test),
          elle apparaîtra ici avec le bouton « Mettre en statut ».
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((item) => {
            const meta = formatRelativeFr(item.sentAt);
            const sharePayload = extractSharePayload(item);
            return (
              <div
                key={item.id}
                style={{
                  padding: '12px',
                  borderRadius: 14,
                  background: 'var(--surface-soft, rgba(255,255,255,0.04))',
                  border: '1px solid var(--border, rgba(255,255,255,0.1))',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent)' }}>
                    {sharePayload.ref}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.72rem',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <Clock size={12} />
                    {meta.relative} ({meta.clock}) • {meta.remainingHours}h restantes
                  </span>
                </div>

                <p className="kedem-serif" style={{ margin: '0 0 10px', fontSize: '0.96rem', lineHeight: 1.55 }}>
                  « {sharePayload.text} »
                </p>

                <button
                  type="button"
                  className="kedem-btn primary"
                  onClick={() => onShareStatus(sharePayload)}
                  style={{ minHeight: 36, padding: '0 12px', fontSize: '0.8rem' }}
                >
                  <ImageIcon size={15} />
                  Mettre en statut
                </button>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
