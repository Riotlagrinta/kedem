'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  Download,
  Moon,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { getLiturgicalDay, type LiturgicalColor } from '@kedem/shared';

const COLOR_DOT: Record<LiturgicalColor, string> = {
  Vert: '#2E7D32',
  Blanc: '#E8BE5A',
  Violet: '#6B46C1',
  Rouge: '#C53030',
};

export function LandingPage() {
  const [ambiance, setAmbiance] = useState<'soleil' | 'etoiles'>('soleil');
  const [isIOSDevice, setIsIOSDevice] = useState(false);
  const liturgy = useMemo(() => getLiturgicalDay(new Date()), []);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      nav.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches === true;

    if (isStandalone) {
      window.location.replace('/app');
      return;
    }

    setIsIOSDevice(/iPhone|iPad|iPod/i.test(navigator.userAgent));
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const initial = prefersDark ? 'etoiles' : 'soleil';
    setAmbiance(initial);
    document.documentElement.dataset.ambiance = initial;
  }, []);

  function toggleAmbiance() {
    const next = ambiance === 'soleil' ? 'etoiles' : 'soleil';
    setAmbiance(next);
    document.documentElement.dataset.ambiance = next;
  }

  return (
    <div className="landing-shell">
      <svg className="kedem-stars" viewBox="0 0 1200 800" fill="none" aria-hidden="true">
        <circle cx="110" cy="90" r="1.6" fill="#FFF3CC" opacity="0.8" />
        <circle cx="320" cy="58" r="1.2" fill="#DCE8FF" opacity="0.65" />
        <circle cx="740" cy="84" r="1.7" fill="#FFE79E" opacity="0.85" />
        <circle cx="1060" cy="140" r="1.4" fill="#FFF3CC" opacity="0.7" />
        <circle cx="190" cy="430" r="1.3" fill="#DCE8FF" opacity="0.6" />
        <circle cx="960" cy="520" r="1.5" fill="#FFE79E" opacity="0.75" />
        <circle cx="540" cy="690" r="1.2" fill="#FFF3CC" opacity="0.6" />
      </svg>

      <header className="landing-header">
        <div className="landing-wrap landing-header-inner">
          <Link href="/" className="kedem-brand" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="kedem-mark" aria-hidden="true">
              ק
            </div>
            <div>
              <span className="kedem-title" style={{ display: 'block' }}>
                Kédem
              </span>
              <span className="kedem-subtitle" style={{ display: 'block' }}>
                L’Orient • Bible &amp; Liturgie
              </span>
            </div>
          </Link>

          <nav className="landing-nav" aria-label="Navigation du site vitrine">
            <a href="#android" className="landing-nav-link">
              Android
            </a>
            <a href="#ios" className="landing-nav-link">
              iPhone (iOS)
            </a>
            <button
              type="button"
              onClick={toggleAmbiance}
              className="kedem-btn"
              aria-label="Changer l’ambiance lumineuse"
              style={{ minHeight: 40, padding: '0 12px' }}
            >
              {ambiance === 'soleil' ? <Moon size={16} /> : <Sun size={16} />}
              <span className="hide-xs">{ambiance === 'soleil' ? 'Nuit Étoilée' : 'Soleil d’Orient'}</span>
            </button>
            <Link href="/app" className="kedem-btn primary" style={{ textDecoration: 'none', minHeight: 40 }}>
              Ouvrir l’app
              <ArrowRight size={15} />
            </Link>
          </nav>
        </div>
      </header>

      <main className="landing-wrap landing-main">
        {isIOSDevice && (
          <div className="kedem-card ios-banner" role="region" aria-label="Conseil iPhone détecté">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Smartphone size={20} color="var(--accent)" />
              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>
                <strong>iPhone détecté :</strong> ouvrez l’application puis touchez{' '}
                <strong>Partager → « Sur l’écran d’accueil »</strong> pour l’installer comme une app native.
              </p>
            </div>
            <a href="#ios" className="kedem-btn primary" style={{ textDecoration: 'none', flexShrink: 0 }}>
              Voir les 3 étapes
            </a>
          </div>
        )}

        {/* HERO EDITORIAL */}
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="landing-hero-copy">
            <span className="liturgy-badge" style={{ marginBottom: 16 }}>
              <span className="liturgy-dot" style={{ backgroundColor: COLOR_DOT[liturgy.color] }} />
              {liturgy.celebrationTitleFr} • Année {liturgy.sundayCycle}
            </span>

            <h1 id="hero-title" className="kedem-serif landing-h1">
              La Parole du jour et les 73 livres de la Bible, toujours dans votre poche — même sans réseau.
            </h1>

            <p className="landing-lead">
              Kédem réunit la liturgie catholique quotidienne, la Bible complète hors-ligne, des rappels de prière doux et le partage en carte image — sans compte obligatoire et sans publicité intrusive.
            </p>

            <div className="landing-cta-group">
              <a
                href="/downloads/kedem-android.apk"
                download="kedem-android.apk"
                className="kedem-btn primary landing-cta"
              >
                <Download size={18} />
                Télécharger pour Android (.apk)
              </a>

              <a href="#ios" className="kedem-btn landing-cta" style={{ textDecoration: 'none' }}>
                <Smartphone size={18} />
                Installer sur iPhone (iOS PWA)
              </a>
            </div>

            <p className="landing-meta">
              Android 8.0+ (APK 27 Mo avec les 73 livres embarqués) • iPhone / iPad iOS 15+ via Safari • Gratuit &amp; Guest-First
            </p>
          </div>

          {/* MOMENT FORT : Aperçu mobile en direct */}
          <div className="landing-phone-stage" aria-label="Aperçu de l’application Kédem">
            <div className="landing-phone-frame">
              <div className="landing-phone-notch" aria-hidden="true" />
              <div className="landing-phone-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <span className="kedem-serif" style={{ fontWeight: 700, fontSize: '1.15rem' }}>
                    Kédem
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{liturgy.isoDate}</span>
                </div>

                <div className="kedem-card" style={{ padding: 14, marginBottom: 10 }}>
                  <span className="liturgy-badge" style={{ fontSize: '0.7rem' }}>
                    <span className="liturgy-dot" style={{ backgroundColor: COLOR_DOT[liturgy.color] }} />
                    Temps {liturgy.season} • {liturgy.color}
                  </span>
                  <p className="kedem-serif" style={{ margin: '8px 0 4px', fontWeight: 600, fontSize: '0.96rem' }}>
                    {liturgy.celebrationTitleFr}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                    Évangile seul • Missel complet hors-ligne
                  </p>
                </div>

                <div className="kedem-card" style={{ padding: 14, marginBottom: 14 }}>
                  <p style={{ margin: '0 0 6px', fontSize: '0.72rem', fontWeight: 600, color: 'var(--liturgical)' }}>
                    Évangile selon saint Jean (14, 27)
                  </p>
                  <p className="kedem-serif" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6 }}>
                    « Je vous laisse la paix, je vous donne ma paix ; je ne vous la donne pas comme le monde la donne. Que votre cœur ne se trouble point et ne s’effraie point. »
                  </p>
                </div>

                <div className="landing-phone-glass">
                  <span className="active">Aujourd’hui</span>
                  <span>Bible</span>
                  <span>Rappels</span>
                  <span>Profil</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 PILIERS */}
        <section className="landing-section" aria-labelledby="pillars-title">
          <h2 id="pillars-title" className="kedem-serif landing-h2">
            Pensée pour la prière quotidienne, sobre et fiable
          </h2>

          <div className="landing-grid-4">
            <article className="kedem-card landing-feature">
              <BookOpen size={22} color="var(--accent)" />
              <h3 className="kedem-serif">Canon complet à 73 livres</h3>
              <p>
                Ancien et Nouveau Testament intégrés avec les 7 livres deutérocanoniques (Tobie, Judith, Sagesse, Siracide, Baruch, 1 &amp; 2 Maccabées) et recherche instantanée hors-ligne.
              </p>
            </article>

            <article className="kedem-card landing-feature">
              <Sparkles size={22} color="var(--liturgical)" />
              <h3 className="kedem-serif">Calendrier liturgique romain</h3>
              <p>
                Calcul local des fêtes mobiles (Pâques, Carême, Avent, Pentecôte), cycles A/B/C et correspondance des Psaumes Vulgate ↔ Hébreu.
              </p>
            </article>

            <article className="kedem-card landing-feature">
              <Bell size={22} color="var(--accent)" />
              <h3 className="kedem-serif">Rappels &amp; Versets sur mesure</h3>
              <p>
                Choisissez votre rythme (0 à 6 versets/jour), votre plage horaire, vos thèmes spirituels et vos temps d’Angélus ou de prière du matin et du soir.
              </p>
            </article>

            <article className="kedem-card landing-feature">
              <ShieldCheck size={22} color="var(--liturgical)" />
              <h3 className="kedem-serif">Guest-First &amp; Zéro contrainte</h3>
              <p>
                Ouvrez et lisez immédiatement sans créer de compte. Surlignages, favoris et notes restent sur votre téléphone, avec synchro cloud optionnelle.
              </p>
            </article>
          </div>
        </section>

        {/* INSTALLATION ANDROID & IOS */}
        <section className="landing-section" aria-labelledby="install-title">
          <h2 id="install-title" className="kedem-serif landing-h2">
            Installer Kédem sur votre téléphone
          </h2>

          <div className="landing-grid-2">
            {/* ANDROID */}
            <article id="android" className="kedem-card landing-install-card">
              <div className="install-badge">Android • Application native</div>
              <h3 className="kedem-serif landing-h3">Télécharger l’APK Android</h3>
              <p className="landing-muted">
                Compatible Android 8.0 et versions ultérieures. Base SQLite FTS5 complète des 73 livres déjà incluse dans le fichier, rappels hors-ligne via AlarmManager.
              </p>

              <ol className="install-steps">
                <li>
                  <span className="step-icon">
                    <Download size={16} />
                  </span>
                  <div>
                    <strong>Téléchargez le fichier</strong> <code>kedem-android.apk</code> (~12 Mo) via le bouton ci-dessous.
                  </div>
                </li>
                <li>
                  <span className="step-icon">
                    <Smartphone size={16} />
                  </span>
                  <div>
                    <strong>Ouvrez le fichier téléchargé</strong> dans vos notifications ou votre dossier <em>Téléchargements</em>.
                  </div>
                </li>
                <li>
                  <span className="step-icon">
                    <CheckCircle2 size={16} />
                  </span>
                  <div>
                    Si Android demande l’autorisation, activez <strong>« Autoriser depuis cette source »</strong> puis touchez <strong>Installer</strong>.
                  </div>
                </li>
              </ol>

              <div style={{ marginTop: 'auto', paddingTop: 14 }}>
                <a
                  href="/downloads/kedem-android.apk"
                  download="kedem-android.apk"
                  className="kedem-btn primary"
                  style={{ width: '100%', textDecoration: 'none' }}
                >
                  <Download size={18} />
                  Télécharger kedem-android.apk (v0.4.0)
                </a>
              </div>
            </article>

            {/* IOS PWA */}
            <article id="ios" className="kedem-card landing-install-card">
              <div className="install-badge">iPhone &amp; iPad • PWA Safari (iOS 15+)</div>
              <h3 className="kedem-serif landing-h3">Installer la PWA sur iOS en 3 étapes</h3>
              <p className="landing-muted">
                Pas besoin d’App Store : Kédem s’installe directement depuis Safari avec icône sur l’écran d’accueil, lecture hors-ligne, rendu Liquid Glass et notifications Web Push (iOS 16.4+).
              </p>

              <ol className="install-steps">
                <li>
                  <span className="step-icon">
                    <Smartphone size={16} />
                  </span>
                  <div>
                    <strong>Ouvrez Kédem dans Safari</strong> (ne pas utiliser le navigateur intégré de WhatsApp ou Instagram).
                  </div>
                </li>
                <li>
                  <span className="step-icon">
                    <Share size={16} />
                  </span>
                  <div>
                    Touchez le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut) en bas de l’écran Safari.
                  </div>
                </li>
                <li>
                  <span className="step-icon">
                    <PlusSquare size={16} />
                  </span>
                  <div>
                    Faites défiler, touchez <strong>« Sur l’écran d’accueil »</strong> puis <strong>Ajouter</strong>. L’icône <strong>Kédem</strong> apparaît sur votre iPhone.
                  </div>
                </li>
              </ol>

              <div className="ios-check-note">
                <CheckCircle2 size={16} color="var(--accent)" />
                <span>Une fois ouverte depuis l’icône, l’application se lance directement en plein écran.</span>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: 14 }}>
                <Link href="/app" className="kedem-btn primary" style={{ width: '100%', textDecoration: 'none' }}>
                  Ouvrir Kédem (version iOS / Web)
                  <ArrowRight size={16} />
                </Link>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-wrap landing-footer-inner">
          <div>
            <strong className="kedem-serif">Kédem</strong> — <em>קֶדֶם</em> (L’Orient, la lumière du matin).
            <p className="landing-footer-credit">
              Textes FR : <em>Sainte Bible néo-Crampon Libre</em> (© 2022 Fraternité de Tibériade, licence CC BY-SA 4.0). Textes EN : <em>World English Bible Catholic Edition</em> (Domaine public).
            </p>
          </div>
          <div className="kedem-pill-row">
            <Link href="/app" className="landing-nav-link">
              Application
            </Link>
            <Link href="/confidentialite" className="landing-nav-link">
              Confidentialité
            </Link>
            <Link href="/conditions" className="landing-nav-link">
              Conditions &amp; Droits
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
