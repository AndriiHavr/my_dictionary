import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  SessionUser,
  WordEntry,
  WordInput,
  WordListQuery,
  WordStatus,
} from "@lml/contracts";
import { ApiError, api } from "./api.js";
import { AuthScreen } from "./components/AuthScreen.js";
import { Sidebar } from "./components/Sidebar.js";
import { WordDetail } from "./components/WordDetail.js";
import { WordEditor } from "./components/WordEditor.js";
import { WordList } from "./components/WordList.js";

const speak = (word: WordEntry) => {
  if (word.audioUrl) {
    void new Audio(word.audioUrl).play().catch(() => undefined);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word.term);
  utterance.lang = word.sourceLanguage === "en" ? "en-US" : word.sourceLanguage;
  window.speechSynthesis.speak(utterance);
};

function DictionaryApp({
  user,
  onLogout,
}: {
  user: SessionUser;
  onLogout(): void;
}) {
  const queryClient = useQueryClient();
  const searchRef = useRef<HTMLInputElement>(null);
  const highlightTimeoutRef = useRef<number | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [letter, setLetter] = useState<string>();
  const [status, setStatus] = useState<WordStatus>();
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<WordListQuery["sort"]>("alphabetical");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>();
  const [mobileDetail, setMobileDetail] = useState(false);
  const [editor, setEditor] = useState<{ open: boolean; word?: WordEntry }>({
    open: false,
  });
  const [editorError, setEditorError] = useState("");
  const [highlightedId, setHighlightedId] = useState<string>();

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 220);
    return () => window.clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    const shortcuts = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (!typing && event.key.toLowerCase() === "n") {
        event.preventDefault();
        setEditor({ open: true });
      }
    };
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, []);

  useEffect(
    () => () => {
      if (highlightTimeoutRef.current !== undefined) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    },
    [],
  );

  const wordQuery: WordListQuery = {
    query: debouncedQuery,
    sort,
    page,
    pageSize: 100,
    ...(letter ? { letter } : {}),
    ...(status ? { status } : {}),
    ...(favoritesOnly ? { favorite: true } : {}),
  };

  const wordsQuery = useQuery({
    queryKey: ["words", wordQuery],
    queryFn: () => api.words(wordQuery),
  });
  const statsQuery = useQuery({ queryKey: ["stats"], queryFn: api.stats });
  const selectedFromList = wordsQuery.data?.items.find(
    (word) => word.id === selectedId,
  );
  const selectedQuery = useQuery({
    queryKey: ["word", selectedId],
    queryFn: () => api.word(selectedId!),
    enabled: Boolean(selectedId && !selectedFromList),
  });
  const selectedWord = selectedFromList ?? selectedQuery.data;

  useEffect(() => {
    if (!selectedId && wordsQuery.data?.items[0])
      setSelectedId(wordsQuery.data.items[0].id);
  }, [selectedId, wordsQuery.data]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["words"] }),
      queryClient.invalidateQueries({ queryKey: ["word"] }),
      queryClient.invalidateQueries({ queryKey: ["stats"] }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: ({
      input,
      word,
    }: {
      input: WordInput;
      word: WordEntry | undefined;
    }) => (word ? api.updateWord(word.id, input) : api.createWord(input)),
    onSuccess: async (saved, variables) => {
      const isNew = !variables.word;
      setEditor({ open: false });
      setEditorError("");
      setSelectedId(saved.id);

      queryClient.setQueryData(["word", saved.id], saved);

      if (isNew) {
        const firstPageQuery: WordListQuery = {
          query: "",
          sort: "recent",
          page: 1,
          pageSize: 100,
        };
        setQuery("");
        setDebouncedQuery("");
        setLetter(undefined);
        setStatus(undefined);
        setFavoritesOnly(false);
        setSort("recent");
        setPage(1);
        setMobileDetail(true);
        setHighlightedId(saved.id);

        queryClient.setQueryData<Awaited<ReturnType<typeof api.words>>>(
          ["words", firstPageQuery],
          (current) => {
            const alreadyPresent =
              current?.items.some((word) => word.id === saved.id) ?? false;
            const total =
              (current?.total ?? statsQuery.data?.total ?? 0) +
              (alreadyPresent ? 0 : 1);
            return {
              items: [
                saved,
                ...(current?.items ?? []).filter(
                  (word) => word.id !== saved.id,
                ),
              ].slice(0, 100),
              page: 1,
              pageSize: 100,
              total,
              pageCount: Math.max(1, Math.ceil(total / 100)),
            };
          },
        );

        if (highlightTimeoutRef.current !== undefined) {
          window.clearTimeout(highlightTimeoutRef.current);
        }
        highlightTimeoutRef.current = window.setTimeout(() => {
          setHighlightedId((current) =>
            current === saved.id ? undefined : current,
          );
        }, 2_600);
      }

      await refresh();
    },
    onError: (error) =>
      setEditorError(
        error instanceof ApiError ? error.message : "Could not save the word",
      ),
  });

  const patchMutation = useMutation({
    mutationFn: ({
      word,
      patch,
    }: {
      word: WordEntry;
      patch: Partial<WordInput>;
    }) => api.updateWord(word.id, patch),
    onSuccess: refresh,
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteWord,
    onSuccess: async () => {
      setSelectedId(undefined);
      setMobileDetail(false);
      await refresh();
    },
  });

  const resetPage = () => setPage(1);

  const exportBackup = async () => {
    const response = await fetch("/api/export", { credentials: "include" });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lml-dictionary-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="app-shell">
      <Sidebar
        user={user}
        stats={statsQuery.data}
        activeStatus={status}
        favoritesOnly={favoritesOnly}
        onStatus={(next) => {
          setStatus(next);
          setFavoritesOnly(false);
          resetPage();
        }}
        onFavorites={() => {
          setFavoritesOnly(true);
          setStatus(undefined);
          resetPage();
        }}
        onAdd={() => setEditor({ open: true })}
        onExport={() => void exportBackup()}
        onLogout={onLogout}
      />
      <WordList
        words={wordsQuery.data?.items ?? []}
        selectedId={selectedId}
        highlightedId={highlightedId}
        query={query}
        letter={letter}
        sort={sort}
        status={status}
        total={wordsQuery.data?.total ?? 0}
        page={wordsQuery.data?.page ?? page}
        pageCount={wordsQuery.data?.pageCount ?? 1}
        loading={wordsQuery.isLoading || wordsQuery.isFetching}
        searchRef={searchRef}
        onQuery={(value) => {
          setQuery(value);
          resetPage();
        }}
        onLetter={(value) => {
          setLetter(value);
          resetPage();
        }}
        onSort={(value) => {
          setSort(value);
          resetPage();
        }}
        onSelect={(word) => {
          setSelectedId(word.id);
          setMobileDetail(true);
        }}
        onPage={setPage}
        onSpeak={speak}
      />
      <WordDetail
        word={selectedWord}
        mobileOpen={mobileDetail}
        onBack={() => setMobileDetail(false)}
        onEdit={(word) => setEditor({ open: true, word })}
        onDelete={(word) => {
          if (window.confirm(`Delete “${word.term}”? This cannot be undone.`)) {
            deleteMutation.mutate(word.id);
          }
        }}
        onSpeak={speak}
        onFavorite={(word) =>
          patchMutation.mutate({ word, patch: { favorite: !word.favorite } })
        }
        onStatus={(word, nextStatus) =>
          patchMutation.mutate({ word, patch: { status: nextStatus } })
        }
      />
      <WordEditor
        open={editor.open}
        word={editor.word}
        pending={saveMutation.isPending}
        error={editorError}
        onClose={() => {
          setEditor({ open: false });
          setEditorError("");
        }}
        onSave={(input) => saveMutation.mutate({ input, word: editor.word })}
      />
    </main>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: ["session"],
    queryFn: api.me,
    retry: false,
  });

  if (session.isLoading) {
    return (
      <div className="boot-screen">
        <span className="brand__mark">L</span>
        <p>Opening your lexicon…</p>
      </div>
    );
  }

  if (!session.data?.user) {
    return (
      <AuthScreen
        onAuthenticated={(user) =>
          queryClient.setQueryData(["session"], { user })
        }
      />
    );
  }

  return (
    <DictionaryApp
      user={session.data.user}
      onLogout={() => {
        void api.logout().finally(() => {
          queryClient.clear();
          window.location.reload();
        });
      }}
    />
  );
}
