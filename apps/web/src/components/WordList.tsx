import { Heart, Search, SlidersHorizontal, Volume2 } from "lucide-react";
import type { WordEntry, WordStatus } from "@lml/contracts";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

interface WordListProps {
  words: WordEntry[];
  selectedId?: string | undefined;
  highlightedId?: string | undefined;
  query: string;
  letter?: string | undefined;
  sort: "alphabetical" | "recent" | "encounters";
  status?: WordStatus | undefined;
  total: number;
  page: number;
  pageCount: number;
  loading: boolean;
  searchRef: React.RefObject<HTMLInputElement | null>;
  onQuery(value: string): void;
  onLetter(value?: string): void;
  onSort(value: "alphabetical" | "recent" | "encounters"): void;
  onSelect(word: WordEntry): void;
  onPage(page: number): void;
  onSpeak(word: WordEntry): void;
}

const statusLabel = {
  new: "New",
  learning: "Learning",
  known: "Known",
} as const;

export function WordList({
  words,
  selectedId,
  highlightedId,
  query,
  letter,
  sort,
  status,
  total,
  page,
  pageCount,
  loading,
  searchRef,
  onQuery,
  onLetter,
  onSort,
  onSelect,
  onPage,
  onSpeak,
}: WordListProps) {
  return (
    <section className="word-browser" aria-label="Word library">
      <header className="browser-header">
        <div>
          <p className="eyebrow">Personal vocabulary</p>
          <h1>{status ? statusLabel[status] : "Your lexicon"}</h1>
        </div>
        <p className="result-count">
          {total.toLocaleString()} {total === 1 ? "entry" : "entries"}
        </p>
      </header>

      <div className="search-row">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search words or translations…"
            aria-label="Search words or translations"
          />
          <kbd>Ctrl K</kbd>
        </label>
        <label className="sort-field">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span className="sr-only">Sort words</span>
          <select
            value={sort}
            onChange={(event) => onSort(event.target.value as typeof sort)}
          >
            <option value="alphabetical">A–Z</option>
            <option value="recent">Newest</option>
            <option value="encounters">Most encountered</option>
          </select>
        </label>
      </div>

      <div className="alphabet" aria-label="Filter by first letter">
        <button
          className={!letter ? "is-active" : ""}
          onClick={() => onLetter(undefined)}
        >
          All
        </button>
        {alphabet.map((item) => (
          <button
            key={item}
            className={letter === item.toLowerCase() ? "is-active" : ""}
            onClick={() => onLetter(item.toLowerCase())}
          >
            {item}
          </button>
        ))}
      </div>

      <div
        className={`word-list ${loading ? "is-loading" : ""}`}
        aria-live="polite"
      >
        {!loading && words.length === 0 && (
          <div className="empty-state">
            <span>Ø</span>
            <h2>No words here yet</h2>
            <p>
              Change the filters or add the first word to this part of your
              lexicon.
            </p>
          </div>
        )}
        {words.map((word) => (
          <article
            key={word.id}
            className={`word-row ${selectedId === word.id ? "is-selected" : ""} ${highlightedId === word.id ? "is-newly-added" : ""}`}
            onClick={() => onSelect(word)}
          >
            <button className="word-row__main" onClick={() => onSelect(word)}>
              <span className="word-row__term">{word.term}</span>
              <span className="word-row__translation">
                {word.translations.find((item) => item.isPrimary)?.text ??
                  word.translations[0]?.text}
              </span>
            </button>
            <span className={`status-pill status-pill--${word.status}`}>
              {statusLabel[word.status]}
            </span>
            {word.encounterCount > 1 && (
              <span className="encounter-count">×{word.encounterCount}</span>
            )}
            {word.favorite && (
              <Heart
                className="word-row__favorite"
                size={15}
                fill="currentColor"
              />
            )}
            <button
              className="icon-button icon-button--ghost"
              aria-label={`Pronounce ${word.term}`}
              onClick={(event) => {
                event.stopPropagation();
                onSpeak(word);
              }}
            >
              <Volume2 size={17} />
            </button>
          </article>
        ))}
      </div>

      {pageCount > 1 && (
        <footer className="pagination">
          <button disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </button>
          <span>
            {page} / {pageCount}
          </span>
          <button disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
            Next
          </button>
        </footer>
      )}
    </section>
  );
}
