import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WordEntry } from "@lml/contracts";
import { WordList } from "./WordList.js";

const newWord: WordEntry = {
  id: "new-word",
  term: "dog",
  normalizedTerm: "dog",
  sourceLanguage: "en",
  targetLanguage: "uk",
  phonetic: "/dɒɡ/",
  audioUrl: "",
  note: "",
  status: "new",
  favorite: false,
  encounterCount: 1,
  createdAt: "2026-12-10T00:00:00.000Z",
  updatedAt: "2026-12-10T00:00:00.000Z",
  translations: [{ id: "translation-1", text: "собака", isPrimary: true }],
  contexts: [],
};

afterEach(cleanup);

describe("WordList", () => {
  it("marks a newly-created word for immediate visual feedback", () => {
    render(
      <WordList
        words={[newWord]}
        selectedId="new-word"
        highlightedId="new-word"
        query=""
        sort="recent"
        total={1}
        page={1}
        pageCount={1}
        loading={false}
        searchRef={{ current: null }}
        onQuery={vi.fn()}
        onLetter={vi.fn()}
        onSort={vi.fn()}
        onSelect={vi.fn()}
        onPage={vi.fn()}
        onSpeak={vi.fn()}
      />,
    );

    expect(screen.getByText("dog").closest("article")).toHaveClass(
      "is-newly-added",
    );
  });
});
