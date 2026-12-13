'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Smartphone } from 'lucide-react';
import { SPIRITUAL_THEMES, type ThemeId } from '@kedem/shared';
import { saveLocalNotificationItem, type LocalReminderPrefs } from '@/lib/db';
import {
  getClientPushCapability,
  syncPushPreferencesIfSubscribed,
  urlBase64ToUint8Array,
  type PushCapabilityReport,
} from '@/lib/push-client';
import { STARTER_VERSES } from '@/lib/starter-verses';
import { Received24hSection } from './Received24hSection';
import { ShareCardModal } from './ShareCardModal';

interface RemindersTabProps {
  prefs: LocalReminderPrefs;
  onSavePrefs: (next: LocalReminderPrefs) => Promise<void>;
}

export function RemindersTab({ prefs, onSavePrefs }: RemindersTabProps) {
  const [pushInfo, setPushInfo] = useState<PushCapabilityReport | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [pushMessage, setPushMessage] = useState<string>('');
  const [shareModalData, setShareModalData] = useState<{ text: string; ref: string } | null>(null);

  useEffect(() => {
    setPushInfo(getClientPushCapability());
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready
        .then((reg) => reg.pushManager?.getSubscription())
        .then((sub) => setIsSubscribed(Boolean(sub)))
        .catch(() => undefined);
    }
  }, []);

  function updateFreq(delta: number) {
    const nextFreq = Math.min(12, Math.max(0, prefs.verseFrequency + delta));
    void onSavePrefs({ ...prefs, verseFrequency: nextFreq });
  }

  function toggleTheme(id: ThemeId) {
    const exists = prefs.selectedThemes.includes(id);
    const nextThemes = exists
      ? prefs.selectedThemes.filter((t) => t !== id)
      : [...prefs.selectedThemes, id];
    void onSavePrefs({ ...prefs, selectedThemes: nextThemes });
  }

  function togglePrayer(key: keyof LocalReminderPrefs['prayerPresets']) {
    void onSavePrefs({
      ...prefs,
      prayerPresets: {
        ...prefs.prayerPresets,
        [key]: !prefs.prayerPresets[key],
      },
    });
  }

  async function handleEnablePush() {
    setPushMessage('');
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      setPushMessage('Préférences sauvées localement. Ajoutez NEXT_PUBLIC_VAPID_PUBLIC_KEY pour activer le Web Push.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setPushInfo(getClientPushCapability());
      if (permission !== 'granted') {
        setPushMessage('Autorisation de notification refusée.');
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        }));
      const ok = await syncPushPreferencesIfSubscribed(prefs, subscription);
      if (ok) {
        setIsSubscribed(true);
        setPushMessage('Notifications Web Push activées : vos versets et prières apparaîtront sur l’écran verrouillé.');
      } else {
        setPushMessage('Impossible d’enregistrer l’abonnement côté serveur.');
      }
    } catch {
      setPushMessage('Erreur lors de l’activation Web Push.');
    }
  }

  async function handleTestLocalNotification() {
    try {
      if (Notification.permission !== 'granted') {
        setPushMessage('Activez d’abord les rappels Web Push.');
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const sample = STARTER_VERSES[Math.floor(Math.random() * STARTER_VERSES.length)] ?? STARTER_VERSES[0];
      const title = `Kédem • ${sample.bookName} ${sample.chapterNumber}, ${sample.verseNumber}`;
      await registration.showNotification(title, {
        body: sample.text,
        icon: '/icon-192.png',
        data: { url: '/app' },
      });
      await saveLocalNotificationItem({
        id: `local-${Date.now()}`,
        kind: 'verse',
        title,
        body: sample.text,
        verseRef: `${sample.bookCode} ${sample.chapterNumber}:${sample.verseNumber}`,
        bookName: sample.bookName,
        chapterNumber: sample.chapterNumber,
        verseNumber: sample.verseNumber,
        verseText: sample.text,
        sentAt: new Date().toISOString(),
      });
      window.dispatchEvent(new Event('kedem-push-updated'));
      setPushMessage('Notification de test envoyée et enregistrée (24h).');
    } catch {
      setPushMessage('Impossible d’afficher la notification de test.');
    }
  }

  return (
    <section aria-label="Versets et rappels de prière">
      <Received24hSection
        installId={prefs.installId}
        onShareStatus={(payload) => setShareModalData(payload)}
      />

      <div className="kedem-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <strong style={{ display: 'block' }}>Versets quotidiens</strong>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              {prefs.verseFrequency === 8
                ? 'Toutes les 2h env. (plage active)'
                : prefs.verseFrequency === 0
                  ? 'Désactivés'
                  : 'Plage horaire active (max 12/j)'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="kedem-btn" onClick={() => updateFreq(-1)} aria-label="Diminuer">
              −
            </button>
            <strong style={{ minWidth: 42, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
              {prefs.verseFrequency}/j
            </strong>
            <button type="button" className="kedem-btn" onClick={() => updateFreq(1)} aria-label="Augmenter">
              +
            </button>
          </div>
        </div>

        <div className="kedem-pill-row" style={{ marginBottom: 12 }}>
          {[
            { freq: 3, label: '3/j (Équilibré)' },
            { freq: 8, label: 'Toutes les 2h (8/j)' },
            { freq: 12, label: '12/j (Max)' },
          ].map((preset) => (
            <button
              key={preset.freq}
              type="button"
              className={`kedem-btn ${prefs.verseFrequency === preset.freq ? 'active' : ''}`}
              style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
              onClick={() => void onSavePrefs({ ...prefs, verseFrequency: preset.freq })}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            Début
            <input
              type="time"
              value={prefs.windowStart}
              onChange={(e) => void onSavePrefs({ ...prefs, windowStart: e.target.value })}
              className="kedem-input"
              style={{ marginTop: 4 }}
            />
          </label>
          <label style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            Fin
            <input
              type="time"
              value={prefs.windowEnd}
              onChange={(e) => void onSavePrefs({ ...prefs, windowEnd: e.target.value })}
              className="kedem-input"
              style={{ marginTop: 4 }}
            />
          </label>
        </div>

        <p style={{ margin: '0 0 8px', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
          Thèmes choisis ({prefs.selectedThemes.length}/12) :
        </p>
        <div className="kedem-pill-row">
          {SPIRITUAL_THEMES.map((theme) => {
            const active = prefs.selectedThemes.includes(theme.id);
            return (
              <button
                key={theme.id}
                type="button"
                className={`kedem-btn ${active ? 'active' : ''}`}
                style={{ fontSize: '0.78rem', minHeight: 38, padding: '0 12px' }}
                onClick={() => toggleTheme(theme.id)}
              >
                {theme.labelFr}
              </button>
            );
          })}
        </div>
      </div>

      <div className="kedem-card">
        <strong style={{ display: 'block', marginBottom: 10 }}>Rappels de prière</strong>
        <div className="kedem-pill-row" style={{ marginBottom: 12 }}>
          {(
            [
              ['morning', 'Matin (06:00)'],
              ['angelus12', 'Angélus (12:00)'],
              ['angelus18', 'Angélus (18:00)'],
              ['evening', 'Soir (21:00)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`kedem-btn ${prefs.prayerPresets[key] ? 'active' : ''}`}
              onClick={() => togglePrayer(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`kedem-btn ${prefs.customPrayerEnabled ? 'active' : ''}`}
            onClick={() =>
              void onSavePrefs({ ...prefs, customPrayerEnabled: !prefs.customPrayerEnabled })
            }
          >
            Rappel personnalisé
          </button>
          <input
            type="time"
            aria-label="Heure du rappel personnalisé"
            value={prefs.customPrayerTime}
            onChange={(e) => void onSavePrefs({ ...prefs, customPrayerTime: e.target.value })}
            className="kedem-input"
            style={{ width: 130 }}
          />
        </div>
      </div>

      <div className="kedem-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Smartphone size={18} color="var(--accent)" />
          <strong>Notifications sur cet appareil</strong>
        </div>

        {pushInfo?.status === 'needs_install_ios' && (
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
            Sur iPhone/iPad (iOS 16.4+), touchez le bouton <strong>Partager</strong> de Safari puis{' '}
            <strong>« Sur l’écran d’accueil »</strong> pour activer les notifications Web Push.
          </p>
        )}

        {pushInfo?.status === 'unsupported_ios_version' && (
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--liturgical)', lineHeight: 1.55 }}>
            iOS {pushInfo.iosMajorMinor} détecté : Apple active les notifications PWA Web Push uniquement à partir d’iOS 16.4.
          </p>
        )}

        {(pushInfo?.status === 'supported' || pushInfo?.status === 'unsupported_browser') && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="kedem-btn primary" onClick={handleEnablePush}>
              {isSubscribed ? <CheckCircle2 size={16} /> : <Bell size={16} />}
              {isSubscribed ? 'Notifications Web Push actives' : 'Activer les rappels Web Push'}
            </button>
            {isSubscribed && (
              <button type="button" className="kedem-btn" onClick={handleTestLocalNotification}>
                Tester maintenant
              </button>
            )}
          </div>
        )}

        {pushInfo?.status === 'permission_denied' && (
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--liturgical)' }}>
            Notifications bloquées dans les réglages du navigateur.
          </p>
        )}

        {pushMessage && (
          <p style={{ margin: '10px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{pushMessage}</p>
        )}
      </div>

      {shareModalData && (
        <ShareCardModal
          verseText={shareModalData.text}
          referenceLabel={shareModalData.ref}
          onClose={() => setShareModalData(null)}
        />
      )}
    </section>
  );
}
