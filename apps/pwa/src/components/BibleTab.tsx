'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  NotebookPen,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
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
  sm: '0.96rem',
  md: '1.08rem',
  lg: '1.24rem',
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
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<'books' | 'chapters'>('books');
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [verses, setVerses] = useState<Verse[]>([]);
  const [userItems, setUserItems] = useState<LocalUserItem[]>([]);
  const [selectedVerseRef, setSelectedVerseRef] = useState<string | null>(null);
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

  const currentBookMeta = useMemo(
    () => CATHOLIC_CANON.find((b) => b.code === selectedBook) ?? CATHOLIC_CANON[0],
    [selectedBook],
  );

  const chapters = useMemo(
    () => Array.from(new Set(verses.map((v) => v.chapterNumber))).sort((a, b) => a - b),
    [verses],
  );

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
  const filteredBooks = useMemo(
    () => CATHOLIC_CANON.filter((b) => b.testament === testament),
    [testament],
  );

  const chapterIndex = chapters.indexOf(selectedChapter);
  const prevChapter = chapterIndex > 0 ? chapters[chapterIndex - 1] : null;
  const nextChapter =
    chapterIndex >= 0 && chapterIndex < chapters.length - 1 ? chapters[chapterIndex + 1] : null;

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

  function goToChapter(ch: number) {
    setSelectedChapter(ch);
    setSelectedVerseRef(null);
    setActiveNoteRef(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const bookLabel = language === 'fr' ? currentBookMeta.nameFr : currentBookMeta.nameEn;

  return (
    <section aria-label="Bible catholique à 73 livres">
      {/* Barre de lecture compacte */}
      <div
        className="kedem-card"
        style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button
            type="button"
            className="kedem-btn active"
            style={{ minHeight: 40, padding: '0 14px', fontSize: '0.92rem' }}
            onClick={() => {
              setPickerStep('books');
              setPickerOpen(true);
            }}
          >
            <BookOpen size={16} />
            <span>
              {bookLabel} {query.trim() ? '' : selectedChapter}
            </span>
            <ChevronDown size={16} />
          </button>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              aria-label="Rechercher dans la Bible"
              className={`kedem-btn ${searchOpen || query.trim() ? 'active' : ''}`}
              style={{ minHeight: 40, minWidth: 42, padding: '0 10px' }}
              onClick={() => {
                setSearchOpen((v) => !v);
                setSettingsOpen(false);
              }}
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              aria-label="Taille du texte et téléchargement hors-ligne"
              className={`kedem-btn ${settingsOpen ? 'active' : ''}`}
              style={{ minHeight: 40, minWidth: 42, padding: '0 10px' }}
              onClick={() => {
                setSettingsOpen((v) => !v);
                setSearchOpen(false);
              }}
            >
              <SlidersHorizontal size={16} />
            </button>
          </div>
        </div>

        {(searchOpen || query.trim().length > 0) && (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 12, top: 13, color: 'var(--ink-muted)' }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedVerseRef(null);
                }}
                placeholder="Ex : Jean 3, 16 ou espérance..."
                aria-label="Rechercher un verset ou une référence"
                className="kedem-input"
                style={{ paddingLeft: 34 }}
              />
            </div>
            {query.trim() && (
              <button
                type="button"
                className="kedem-btn"
                style={{ minHeight: 40, padding: '0 10px' }}
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}

        {settingsOpen && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              paddingTop: 6,
              borderTop: '1px solid var(--card-border)',
            }}
          >
            <div className="kedem-pill-row">
              {(['sm', 'md', 'lg'] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  className={`kedem-btn ${fontSize === sz ? 'active' : ''}`}
                  style={{ minHeight: 36, padding: '0 12px', fontSize: '0.8rem' }}
                  onClick={() => onChangeFontSize(sz)}
                >
                  {i === 0 ? 'A−' : i === 1 ? 'A' : 'A+'}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="kedem-btn"
              style={{ minHeight: 36, fontSize: '0.78rem' }}
              onClick={handleDownloadAll}
            >
              <Download size={14} />
              Tout charger (73 livres)
            </button>
            {downloadProgress && (
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', width: '100%' }}>
                {downloadProgress}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Corps de lecture fluide */}
      <article className="kedem-card" style={{ padding: '20px 18px' }}>
        <header style={{ marginBottom: 14, borderBottom: '1px solid var(--card-border)', paddingBottom: 10 }}>
          <h2 className="kedem-serif" style={{ margin: 0, fontSize: '1.22rem' }}>
            {query.trim()
              ? `Résultats pour « ${query.trim()} »`
              : `${bookLabel} — Chapitre ${selectedChapter}`}
          </h2>
          {!query.trim() && (
            <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              Touchez un verset pour le surligner, noter ou partager.
            </p>
          )}
        </header>

        {status === 'loading' && (
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Chargement des Écritures...</p>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {displayedVerses.map((v) => {
              const ref = `${v.bookCode}:${v.chapterNumber}:${v.verseNumber}`;
              const isSelected = selectedVerseRef === ref;
              const isSaved = itemsByKey.has(`bookmark:${ref}`);
              const highlight = itemsByKey.get(`highlight:${ref}`)?.color;
              const existingNote = itemsByKey.get(`note:${ref}`)?.noteText;
              const isEditingNote = activeNoteRef === ref;

              return (
                <div
                  key={v.id}
                  className={highlight ? `hl-${highlight}` : undefined}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 12,
                    border: isSelected ? '1px solid var(--accent)' : '1px solid transparent',
                    backgroundColor: isSelected && !highlight ? 'rgba(232, 190, 90, 0.08)' : undefined,
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <p
                    className="kedem-serif"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedVerseRef((cur) => (cur === ref ? null : ref));
                      if (isEditingNote) setActiveNoteRef(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedVerseRef((cur) => (cur === ref ? null : ref));
                      }
                    }}
                    style={{
                      margin: 0,
                      lineHeight: 1.78,
                      fontSize: FONT_SIZE_CSS[fontSize],
                      cursor: 'pointer',
                    }}
                  >
                    <span className="verse-num">
                      {query.trim() ? `${v.bookName} ${v.chapterNumber},${v.verseNumber}` : v.verseNumber}
                    </span>
                    {v.text}
                    {isSaved && (
                      <Bookmark
                        size={12}
                        fill="currentColor"
                        style={{ display: 'inline', marginLeft: 6, verticalAlign: 'middle', color: 'var(--accent)' }}
                      />
                    )}
                  </p>

                  {existingNote && !isEditingNote && (
                    <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                      Note : {existingNote}
                    </p>
                  )}

                  {isSelected && (
                    <div
                      style={{
                        marginTop: 10,
                        paddingTop: 8,
                        borderTop: '1px solid var(--card-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        flexWrap: 'wrap',
                      }}
                    >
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
                  )}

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
                          Enregistrer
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

        {/* Navigation continue fin de chapitre */}
        {!query.trim() && chapters.length > 1 && (
          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--card-border)',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <button
              type="button"
              className="kedem-btn"
              disabled={prevChapter === null}
              onClick={() => prevChapter !== null && goToChapter(prevChapter)}
              style={{ flex: 1, opacity: prevChapter === null ? 0.4 : 1 }}
            >
              <ChevronLeft size={16} />
              {prevChapter !== null ? `Chapitre ${prevChapter}` : 'Début'}
            </button>
            <button
              type="button"
              className="kedem-btn primary"
              disabled={nextChapter === null}
              onClick={() => nextChapter !== null && goToChapter(nextChapter)}
              style={{ flex: 1, opacity: nextChapter === null ? 0.4 : 1 }}
            >
              {nextChapter !== null ? `Chapitre ${nextChapter}` : 'Fin du livre'}
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </article>

      {/* Modale grille Livres -> Chapitres */}
      {pickerOpen && (
        <div className="kedem-modal-backdrop" role="dialog" aria-modal="true" aria-label="Choisir un livre et un chapitre">
          <div className="kedem-modal" style={{ maxHeight: '85dvh', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>
                {pickerStep === 'books' ? 'Choisir un livre (73 livres)' : `${bookLabel} — Chapitre`}
              </strong>
              <button
                type="button"
                className="kedem-btn"
                style={{ minHeight: 36, padding: '0 10px' }}
                onClick={() => setPickerOpen(false)}
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            {pickerStep === 'books' ? (
              <>
                <div className="kedem-pill-row">
                  <button
                    type="button"
                    className={`kedem-btn ${testament === 'Nouveau' ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setTestament('Nouveau')}
                  >
                    Nouveau (27)
                  </button>
                  <button
                    type="button"
                    className={`kedem-btn ${testament === 'Ancien' ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setTestament('Ancien')}
                  >
                    Ancien (46)
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 8,
                    overflowY: 'auto',
                    paddingRight: 2,
                  }}
                >
                  {filteredBooks.map((book) => (
                    <button
                      key={book.code}
                      type="button"
                      className={`kedem-btn ${selectedBook === book.code ? 'primary' : ''}`}
                      style={{
                        justifyContent: 'space-between',
                        minHeight: 42,
                        padding: '6px 10px',
                        fontSize: '0.82rem',
                        textAlign: 'left',
                      }}
                      onClick={() => {
                        setQuery('');
                        setSelectedBook(book.code);
                        setSelectedChapter(1);
                        setSelectedVerseRef(null);
                        setPickerStep('chapters');
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {language === 'fr' ? book.nameFr : book.nameEn}
                      </span>
                      {book.isDeuterocanonical && (
                        <span style={{ fontSize: '0.68rem', opacity: 0.8 }}>Deut.</span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="kedem-btn"
                  style={{ alignSelf: 'flex-start', minHeight: 36, fontSize: '0.82rem' }}
                  onClick={() => setPickerStep('books')}
                >
                  <ChevronLeft size={15} />
                  Changer de livre
                </button>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                    gap: 8,
                    overflowY: 'auto',
                  }}
                >
                  {(chapters.length > 0 ? chapters : [1]).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      className={`kedem-btn ${selectedChapter === ch ? 'primary' : ''}`}
                      style={{ minHeight: 42, padding: 0, fontSize: '0.9rem' }}
                      onClick={() => {
                        goToChapter(ch);
                        setPickerOpen(false);
                      }}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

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
