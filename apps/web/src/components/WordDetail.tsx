import {
  ArrowLeft,
  BookMarked,
  CalendarDays,
  Edit3,
  ExternalLink,
  Heart,
  MessageSquareQuote,
  Trash2,
  Volume2,
} from "lucide-react";
import type { WordEntry, WordStatus } from "@lml/contracts";

interface WordDetailProps {
  word?: WordEntry | undefined;
  mobileOpen: boolean;
  onBack(): void;
  onEdit(word: WordEntry): void;
  onDelete(word: WordEntry): void;
  onSpeak(word: WordEntry): void;
  onFavorite(word: WordEntry): void;
  onStatus(word: WordEntry, status: WordStatus): void;
}

const statusLabel = { new: "New", learning: "Learning", known: "Known" } as const;

export function WordDetail({
  word,
  mobileOpen,
  onBack,
  onEdit,
  onDelete,
  onSpeak,
  onFavorite,
  onStatus,
}: WordDetailProps) {
  if (!word) {
    return (
      <aside className="word-detail word-detail--empty">
        <BookMarked size={34} />
        <h2>Select a word</h2>
        <p>Its translation, pronunciation and context will stay right here — no popups.</p>
      </aside>
    );
  }

  const primary = word.translations.find((item) => item.isPrimary) ?? word.translations[0];
  const alternatives = word.translations.filter((item) => item.id !== primary?.id);

  return (
    <aside className={`word-detail ${mobileOpen ? "is-mobile-open" : ""}`}>
      <header className="detail-toolbar">
        <button className="icon-button detail-back" onClick={onBack} aria-label="Back to list">
          <ArrowLeft size={20} />
        </button>
        <span className="language-pair">{word.sourceLanguage.toUpperCase()} → {word.targetLanguage.toUpperCase()}</span>
        <div className="detail-toolbar__actions">
          <button className="icon-button" onClick={() => onEdit(word)} aria-label="Edit word"><Edit3 size={18} /></button>
          <button className="icon-button icon-button--danger" onClick={() => onDelete(word)} aria-label="Delete word"><Trash2 size={18} /></button>
        </div>
      </header>

      <div className="detail-scroll">
        <section className="word-hero">
          <div className="word-hero__topline">
            <span className={`status-pill status-pill--${word.status}`}>{statusLabel[word.status]}</span>
            <button
              className={`favorite-button ${word.favorite ? "is-active" : ""}`}
              onClick={() => onFavorite(word)}
              aria-label={word.favorite ? "Remove from favorites" : "Add to favorites"}
            >
              <Heart size={20} fill={word.favorite ? "currentColor" : "none"} />
            </button>
          </div>
          <h2>{word.term}</h2>
          <div className="pronunciation">
            <span>{word.phonetic || "Pronunciation available on demand"}</span>
            <button className="icon-button icon-button--accent" onClick={() => onSpeak(word)} aria-label={`Pronounce ${word.term}`}>
              <Volume2 size={19} />
            </button>
          </div>
          <p className="primary-translation">{primary?.text ?? "No translation"}</p>
          {alternatives.length > 0 && (
            <div className="translation-chips">
              {alternatives.map((translation) => <span key={translation.id}>{translation.text}</span>)}
            </div>
          )}
        </section>

        <section className="detail-section">
          <div className="section-heading"><span>Knowledge</span><small>Move the word as it becomes yours</small></div>
          <div className="status-control">
            {(["new", "learning", "known"] as WordStatus[]).map((status) => (
              <button key={status} className={word.status === status ? "is-active" : ""} onClick={() => onStatus(word, status)}>
                {statusLabel[status]}
              </button>
            ))}
          </div>
        </section>

        <section className="detail-section">
          <div className="section-heading"><span><MessageSquareQuote size={16} /> Context</span><small>Where this word became useful</small></div>
          {word.contexts.length === 0 ? (
            <p className="muted-copy">No context saved yet. Add a sentence instead of memorizing the word in isolation.</p>
          ) : (
            <div className="contexts-list">
              {word.contexts.map((context) => (
                <blockquote key={context.id}>
                  <p>{context.sourceText}</p>
                  {context.translatedText && <footer>{context.translatedText}</footer>}
                  {context.sourceUrl && <a href={context.sourceUrl} target="_blank" rel="noreferrer">Source <ExternalLink size={13} /></a>}
                </blockquote>
              ))}
            </div>
          )}
        </section>

        {word.note && (
          <section className="detail-section">
            <div className="section-heading"><span>Personal note</span></div>
            <p className="personal-note">{word.note}</p>
          </section>
        )}

        <footer className="word-meta">
          <span><CalendarDays size={14} /> Added {new Date(word.createdAt).toLocaleDateString()}</span>
          <span>Encountered {word.encounterCount}×</span>
        </footer>
      </div>
    </aside>
  );
}
