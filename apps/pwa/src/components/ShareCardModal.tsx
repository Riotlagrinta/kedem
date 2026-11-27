'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';

type CardStyle = 'soleil' | 'etoiles' | 'lapis';

interface ShareCardModalProps {
  verseText: string;
  referenceLabel: string;
  onClose: () => void;
}

const STYLE_CONFIG: Record<
  CardStyle,
  { label: string; bgTop: string; bgBottom: string; text: string; accent: string }
> = {
  soleil: {
    label: 'Soleil d’Orient',
    bgTop: '#FFFDF5',
    bgBottom: '#F9F2DA',
    text: '#221B10',
    accent: '#8F5C10',
  },
  etoiles: {
    label: 'Nuit Étoilée',
    bgTop: '#0B1533',
    bgBottom: '#091024',
    text: '#F3EFE2',
    accent: '#E8BE5A',
  },
  lapis: {
    label: 'Lapis Royal',
    bgTop: '#1D3F8F',
    bgBottom: '#0F2458',
    text: '#FFFDF5',
    accent: '#E8BE5A',
  },
};

function drawVerseCard(
  canvas: HTMLCanvasElement,
  verseText: string,
  referenceLabel: string,
  styleKey: CardStyle,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;

  const theme = STYLE_CONFIG[styleKey];
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Cadre discret
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, width - 112, height - 112);
  ctx.globalAlpha = 1;

  // Monogramme Kédem
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ק  KÉDEM', width / 2, 165);

  // Découpage du texte en lignes
  ctx.fillStyle = theme.text;
  ctx.font = '48px Georgia, serif';
  const maxWidth = width - 200;
  const words = verseText.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  const visibleLines = lines.slice(0, 12);
  if (lines.length > 12) {
    visibleLines[11] = `${visibleLines[11].slice(0, -3)}…`;
  }

  const lineHeight = 72;
  const startY = Math.max(320, (height - visibleLines.length * lineHeight) / 2);
  visibleLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, startY + idx * lineHeight);
  });

  // Référence et pied de carte
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText(referenceLabel, width / 2, height - 185);

  ctx.globalAlpha = 0.72;
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Parole & Prière quotidienne', width / 2, height - 120);
  ctx.globalAlpha = 1;
}

export function ShareCardModal({ verseText, referenceLabel, onClose }: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [styleKey, setStyleKey] = useState<CardStyle>('soleil');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (canvasRef.current) {
      drawVerseCard(canvasRef.current, verseText, referenceLabel, styleKey);
    }
  }, [verseText, referenceLabel, styleKey]);

  function handleDownload() {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `kedem-${referenceLabel.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}.png`;
    link.click();
    setFeedback('Image PNG téléchargée.');
  }

  async function handleShareImage() {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'kedem-verset.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: referenceLabel,
            text: `${referenceLabel} — Kédem`,
          });
          return;
        } catch {
          // Annulé
        }
      }
      handleDownload();
    }, 'image/png');
  }

  return (
    <div className="kedem-modal-backdrop" role="dialog" aria-modal="true" aria-label="Carte verset WhatsApp">
      <div className="kedem-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <strong style={{ fontSize: '1rem' }}>Studio Carte Verset</strong>
          <button type="button" className="kedem-btn" onClick={onClose} aria-label="Fermer">
            <X size={16} />
          </button>
        </div>

        <div className="kedem-pill-row" style={{ marginBottom: 12 }}>
          {(Object.keys(STYLE_CONFIG) as CardStyle[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`kedem-btn ${styleKey === key ? 'primary' : ''}`}
              style={{ fontSize: '0.78rem', minHeight: 38 }}
              onClick={() => setStyleKey(key)}
            >
              {STYLE_CONFIG[key].label}
            </button>
          ))}
        </div>

        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: 'auto',
            borderRadius: 16,
            border: '1px solid var(--card-border)',
            marginBottom: 12,
          }}
        />

        <div className="kedem-pill-row">
          <button type="button" className="kedem-btn primary" onClick={handleShareImage}>
            <Share2 size={16} />
            Partager (WhatsApp / Statut)
          </button>
          <button type="button" className="kedem-btn" onClick={handleDownload}>
            <Download size={16} />
            PNG
          </button>
        </div>

        {feedback && (
          <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{feedback}</p>
        )}
      </div>
    </div>
  );
}
