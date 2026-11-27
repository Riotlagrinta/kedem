'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Download, Image as ImageIcon, NotebookPen, Search } from 'lucide-react';
import { CATHOLIC_CANON, type BookCode, type Verse } from '@kedem/shared';
import {
  downloadAllBooksOffline,
  getAllUserItems,
  getVersesByBook,
  saveVerseNote,
  searchVersesOffline,
  setHighlight,
  toggleBookmark,
  type HighlightColor,
  type LocalUserItem,
} from '@/lib/db';
import { ShareCardModal } from './ShareCardModal';

interface BibleTabProps {
  language: 'fr' | 'en';
  fontSize: 'sm' | 'md' | 'lg';
  onChangeFontSize: (size: 'sm' | 'md' | 'lg') => void;
}

const FONT_SIZE_CSS: Record<'sm' | 'md' | 'lg', string> = {
  sm: '0.94rem',
  md: '1.05rem',
  lg: '1.22rem',
};

const HIGHLIGHT_OPTIONS: { color: HighlightColor; hex: string; label: string }[] = [
  { color: 'gold', hex: '#E8BE5A', label: 'Or' },
  { color: 'lapis', hex: '#3B6FD8', label: 'Lapis' },
  { color: 'olive', hex: '#4F8A4B', label: 'Olive' },
  { color: 'terracotta', hex: '#C66B49', label: 'Terre' },
];

export function BibleTab({ language, fontSize, onChangeFontSize }: BibleTabProps) {
  const [testament, setTestament] = useState<'Ancien' | 'Nouveau'>('Nouveau');
  const [selectedBook, setSelectedBook] = useState<BookCode>('JHN');
  const [selectedChapter, setSelectedChapter] = useState<number>(1);
  const [query, setQuery] = useState('');
  const [verses, setVerses] = useState<Verse[]>([]);
  const [userItems, setUserItems] = useState<LocalUserItem[]>([]);
  const [activeNoteRef, setActiveNoteRef] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [shareVerse, setShareVerse] = useState<Verse | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<string>('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setStatus('loading');
        const [loadedVerses, items] = await Promise.all([
          query.trim()
            ? searchVersesOffline(query, language)
            : getVersesByBook(selectedBook, language),
          getAllUserItems(),
        ]);
        if (!active) return;
        setVerses(loadedVerses);
        setUserItems(items);
        setStatus('ready');
      } catch {
        if (active) setStatus('error');
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [selectedBook, query, language]);

  const chapters = useMemo(() => {
    const nums = Array.from(new Set(verses.map((v) => v.chapterNumber))).sort((a, b) => a - b);
    return nums;
  }, [verses]);

  useEffect(() => {
    if (!query.trim() && chapters.length > 0 && !chapters.includes(selectedChapter)) {
      setSelectedChapter(chapters[0]);
    }
  }, [chapters, selectedChapter, query]);

  const displayedVerses = useMemo(() => {
    if (query.trim()) return verses;
    return verses.filter((v) => v.chapterNumber === selectedChapter);
  }, [verses, query, selectedChapter]);

  const itemsByKey = useMemo(() => new Map(userItems.map((i) => [i.key, i])), [userItems]);

  async function refreshUserItems() {
    setUserItems(await getAllUserItems());
  }

  async function handleToggleBookmark(verse: Verse) {
    const ref = `${verse.bookCode}:${verse.chapterNumber}:${verse.verseNumber}`;
    await toggleBookmark(ref);
    await refreshUserItems();
  }

  async function handleHighlight(verse: Verse, color: HighlightColor) {
    const ref = `${verse.bookCode}:${verse.chapterNumber}:${verse.verseNumber}`;
    const current = itemsByKey.get(`highlight:${ref}`)?.color;
    await setHighlight(ref, current === color ? null : color);
    await refreshUserItems();
  }

  function openNoteEditor(verse: Verse) {
    const ref = `${verse.bookCode}:${verse.chapterNumber}:${verse.verseNumber}`;
    if (activeNoteRef === ref) {
      setActiveNoteRef(null);
      return;
    }
    setActiveNoteRef(ref);
    setNoteDraft(itemsByKey.get(`note:${ref}`)?.noteText ?? '');
  }

  async function handleSaveNote(ref: string) {
    await saveVerseNote(ref, noteDraft);
    await refreshUserItems();
    setActiveNoteRef(null);
  }

  async function handleDownloadAll() {
    setDownloadProgress('Téléchargement des 73 livres...');
    const total = await downloadAllBooksOffline(language, (done, max) => {
      setDownloadProgress(`Mise en cache hors-ligne : ${done}/${max} livres`);
    });
    setDownloadProgress(`73 livres prêts hors-ligne (${total} paquets vérifiés).`);
  }

  const filteredBooks = CATHOLIC_CANON.filter((b) => b.testament === testament);

  return (
    <section aria-label="Bible catholique à 73 livres">
      <div className="kedem-card">
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: 14, color: 'var(--ink-muted)' }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher (ex: Jean 3, 16 ou espérance)..."
            aria-label="Rechercher un verset ou une référence"
            className="kedem-input"
            style={{ paddingLeft: 36 }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <div className="kedem-pill-row">
            <button
              type="button"
              className={`kedem-btn ${testament === 'Ancien' ? 'active' : ''}`}
              onClick={() => setTestament('Ancien')}
            >
              Ancien (46)
            </button>
            <button
              type="button"
              className={`kedem-btn ${testament === 'Nouveau' ? 'active' : ''}`}
              onClick={() => setTestament('Nouveau')}
            >
              Nouveau (27)
            </button>
          </div>

          <div className="kedem-pill-row">
            {(['sm', 'md', 'lg'] as const).map((sz, i) => (
              <button
                key={sz}
                type="button"
                className={`kedem-btn ${fontSize === sz ? 'active' : ''}`}
                style={{ minHeight: 36, padding: '0 10px', fontSize: '0.78rem' }}
                onClick={() => onChangeFontSize(sz)}
              >
                {i === 0 ? 'A−' : i === 1 ? 'A' : 'A+'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6, marginBottom: 8 }}>
          {filteredBooks.map((book) => (
            <button
              key={book.code}
              type="button"
              className={`kedem-btn ${selectedBook === book.code && !query ? 'primary' : ''}`}
              style={{ flexShrink: 0, fontSize: '0.8rem', minHeight: 38 }}
              onClick={() => {
                setQuery('');
                setSelectedBook(book.code);
                setSelectedChapter(1);
              }}
            >
              {language === 'fr' ? book.nameFr : book.nameEn}
              {book.isDeuterocanonical ? ' • Deut.' : ''}
            </button>
          ))}
        </div>

        {!query.trim() && chapters.length > 1 && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
            {chapters.map((ch) => (
              <button
                key={ch}
                type="button"
                className={`kedem-btn ${selectedChapter === ch ? 'active' : ''}`}
                style={{ flexShrink: 0, minHeight: 34, minWidth: 40, padding: '0 10px', fontSize: '0.78rem' }}
                onClick={() => setSelectedChapter(ch)}
              >
                {ch}
              </button>
            ))}
          </div>
        )}

        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="kedem-btn"
            style={{ minHeight: 36, fontSize: '0.78rem' }}
            onClick={handleDownloadAll}
          >
            <Download size={14} />
            Tout charger hors-ligne (73 livres)
          </button>
          {downloadProgress && (
            <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{downloadProgress}</span>
          )}
        </div>
      </div>

      <div className="kedem-card">
        {status === 'loading' && (
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Chargement depuis IndexedDB...</p>
        )}
        {status === 'error' && (
          <p style={{ margin: 0, color: 'var(--liturgical)' }}>
            Impossible d’accéder au stockage hors-ligne IndexedDB.
          </p>
        )}
        {status === 'ready' && displayedVerses.length === 0 && (
          <p style={{ margin: 0, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
            Aucun verset trouvé pour cette recherche.
          </p>
        )}
        {status === 'ready' && displayedVerses.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {displayedVerses.map((v) => {
              const ref = `${v.bookCode}:${v.chapterNumber}:${v.verseNumber}`;
              const isSaved = itemsByKey.has(`bookmark:${ref}`);
              const highlight = itemsByKey.get(`highlight:${ref}`)?.color;
              const existingNote = itemsByKey.get(`note:${ref}`)?.noteText;
              const isEditingNote = activeNoteRef === ref;

              return (
                <div
                  key={v.id}
                  className={highlight ? `hl-${highlight}` : undefined}
                  style={{
                    padding: '10px 10px 12px',
                    borderRadius: 12,
                    borderBottom: '1px solid var(--card-border)',
                  }}
                >
                  <p
                    className="kedem-serif"
                    style={{ margin: '0 0 8px', lineHeight: 1.7, fontSize: FONT_SIZE_CSS[fontSize] }}
                  >
                    <span className="verse-num">
                      {v.bookName} {v.chapterNumber},{v.verseNumber}
                    </span>
                    {v.text}
                  </p>

                  {existingNote && !isEditingNote && (
                    <p style={{ margin: '0 0 8px', fontSize: '0.82rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                      Note : {existingNote}
                    </p>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {HIGHLIGHT_OPTIONS.map((opt) => (
                        <button
                          key={opt.color}
                          type="button"
                          aria-label={`Surligner en ${opt.label}`}
                          onClick={() => handleHighlight(v, opt.color)}
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            border: highlight === opt.color ? '2px solid var(--ink)' : '1px solid var(--card-border)',
                            backgroundColor: opt.hex,
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        aria-label="Ajouter une note"
                        className={`kedem-btn ${existingNote ? 'active' : ''}`}
                        style={{ minHeight: 36, minWidth: 38, padding: '0 10px' }}
                        onClick={() => openNoteEditor(v)}
                      >
                        <NotebookPen size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Créer une carte image"
                        className="kedem-btn"
                        style={{ minHeight: 36, minWidth: 38, padding: '0 10px' }}
                        onClick={() => setShareVerse(v)}
                      >
                        <ImageIcon size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={isSaved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                        className={`kedem-btn ${isSaved ? 'active' : ''}`}
                        style={{ minHeight: 36, minWidth: 38, padding: '0 10px' }}
                        onClick={() => handleToggleBookmark(v)}
                      >
                        <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {isEditingNote && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Votre méditation personnelle sur ce verset..."
                        className="kedem-input"
                        style={{ padding: 10, minHeight: 68 }}
                      />
                      <div className="kedem-pill-row">
                        <button
                          type="button"
                          className="kedem-btn primary"
                          style={{ minHeight: 36, fontSize: '0.8rem' }}
                          onClick={() => handleSaveNote(ref)}
                        >
                          Enregistrer la note
                        </button>
                        <button
                          type="button"
                          className="kedem-btn"
                          style={{ minHeight: 36, fontSize: '0.8rem' }}
                          onClick={() => setActiveNoteRef(null)}
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {shareVerse && (
        <ShareCardModal
          verseText={shareVerse.text}
          referenceLabel={`${shareVerse.bookName} ${shareVerse.chapterNumber}, ${shareVerse.verseNumber}`}
          onClose={() => setShareVerse(null)}
        />
      )}
    </section>
  );
}
