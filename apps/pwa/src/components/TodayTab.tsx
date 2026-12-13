'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Heart, Image as ImageIcon, Share2 } from 'lucide-react';
import {
  getEmotionalStateById,
  getTraditionLabelFr,
  isLiturgyPrimaryForTradition,
  type ChristianTraditionId,
  type EmotionalStateId,
  type LiturgicalColor,
  type LiturgicalDay,
  type ThemeId,
  type Verse,
} from '@kedem/shared';
import {
  loadLectionaryReadings,
  loadPersonalizedVerseForDay,
  type ResolvedReading,
} from '@/lib/db';
import { DailyCommentsSection } from './DailyCommentsSection';
import { Received24hSection } from './Received24hSection';
import { ShareCardModal } from './ShareCardModal';

interface TodayTabProps {
  liturgy: LiturgicalDay;
  language: 'fr' | 'en';
  viewMode: 'gospel_only' | 'full_missal';
  emotionalState?: EmotionalStateId;
  selectedThemes: readonly ThemeId[];
  userName?: string;
  christianTradition?: ChristianTraditionId;
  installId: string;
  onChangeViewMode: (mode: 'gospel_only' | 'full_missal') => void;
  onOpenCheckIn: () => void;
}

const COLOR_DOT: Record<LiturgicalColor, string> = {
  Vert: '#2E7D32',
  Blanc: '#E8BE5A',
  Violet: '#6B46C1',
  Rouge: '#C53030',
};

const READING_LABEL: Record<string, string> = {
  first_reading: '1re Lecture',
  psalm: 'Psaume responsorial',
  second_reading: '2e Lecture',
  gospel: 'Évangile',
};

export function TodayTab({
  liturgy,
  language,
  viewMode,
  emotionalState,
  selectedThemes,
  userName,
  christianTradition,
  installId,
  onChangeViewMode,
  onOpenCheckIn,
}: TodayTabProps) {
  const [readings, setReadings] = useState<ResolvedReading[]>([]);
  const [heartVerse, setHeartVerse] = useState<Verse | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareModalData, setShareModalData] = useState<{ text: string; ref: string } | null>(null);

  useEffect(() => {
    let active = true;
    void loadLectionaryReadings(liturgy.cycleKey, liturgy.season, language, liturgy.isoDate).then(
      (res) => {
        if (active) setReadings(res);
      },
    );
    return () => {
      active = false;
    };
  }, [liturgy.cycleKey, liturgy.season, language, liturgy.isoDate]);

  useEffect(() => {
    let active = true;
    void loadPersonalizedVerseForDay(
      emotionalState,
      selectedThemes,
      language,
      liturgy.isoDate,
    ).then((verse) => {
      if (active) setHeartVerse(verse);
    });
    return () => {
      active = false;
    };
  }, [emotionalState, selectedThemes, language, liturgy.isoDate]);

  const emotionMeta = getEmotionalStateById(emotionalState);
  const traditionLabel = getTraditionLabelFr(christianTradition);
  const liturgyPrimary = isLiturgyPrimaryForTradition(christianTradition);
  const greeting = userName?.trim()
    ? `La paix soit avec toi, ${userName.trim()}`
    : 'La paix du Christ soit avec vous';

  const gospel = readings.find((r) => r.reading.readingType === 'gospel');
  const gospelRef = gospel
    ? language === 'fr'
      ? gospel.reading.refDisplayFr
      : gospel.reading.refDisplayEn
    : 'Jean 14, 27';
  const gospelText =
    gospel && gospel.verses.length > 0
      ? gospel.verses.map((v) => `${v.verseNumber}. ${v.text}`).join(' ')
      : '« Je vous laisse la paix, je vous donne ma paix ; je ne vous la donne pas comme le monde la donne. Que votre cœur ne se trouble point et ne s’effraie point. »';

  const visibleReadings =
    viewMode === 'gospel_only'
      ? readings.filter((r) => r.reading.readingType === 'gospel')
      : readings;

  async function handleShareText() {
    const shareText = `${liturgy.celebrationTitleFr} — ${gospelRef}\n${gospelText}\n— Kédem`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Kédem — Évangile du jour', text: shareText });
        return;
      } catch {
        // Annulé
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const heartCard = heartVerse ? (
    <article key="heart-card" className="kedem-card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: 8,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--accent)' }}>
          <Heart size={15} />
          {emotionMeta
            ? `${greeting} • ${emotionMeta.labelFr}`
            : traditionLabel
              ? `${greeting} • ${traditionLabel}`
              : greeting}
        </span>
        <button
          type="button"
          className="kedem-btn"
          style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
          onClick={onOpenCheckIn}
        >
          Mon profil
        </button>
      </div>
      <p className="kedem-serif" style={{ margin: '0 0 8px', fontSize: '1.05rem', lineHeight: 1.65 }}>
        « {heartVerse.text} »
      </p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          — {heartVerse.bookName} {heartVerse.chapterNumber}, {heartVerse.verseNumber}
        </span>
        <button
          type="button"
          className="kedem-btn"
          style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
          onClick={() =>
            setShareModalData({
              text: heartVerse.text,
              ref: `${heartVerse.bookName} ${heartVerse.chapterNumber}, ${heartVerse.verseNumber}`,
            })
          }
        >
          <ImageIcon size={14} />
          Carte
        </button>
      </div>
    </article>
  ) : null;

  const liturgyHeaderCard = (
    <div key="liturgy-header" className="kedem-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="liturgy-badge">
          <span className="liturgy-dot" style={{ backgroundColor: COLOR_DOT[liturgy.color] }} />
          Temps {liturgy.season} • Année {liturgy.sundayCycle} / {liturgy.weekdayCycle}
        </span>
        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{liturgy.isoDate}</span>
      </div>

      <h2 className="kedem-serif" style={{ margin: '12px 0 8px', fontSize: '1.25rem' }}>
        {liturgy.celebrationTitleFr}
      </h2>

      <div className="kedem-pill-row" role="group" aria-label="Mode d’affichage du missel">
        <button
          type="button"
          className={`kedem-btn ${viewMode === 'gospel_only' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('gospel_only')}
        >
          Évangile seul
        </button>
        <button
          type="button"
          className={`kedem-btn ${viewMode === 'full_missal' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('full_missal')}
        >
          Missel complet
        </button>
      </div>
    </div>
  );

  return (
    <section aria-label="Liturgie du jour">
      {liturgyPrimary ? (
        <>
          {liturgyHeaderCard}
          {heartCard}
        </>
      ) : (
        <>
          {heartCard}
          {liturgyHeaderCard}
        </>
      )}

      {visibleReadings.length === 0 ? (
        <article className="kedem-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <BookOpen size={16} color="var(--liturgical)" />
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--liturgical)' }}>
              Évangile — {gospelRef}
            </span>
          </div>
          <p className="kedem-serif" style={{ margin: '0 0 16px', fontSize: '1.08rem', lineHeight: 1.72 }}>
            {gospelText}
          </p>
        </article>
      ) : (
        visibleReadings.map(({ reading, verses }) => {
          const refLabel = language === 'fr' ? reading.refDisplayFr : reading.refDisplayEn;
          const isGospel = reading.readingType === 'gospel';
          const blockText = verses.map((v) => v.text).join(' ');
          return (
            <article key={`${reading.cycleKey}-${reading.readingType}`} className="kedem-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <BookOpen size={16} color="var(--liturgical)" />
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--liturgical)' }}>
                  {READING_LABEL[reading.readingType] ?? reading.readingType} • {refLabel}
                </span>
              </div>

              <p className="kedem-serif" style={{ margin: 0, fontSize: isGospel ? '1.08rem' : '1rem', lineHeight: 1.72 }}>
                {verses.length > 0 ? (
                  verses.map((v) => (
                    <span key={v.id}>
                      <span className="verse-num">{v.verseNumber}</span>
                      {v.text}{' '}
                    </span>
                  ))
                ) : (
                  gospelText
                )}
              </p>

              {isGospel && (
                <div className="kedem-pill-row" style={{ marginTop: 14 }}>
                  <button type="button" className="kedem-btn primary" onClick={handleShareText}>
                    <Share2 size={16} />
                    {copied ? 'Copié !' : 'Partager'}
                  </button>
                  <button
                    type="button"
                    className="kedem-btn"
                    onClick={() =>
                      setShareModalData({
                        text: blockText || gospelText,
                        ref: refLabel,
                      })
                    }
                  >
                    <ImageIcon size={16} />
                    Carte WhatsApp
                  </button>
                </div>
              )}
            </article>
          );
        })
      )}

      <Received24hSection
        installId={installId}
        onShareStatus={(payload) => setShareModalData(payload)}
      />

      <DailyCommentsSection liturgyDate={liturgy.isoDate} />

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
