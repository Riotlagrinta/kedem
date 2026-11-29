'use client';

import { useState } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import {
  EMOTIONAL_STATES,
  type EmotionalStateId,
  type ThemeId,
} from '@kedem/shared';

interface EmotionalOnboardingModalProps {
  initialEmotion?: EmotionalStateId;
  initialFrequency: number;
  onComplete: (result: {
    emotionalState: EmotionalStateId;
    selectedThemes: ThemeId[];
    verseFrequency: number;
  }) => void;
  onSkip: () => void;
}

const FREQUENCY_OPTIONS = [
  { value: 1, label: '1 / jour', caption: 'Doux' },
  { value: 3, label: '3 / jour', caption: 'Équilibré' },
  { value: 5, label: '5 / jour', caption: 'Soutenu' },
] as const;

export function EmotionalOnboardingModal({
  initialEmotion,
  initialFrequency,
  onComplete,
  onSkip,
}: EmotionalOnboardingModalProps) {
  const [selectedEmotion, setSelectedEmotion] = useState<EmotionalStateId>(
    initialEmotion ?? 'anxieux',
  );
  const [frequency, setFrequency] = useState<number>(
    initialFrequency > 0 ? initialFrequency : 3,
  );

  function handleSelectEmotion(id: EmotionalStateId) {
    setSelectedEmotion(id);
    const meta = EMOTIONAL_STATES.find((s) => s.id === id);
    if (meta && !initialEmotion) {
      setFrequency(meta.defaultFrequency);
    }
  }

  function handleConfirm() {
    const meta = EMOTIONAL_STATES.find((s) => s.id === selectedEmotion) ?? EMOTIONAL_STATES[0];
    onComplete({
      emotionalState: meta.id,
      selectedThemes: [...meta.recommendedThemes],
      verseFrequency: frequency,
    });
  }

  return (
    <div
      className="kedem-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Questionnaire d’accueil spirituel"
    >
      <div className="kedem-modal" style={{ maxHeight: '90dvh', overflowY: 'auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Heart size={18} color="var(--accent)" />
            <strong style={{ fontSize: '1.02rem' }}>Comment va votre cœur aujourd’hui ?</strong>
          </div>
          <button type="button" className="kedem-btn" onClick={onSkip} aria-label="Passer">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
          Kédem adapte vos versets du jour et vos rappels selon ce que vous traversez. Ce choix reste{' '}
          <strong>privé sur votre appareil</strong>.
        </p>

        <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
          {EMOTIONAL_STATES.map((state) => {
            const active = selectedEmotion === state.id;
            return (
              <button
                key={state.id}
                type="button"
                onClick={() => handleSelectEmotion(state.id)}
                className={`kedem-btn ${active ? 'active' : ''}`}
                style={{
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '10px 14px',
                  height: 'auto',
                  minHeight: 54,
                  gap: 2,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{state.labelFr}</span>
                <span style={{ fontSize: '0.76rem', opacity: 0.85, fontWeight: 400 }}>
                  {state.subtitleFr}
                </span>
              </button>
            );
          })}
        </div>

        <p style={{ margin: '0 0 8px', fontSize: '0.84rem', fontWeight: 600 }}>
          Rythme souhaité de versets :
        </p>
        <div className="kedem-pill-row" style={{ marginBottom: 16 }}>
          {FREQUENCY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFrequency(opt.value)}
              className={`kedem-btn ${frequency === opt.value ? 'active' : ''}`}
              style={{ flex: 1, minHeight: 44 }}
            >
              {opt.label} ({opt.caption})
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="kedem-btn primary"
            style={{ flex: 1 }}
            onClick={handleConfirm}
          >
            <Sparkles size={16} />
            Personnaliser mes versets
          </button>
          <button type="button" className="kedem-btn" onClick={onSkip}>
            Passer
          </button>
        </div>
      </div>
    </div>
  );
}
