import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WordEntry } from "@lml/contracts";
import { WordEditor } from "./WordEditor.js";

const word: WordEntry = {
  id: "word-1",
  term: "resilient",
  normalizedTerm: "resilient",
  sourceLanguage: "en",
  targetLanguage: "uk",
  phonetic: "",
  audioUrl: "",
  note: "",
  status: "learning",
  favorite: false,
  encounterCount: 2,
  createdAt: "2026-12-10T00:00:00.000Z",
  updatedAt: "2026-12-10T00:00:00.000Z",
  translations: [{ id: "translation-1", text: "стійкий", isPrimary: true }],
  contexts: [
    {
      id: "context-1",
      sourceText: "She remained resilient.",
      translatedText: "Вона залишалася стійкою.",
      sourceUrl: "",
    },
    {
      id: "context-2",
      sourceText: "A resilient system recovers.",
      translatedText: "Стійка система відновлюється.",
      sourceUrl: "https://example.com",
    },
  ],
};

afterEach(cleanup);

describe("WordEditor", () => {
  it("keeps additional contexts when editing the primary context", () => {
    const onSave = vi.fn();
    render(
      <WordEditor
        open
        word={word}
        pending={false}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText("Sentence where you met it"), {
      target: { value: "She stayed resilient." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(onSave).toHaveBeenCalledOnce();
    expect(onSave.mock.calls[0]?.[0].contexts).toEqual([
      {
        sourceText: "She stayed resilient.",
        translatedText: "Вона залишалася стійкою.",
        sourceUrl: "",
      },
      {
        sourceText: "A resilient system recovers.",
        translatedText: "Стійка система відновлюється.",
        sourceUrl: "https://example.com",
      },
    ]);
  });
});
