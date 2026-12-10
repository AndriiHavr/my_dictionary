import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, Sparkles, X } from "lucide-react";
import type { WordEntry, WordInput, WordStatus } from "@lml/contracts";
import { api } from "../api.js";

interface WordEditorProps {
  open: boolean;
  word?: WordEntry | undefined;
  pending: boolean;
  error?: string | undefined;
  onClose(): void;
  onSave(input: WordInput): void;
}

const blankForm = {
  term: "",
  primaryTranslation: "",
  alternatives: "",
  phonetic: "",
  audioUrl: "",
  note: "",
  status: "new" as WordStatus,
  contextSource: "",
  contextTranslation: "",
};

export function WordEditor({ open, word, pending, error, onClose, onSave }: WordEditorProps) {
  const initial = useMemo(
    () =>
      word
        ? {
            term: word.term,
            primaryTranslation:
              word.translations.find((item) => item.isPrimary)?.text ??
              word.translations[0]?.text ??
              "",
            alternatives: word.translations
              .filter((item) => !item.isPrimary)
              .map((item) => item.text)
              .join("; "),
            phonetic: word.phonetic,
            audioUrl: word.audioUrl,
            note: word.note,
            status: word.status,
            contextSource: word.contexts[0]?.sourceText ?? "",
            contextTranslation: word.contexts[0]?.translatedText ?? "",
          }
        : blankForm,
    [word],
  );
  const [form, setForm] = useState(initial);
  const [enriching, setEnriching] = useState(false);
  const [enrichError, setEnrichError] = useState("");

  useEffect(() => setForm(initial), [initial, open]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open, onClose]);

  if (!open) return null;

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const enrich = async () => {
    if (!form.term.trim()) return;
    setEnriching(true);
    setEnrichError("");
    try {
      const result = await api.enrich(form.term.trim());
      setForm((current) => ({ ...current, ...result }));
    } catch {
      setEnrichError("Pronunciation was not found. You can still save the word.");
    } finally {
      setEnriching(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const alternatives = form.alternatives
      .split(";")
      .map((item) => item.trim())
      .filter(Boolean);
    onSave({
      term: form.term,
      sourceLanguage: word?.sourceLanguage ?? "en",
      targetLanguage: word?.targetLanguage ?? "uk",
      phonetic: form.phonetic,
      audioUrl: form.audioUrl,
      note: form.note,
      status: form.status,
      favorite: word?.favorite ?? false,
      encounterCount: word?.encounterCount ?? 1,
      translations: [form.primaryTranslation, ...alternatives].map((text, index) => ({
        text,
        isPrimary: index === 0,
      })),
      contexts: [
        ...(form.contextSource.trim()
          ? [
              {
                sourceText: form.contextSource,
                translatedText: form.contextTranslation,
                sourceUrl: word?.contexts[0]?.sourceUrl ?? "",
              },
            ]
          : []),
        ...(word?.contexts.slice(1).map(({ sourceText, translatedText, sourceUrl }) => ({
          sourceText,
          translatedText,
          sourceUrl,
        })) ?? []),
      ],
    });
  };

  return (
    <div className="editor-layer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="word-editor" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header>
          <div>
            <p className="eyebrow">{word ? "Refine entry" : "New memory"}</p>
            <h2 id="editor-title">{word ? `Edit “${word.term}”` : "Add a word"}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close editor"><X size={20} /></button>
        </header>
        <form onSubmit={submit}>
          <div className="editor-scroll">
            <section className="form-section">
              <span className="form-section__number">01</span>
              <div className="form-section__content">
                <h3>The word</h3>
                <label>
                  <span>English term</span>
                  <input autoFocus value={form.term} onChange={(event) => update("term", event.target.value)} placeholder="e.g. resilient" required />
                </label>
                <div className="pronunciation-fields">
                  <label>
                    <span>Phonetic</span>
                    <input value={form.phonetic} onChange={(event) => update("phonetic", event.target.value)} placeholder="/rɪˈzɪliənt/" />
                  </label>
                  <button className="button button--quiet" type="button" onClick={enrich} disabled={enriching || !form.term.trim()}>
                    {enriching ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
                    Find pronunciation
                  </button>
                </div>
                {enrichError && <p className="field-hint field-hint--warning">{enrichError}</p>}
              </div>
            </section>

            <section className="form-section">
              <span className="form-section__number">02</span>
              <div className="form-section__content">
                <h3>Meaning</h3>
                <label>
                  <span>Main translation</span>
                  <input value={form.primaryTranslation} onChange={(event) => update("primaryTranslation", event.target.value)} placeholder="стійкий" required />
                </label>
                <label>
                  <span>Alternatives <small>separate with ;</small></span>
                  <input value={form.alternatives} onChange={(event) => update("alternatives", event.target.value)} placeholder="витривалий; пружний" />
                </label>
              </div>
            </section>

            <section className="form-section">
              <span className="form-section__number">03</span>
              <div className="form-section__content">
                <h3>Context</h3>
                <label>
                  <span>Sentence where you met it</span>
                  <textarea value={form.contextSource} onChange={(event) => update("contextSource", event.target.value)} placeholder="She remained resilient through every setback." rows={3} />
                </label>
                <label>
                  <span>Context translation</span>
                  <textarea value={form.contextTranslation} onChange={(event) => update("contextTranslation", event.target.value)} placeholder="Вона залишалася стійкою попри кожну невдачу." rows={3} />
                </label>
              </div>
            </section>

            <section className="form-section">
              <span className="form-section__number">04</span>
              <div className="form-section__content">
                <h3>Your relationship</h3>
                <label>
                  <span>Knowledge status</span>
                  <select value={form.status} onChange={(event) => update("status", event.target.value)}>
                    <option value="new">New</option>
                    <option value="learning">Learning</option>
                    <option value="known">Known</option>
                  </select>
                </label>
                <label>
                  <span>Personal note</span>
                  <textarea value={form.note} onChange={(event) => update("note", event.target.value)} placeholder="A mnemonic, a warning, or anything that makes it yours." rows={4} />
                </label>
              </div>
            </section>
          </div>

          <footer className="editor-footer">
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button--quiet" type="button" onClick={onClose}>Cancel</button>
            <button className="button button--primary" disabled={pending}>
              {pending ? "Saving…" : word ? "Save changes" : "Add to lexicon"}
              {!pending && <ArrowRight size={17} />}
            </button>
          </footer>
        </form>
      </aside>
    </div>
  );
}
