import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WordEntry } from "@lml/contracts";
import { WordDetail } from "./WordDetail.js";

const word: WordEntry = {
  id: "word-1",
  term: "saw",
  normalizedTerm: "saw",
  sourceLanguage: "en",
  targetLanguage: "uk",
  phonetic: "/sɔː/",
  audioUrl: "",
  note: "Past tense depends on context.",
  status: "learning",
  favorite: false,
  encounterCount: 3,
  createdAt: "2026-12-10T00:00:00.000Z",
  updatedAt: "2026-12-10T00:00:00.000Z",
  translations: [{ id: "translation-1", text: "бачив", isPrimary: true }],
  contexts: [
    {
      id: "context-1",
      sourceText: "I saw it in your eyes.",
      translatedText: "Я побачив це у твоїх очах.",
      sourceUrl: "",
    },
  ],
};

const handlers = {
  onBack: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onSpeak: vi.fn(),
  onFavorite: vi.fn(),
  onStatus: vi.fn(),
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("WordDetail", () => {
  it("keeps meaning and context in one stable panel", () => {
    render(<WordDetail word={word} mobileOpen={false} {...handlers} />);

    expect(screen.getByRole("heading", { name: "saw" })).toBeInTheDocument();
    expect(screen.getByText("бачив")).toBeInTheDocument();
    expect(screen.getByText("I saw it in your eyes.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("changes knowledge status without opening another surface", () => {
    render(<WordDetail word={word} mobileOpen={false} {...handlers} />);
    fireEvent.click(screen.getByRole("button", { name: "Known" }));
    expect(handlers.onStatus).toHaveBeenCalledWith(word, "known");
  });
});
