'use client';

import { useEffect, useState } from 'react';
import { Bell, BookOpen, Sun, User } from 'lucide-react';
import { getLiturgicalDay, type LiturgicalDay } from '@kedem/shared';
import {
  createDefaultPrefs,
  ensureStarterVerses,
  loadReminderPrefs,
  saveReminderPrefs,
  type LocalReminderPrefs,
} from '@/lib/db';
import { syncPushPreferencesIfSubscribed } from '@/lib/push-client';
import { TodayTab } from './TodayTab';
import { BibleTab } from './BibleTab';
import { RemindersTab } from './RemindersTab';
import { ProfileTab } from './ProfileTab';
import { EmotionalOnboardingModal } from './EmotionalOnboardingModal';

type TabKey = 'today' | 'bible' | 'reminders' | 'profile';

export function KedemShell() {
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [prefs, setPrefs] = useState<LocalReminderPrefs>(() => createDefaultPrefs());
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [liturgy, setLiturgy] = useState<LiturgicalDay>(() => getLiturgicalDay(new Date()));

  useEffect(() => {
    const syncDateIfChanged = () => {
      const next = getLiturgicalDay(new Date());
      setLiturgy((prev) => (prev.isoDate === next.isoDate ? prev : next));
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') {
        syncDateIfChanged();
      }
    };
    window.addEventListener('focus', syncDateIfChanged);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(syncDateIfChanged, 60_000);
    return () => {
      window.removeEventListener('focus', syncDateIfChanged);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    void ensureStarterVerses();
    void loadReminderPrefs().then((loaded) => {
      setPrefs(loaded);
      setPrefsLoaded(true);
      document.documentElement.dataset.ambiance = loaded.ambiance;
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  async function handleSavePrefs(next: LocalReminderPrefs) {
    setPrefs(next);
    document.documentElement.dataset.ambiance = next.ambiance;
    await saveReminderPrefs(next);
    void syncPushPreferencesIfSubscribed(next).catch(() => undefined);
  }

  return (
    <div className="kedem-viewport">
      <svg className="kedem-stars" viewBox="0 0 390 812" fill="none" aria-hidden="true">
        <circle cx="54" cy="68" r="1.4" fill="#FFF3CC" opacity="0.75" />
        <circle cx="118" cy="42" r="1" fill="#DCE8FF" opacity="0.6" />
        <circle cx="294" cy="58" r="1.5" fill="#FFE79E" opacity="0.85" />
        <circle cx="342" cy="112" r="1.1" fill="#FFF3CC" opacity="0.65" />
        <circle cx="38" cy="186" r="1.2" fill="#DCE8FF" opacity="0.55" />
        <circle cx="358" cy="240" r="1.3" fill="#FFE79E" opacity="0.7" />
        <circle cx="72" cy="705" r="1.5" fill="#FFE79E" opacity="0.8" />
        <circle cx="315" cy="730" r="1.2" fill="#DCE8FF" opacity="0.65" />
      </svg>

      <main className="kedem-container">
        <header className="kedem-header">
          <div className="kedem-brand">
            <div className="kedem-mark" aria-hidden="true">
              ק
            </div>
            <div>
              <h1 className="kedem-title">Kédem</h1>
              <p className="kedem-subtitle">L’Orient • 73 Livres Hors-ligne</p>
            </div>
          </div>
        </header>

        {activeTab === 'today' && (
          <TodayTab
            liturgy={liturgy}
            language={prefs.language}
            viewMode={prefs.liturgyViewMode}
            emotionalState={prefs.emotionalState}
            selectedThemes={prefs.selectedThemes}
            userName={prefs.userName}
            christianTradition={prefs.christianTradition}
            installId={prefs.installId}
            onChangeViewMode={(liturgyViewMode) => void handleSavePrefs({ ...prefs, liturgyViewMode })}
            onOpenCheckIn={() => setCheckInOpen(true)}
          />
        )}
        {activeTab === 'bible' && (
          <BibleTab
            language={prefs.language}
            fontSize={prefs.fontSize}
            onChangeFontSize={(fontSize) => void handleSavePrefs({ ...prefs, fontSize })}
          />
        )}
        {activeTab === 'reminders' && <RemindersTab prefs={prefs} onSavePrefs={handleSavePrefs} />}
        {activeTab === 'profile' && (
          <ProfileTab
            prefs={prefs}
            onSavePrefs={handleSavePrefs}
            onOpenOnboarding={() => setCheckInOpen(true)}
          />
        )}
      </main>

      {((prefsLoaded && !prefs.onboardingCompleted) || checkInOpen) && (
        <EmotionalOnboardingModal
          prefs={prefs}
          onComplete={(res) => {
            setCheckInOpen(false);
            void handleSavePrefs({
              ...prefs,
              onboardingCompleted: true,
              userName: res.userName || undefined,
              ageRange: res.ageRange,
              spiritualGoals: res.spiritualGoals,
              godRelations: res.godRelations,
              christianTradition: res.christianTradition,
              faithVisions: res.faithVisions,
              selectedThemes: res.selectedThemes,
              verseFrequency: res.verseFrequency,
              windowStart: res.windowStart,
              windowEnd: res.windowEnd,
              fontSize: res.recommendedFontSize ?? prefs.fontSize,
            });
          }}
          onSkip={() => {
            setCheckInOpen(false);
            if (!prefs.onboardingCompleted) {
              void handleSavePrefs({ ...prefs, onboardingCompleted: true });
            }
          }}
        />
      )}

      <div className="kedem-tabbar-wrap">
        <nav className="kedem-tabbar" aria-label="Navigation principale">
          <button
            type="button"
            className={`kedem-tab-btn ${activeTab === 'today' ? 'active' : ''}`}
            onClick={() => setActiveTab('today')}
          >
            <Sun size={18} />
            <span>Aujourd’hui</span>
          </button>
          <button
            type="button"
            className={`kedem-tab-btn ${activeTab === 'bible' ? 'active' : ''}`}
            onClick={() => setActiveTab('bible')}
          >
            <BookOpen size={18} />
            <span>Bible</span>
          </button>
          <button
            type="button"
            className={`kedem-tab-btn ${activeTab === 'reminders' ? 'active' : ''}`}
            onClick={() => setActiveTab('reminders')}
          >
            <Bell size={18} />
            <span>Rappels</span>
          </button>
          <button
            type="button"
            className={`kedem-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <User size={18} />
            <span>Profil</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
