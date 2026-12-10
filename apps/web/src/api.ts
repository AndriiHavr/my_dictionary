import type {
  DictionaryStats,
  SessionUser,
  WordEntry,
  WordInput,
  WordListQuery,
  WordListResponse,
  WordPatch,
} from "@lml/contracts";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    credentials: "include",
    ...init,
    headers,
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };
    throw new ApiError(
      body.message || body.error || "Request failed",
      response.status,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
};

export const api = {
  me: () => request<{ user: SessionUser }>("/api/auth/me"),
  register: (email: string, password: string) =>
    request<{ user: SessionUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),
  words: (query: WordListQuery) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    });
    return request<WordListResponse>(`/api/words?${params.toString()}`);
  },
  word: (id: string) => request<WordEntry>(`/api/words/${id}`),
  createWord: (input: WordInput) =>
    request<WordEntry>("/api/words", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateWord: (id: string, patch: WordPatch) =>
    request<WordEntry>(`/api/words/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteWord: (id: string) =>
    request<void>(`/api/words/${id}`, { method: "DELETE" }),
  stats: () => request<DictionaryStats>("/api/stats"),
  enrich: (term: string) =>
    request<{ phonetic: string; audioUrl: string }>(
      `/api/enrich/${encodeURIComponent(term)}`,
    ),
};
