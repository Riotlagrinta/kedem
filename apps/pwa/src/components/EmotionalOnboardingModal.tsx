'use client';

import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  AGE_RANGE_OPTIONS,
  CHRISTIAN_TRADITIONS,
  FAITH_VISIONS,
  GOD_RELATIONS,
  OPENING_PRAYER_FR,
  SPIRITUAL_GOALS,
  SPIRITUAL_THEMES,
  computeRecommendedThemes,
  getTraditionLabelFr,
  type AgeRangeId,
  type ChristianTraditionId,
  type FaithVisionId,
  type GodRelationId,
  type SpiritualGoalId,
  type ThemeId,
} from '@kedem/shared';
import type { LocalReminderPrefs } from '@/lib/db';
import {
  getClientPushCapability,
  syncPushPreferencesIfSubscribed,
  urlBase64ToUint8Array,
  type PushCapabilityReport,
} from '@/lib/push-client';

interface OnboardingResult {
  userName: string;
  ageRange?: AgeRangeId;
  spiritualGoals: SpiritualGoalId[];
  godRelations: GodRelationId[];
  christianTradition: ChristianTraditionId;
  faithVisions: FaithVisionId[];
  selectedThemes: ThemeId[];
  verseFrequency: number;
  windowStart: string;
  windowEnd: string;
  recommendedFontSize?: 'lg';
}

interface EmotionalOnboardingModalProps {
  prefs: LocalReminderPrefs;
  onComplete: (result: OnboardingResult) => void;
  onSkip: () => void;
}

const TOTAL_CARDS = 8;

export function EmotionalOnboardingModal({
  prefs,
  onComplete,
  onSkip,
}: EmotionalOnboardingModalProps) {
  const [step, setStep] = useState<number>(1);
  const [userName, setUserName] = useState(prefs.userName ?? '');
  const [ageRange, setAgeRange] = useState<AgeRangeId | undefined>(prefs.ageRange);
  const [goals, setGoals] = useState<SpiritualGoalId[]>(prefs.spiritualGoals ?? []);
  const [godRelations, setGodRelations] = useState<GodRelationId[]>(prefs.godRelations ?? []);
  const [tradition, setTradition] = useState<ChristianTraditionId>(
    prefs.christianTradition ?? 'catholique',
  );
  const [faithVisions, setFaithVisions] = useState<FaithVisionId[]>(prefs.faithVisions ?? []);
  const [themes, setThemes] = useState<ThemeId[]>(
    prefs.selectedThemes.length > 0 ? prefs.selectedThemes : ['paix', 'foi', 'priere'],
  );
  const [themesTouched, setThemesTouched] = useState(false);
  const [verseFrequency, setVerseFrequency] = useState(
    prefs.verseFrequency > 0 ? prefs.verseFrequency : 3,
  );
  const [windowStart, setWindowStart] = useState(prefs.windowStart || '06:00');
  const [windowEnd, setWindowEnd] = useState(prefs.windowEnd || '21:00');
  const [pushInfo, setPushInfo] = useState<PushCapabilityReport | null>(null);
  const [pushFeedback, setPushFeedback] = useState('');

  useEffect(() => {
    setPushInfo(getClientPushCapability());
  }, []);

  function toggleInArray<T extends string>(list: T[], item: T, setter: (next: T[]) => void) {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  }

  function handleNextFrom(currentStep: number) {
    if (currentStep === 6 && !themesTouched) {
      setThemes(computeRecommendedThemes({ goals, godRelations, faithVisions }));
    }
    setStep(currentStep + 1);
  }

  function toggleAllGoals() {
    if (goals.length === SPIRITUAL_GOALS.length) {
      setGoals([]);
    } else {
      setGoals(SPIRITUAL_GOALS.map((g) => g.id));
    }
  }

  async function handleEnablePushInline() {
    setPushFeedback('');
    const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublic) {
      setPushFeedback('Réglages enregistrés localement.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setPushInfo(getClientPushCapability());
      if (permission !== 'granted') {
        setPushFeedback('Autorisation refusée — vous pourrez l’activer plus tard dans Rappels.');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublic),
        }));
      const ok = await syncPushPreferencesIfSubscribed(
        {
          ...prefs,
          selectedThemes: themes,
          verseFrequency,
          windowStart,
          windowEnd,
        },
        sub,
      );
      setPushFeedback(
        ok
          ? 'Notifications activées sur votre écran verrouillé.'
          : 'Rappels enregistrés (re-synchronisation possible dans Rappels).',
      );
    } catch {
      setPushFeedback('Impossible d’activer Web Push pour le moment.');
    }
  }

  function finishWizard() {
    onComplete({
      userName: userName.trim(),
      ageRange,
      spiritualGoals: goals,
      godRelations,
      christianTradition: tradition,
      faithVisions,
      selectedThemes: themes.length > 0 ? themes : ['paix', 'foi', 'priere'],
      verseFrequency,
      windowStart,
      windowEnd,
      recommendedFontSize: ageRange === '60_plus' ? 'lg' : undefined,
    });
  }

  const progressPct = Math.min(100, Math.round((Math.min(step, TOTAL_CARDS) / TOTAL_CARDS) * 100));

  return (
    <div
      className="kedem-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Parcours d’accueil spirituel Kédem"
    >
      <div
        className="kedem-modal"
        style={{
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          overflowY: 'auto',
        }}
      >
        {/* En-tête de progression */}
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent)' }}>
              {step <= TOTAL_CARDS ? `Carte ${step} / ${TOTAL_CARDS}` : 'Votre sanctuaire est prêt'}
            </span>
            <button
              type="button"
              className="kedem-btn"
              style={{ minHeight: 32, padding: '0 10px', fontSize: '0.76rem' }}
              onClick={onSkip}
            >
              <X size={14} />
              Passer
            </button>
          </div>
          <div
            style={{
              width: '100%',
              height: 5,
              borderRadius: 999,
              backgroundColor: 'var(--card-border)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${step > TOTAL_CARDS ? 100 : progressPct}%`,
                height: '100%',
                backgroundColor: 'var(--accent)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>

        {/* CARTE 1 : Bienvenue + Petite Prière */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="kedem-mark" aria-hidden="true">
                ק
              </div>
              <div>
                <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.28rem' }}>
                  Bienvenue dans Kédem
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  Un espace calme pour ceux qui aiment et cherchent Dieu
                </p>
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 16,
                border: '1px solid var(--card-border)',
                backgroundColor: 'rgba(232, 190, 90, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Sun size={15} color="var(--accent)" />
                <strong style={{ fontSize: '0.84rem', color: 'var(--accent)' }}>
                  Petite prière d’ouverture
                </strong>
              </div>
              <p className="kedem-serif" style={{ margin: 0, fontSize: '1rem', lineHeight: 1.65 }}>
                « {OPENING_PRAYER_FR} »
              </p>
            </div>

            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              Prenons 30 secondes pour personnaliser vos lectures, vos thèmes et vos rappels. Toutes
              vos réponses restent <strong>privées sur votre téléphone</strong>.
            </p>
          </div>
        )}

        {/* CARTE 2 : Prénom + Âge */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.22rem' }}>
              Comment vous appelez-vous ?
            </h2>
            <label style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Votre prénom (pour vous accueillir chaque matin)
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Ex : Kelvyn, Marie, Samuel..."
                className="kedem-input"
                style={{ marginTop: 6 }}
                maxLength={40}
              />
            </label>

            <div>
              <p style={{ margin: '4px 0 8px', fontSize: '0.84rem', fontWeight: 600 }}>
                Votre tranche d’âge
              </p>
              <div className="kedem-pill-row">
                {AGE_RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAgeRange(opt.id)}
                    className={`kedem-btn ${ageRange === opt.id ? 'active' : ''}`}
                    style={{ minHeight: 40, fontSize: '0.82rem' }}
                  >
                    {opt.labelFr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CARTE 3 : 12 Objectifs spirituels à cocher */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.16rem' }}>
                Vos objectifs spirituels ({goals.length}/12)
              </h2>
              <button
                type="button"
                className="kedem-btn"
                style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
                onClick={toggleAllGoals}
              >
                {goals.length === SPIRITUAL_GOALS.length ? 'Tout décocher' : 'Tout cocher'}
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Cochez tout ce qui correspond à vos attentes (vous pouvez tout cocher).
            </p>

            <div style={{ display: 'grid', gap: 7 }}>
              {SPIRITUAL_GOALS.map((goal) => {
                const checked = goals.includes(goal.id);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => toggleInArray(goals, goal.id, setGoals)}
                    className={`kedem-btn ${checked ? 'active' : ''}`}
                    style={{
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      minHeight: 44,
                      padding: '8px 12px',
                      fontSize: '0.86rem',
                    }}
                  >
                    <span>{goal.labelFr}</span>
                    {checked && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CARTE 4 : Relation avec Dieu (choix multiple) */}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.18rem' }}>
              Votre relation avec Dieu aujourd’hui
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Choix multiple : sélectionnez ce qui décrit votre cœur en ce moment.
            </p>

            <div style={{ display: 'grid', gap: 8 }}>
              {GOD_RELATIONS.map((rel) => {
                const checked = godRelations.includes(rel.id);
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => toggleInArray(godRelations, rel.id, setGodRelations)}
                    className={`kedem-btn ${checked ? 'active' : ''}`}
                    style={{
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      height: 'auto',
                      minHeight: 54,
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <strong style={{ fontSize: '0.88rem' }}>{rel.labelFr}</strong>
                      <span style={{ fontSize: '0.76rem', opacity: 0.85, fontWeight: 400 }}>
                        {rel.subtitleFr}
                      </span>
                    </div>
                    {checked && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CARTE 5 : Tradition chrétienne */}
        {step === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.18rem' }}>
              Votre tradition chrétienne
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Permet d’adapter l’ordre d’affichage entre missel liturgique et parole quotidienne.
            </p>

            <div style={{ display: 'grid', gap: 8 }}>
              {CHRISTIAN_TRADITIONS.map((item) => {
                const active = tradition === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTradition(item.id)}
                    className={`kedem-btn ${active ? 'active' : ''}`}
                    style={{
                      justifyContent: 'space-between',
                      minHeight: 46,
                      padding: '8px 14px',
                      fontSize: '0.9rem',
                    }}
                  >
                    <span>{item.labelFr}</span>
                    {active && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CARTE 6 : À quoi ressemble une vie de foi (choix multiple) */}
        {step === 6 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.16rem' }}>
              À quoi ressemble une vie de foi selon vous ?
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Choix multiple : choisissez les piliers qui résonnent le plus pour vous.
            </p>

            <div style={{ display: 'grid', gap: 8 }}>
              {FAITH_VISIONS.map((vis) => {
                const checked = faithVisions.includes(vis.id);
                return (
                  <button
                    key={vis.id}
                    type="button"
                    onClick={() => toggleInArray(faithVisions, vis.id, setFaithVisions)}
                    className={`kedem-btn ${checked ? 'active' : ''}`}
                    style={{
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      height: 'auto',
                      minHeight: 54,
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <strong style={{ fontSize: '0.88rem' }}>{vis.labelFr}</strong>
                      <span style={{ fontSize: '0.76rem', opacity: 0.85, fontWeight: 400 }}>
                        {vis.subtitleFr}
                      </span>
                    </div>
                    {checked && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CARTE 7 : Choix des thèmes bibliques */}
        {step === 7 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.18rem' }}>
              Les thèmes qui vous parlent ({themes.length}/12)
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Pré-sélectionnés d’après vos réponses. Ajustez librement vos thèmes :
            </p>

            <div className="kedem-pill-row">
              {SPIRITUAL_THEMES.map((theme) => {
                const active = themes.includes(theme.id);
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      setThemesTouched(true);
                      toggleInArray(themes, theme.id, setThemes);
                    }}
                    className={`kedem-btn ${active ? 'active' : ''}`}
                    style={{ minHeight: 38, padding: '0 12px', fontSize: '0.8rem' }}
                  >
                    {theme.labelFr}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CARTE 8 : Notifications (quand et combien de fois par jour) */}
        {step === 8 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.18rem' }}>
              Vos rappels quotidiens
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Choisissez combien de versets recevoir par jour et dans quelle plage horaire :
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: 14,
                border: '1px solid var(--card-border)',
              }}
            >
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Versets par jour</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="kedem-btn"
                  style={{ minHeight: 36, padding: '0 12px' }}
                  onClick={() => setVerseFrequency((f) => Math.max(0, f - 1))}
                >
                  −
                </button>
                <strong style={{ minWidth: 36, textAlign: 'center' }}>{verseFrequency}/j</strong>
                <button
                  type="button"
                  className="kedem-btn"
                  style={{ minHeight: 36, padding: '0 12px' }}
                  onClick={() => setVerseFrequency((f) => Math.min(12, f + 1))}
                >
                  +
                </button>
              </div>
            </div>

            <div className="kedem-pill-row">
              {[
                { freq: 3, label: '3/j (Doux)' },
                { freq: 8, label: 'Toutes les 2h (8/j)' },
                { freq: 12, label: '12/j' },
              ].map((preset) => (
                <button
                  key={preset.freq}
                  type="button"
                  className={`kedem-btn ${verseFrequency === preset.freq ? 'active' : ''}`}
                  style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
                  onClick={() => setVerseFrequency(preset.freq)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                À partir de
                <input
                  type="time"
                  value={windowStart}
                  onChange={(e) => setWindowStart(e.target.value)}
                  className="kedem-input"
                  style={{ marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                Jusqu’à
                <input
                  type="time"
                  value={windowEnd}
                  onChange={(e) => setWindowEnd(e.target.value)}
                  className="kedem-input"
                  style={{ marginTop: 4 }}
                />
              </label>
            </div>

            {pushInfo?.status === 'needs_install_ios' ? (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                Sur iPhone/iPad (iOS 16.4+), ajoutez Kédem <strong>« Sur l’écran d’accueil »</strong>{' '}
                puis activez les rappels dans l’onglet Rappels pour les recevoir sur l’écran verrouillé.
              </p>
            ) : (
              <button type="button" className="kedem-btn" onClick={handleEnablePushInline}>
                <Bell size={16} />
                Activer les notifications sur cet appareil
              </button>
            )}

            {pushFeedback && (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--accent)' }}>{pushFeedback}</p>
            )}
          </div>
        )}

        {/* ÉCRAN FINAL : Sanctuaire prêt */}
        {step > TOTAL_CARDS && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Heart size={20} color="var(--accent)" />
              <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.25rem' }}>
                {userName.trim() ? `Tout est prêt, ${userName.trim()} !` : 'Votre espace est prêt !'}
              </h2>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 16,
                border: '1px solid var(--card-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: '0.86rem',
              }}
            >
              <span>
                <strong>Tradition :</strong> {getTraditionLabelFr(tradition) ?? 'Catholique'}
              </span>
              <span>
                <strong>Objectifs sélectionnés :</strong> {goals.length} objectif(s)
              </span>
              <span>
                <strong>Thèmes choisis :</strong> {themes.length} thème(s)
              </span>
              <span>
                <strong>Rappels :</strong> {verseFrequency}/jour ({windowStart} – {windowEnd})
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Vous pourrez modifier ces choix à tout moment depuis votre onglet <strong>Profil</strong>.
            </p>
          </div>
        )}

        {/* Barre de navigation des cartes */}
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          {step > 1 && (
            <button
              type="button"
              className="kedem-btn"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ChevronLeft size={16} />
              Retour
            </button>
          )}

          {step === 1 && (
            <button
              type="button"
              className="kedem-btn primary"
              style={{ flex: 1 }}
              onClick={() => handleNextFrom(1)}
            >
              <Sparkles size={16} />
              Amen, commencer
            </button>
          )}

          {step > 1 && step <= TOTAL_CARDS && (
            <button
              type="button"
              className="kedem-btn primary"
              style={{ flex: 1 }}
              onClick={() => handleNextFrom(step)}
            >
              <span>{step === TOTAL_CARDS ? 'Préparer mon espace' : 'Continuer'}</span>
              <ChevronRight size={16} />
            </button>
          )}

          {step > TOTAL_CARDS && (
            <button
              type="button"
              className="kedem-btn primary"
              style={{ flex: 1 }}
              onClick={finishWizard}
            >
              <Sparkles size={16} />
              Entrer dans Kédem
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
