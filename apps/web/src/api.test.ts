import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "./api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client request headers", () => {
  it("does not declare JSON for bodyless requests", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await api.deleteWord("word-1");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).has("Content-Type")).toBe(false);
  });

  it("declares JSON when a request contains a JSON body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            user: { id: "1", email: "a@example.com", displayName: "a" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await api.login("a@example.com", "password123");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("shows the useful API message instead of a generic HTTP label", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: "Conflict",
          message: "This word is already in your lexicon.",
        }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(api.word("duplicate")).rejects.toEqual(
      new ApiError("This word is already in your lexicon.", 409),
    );
  });
});
