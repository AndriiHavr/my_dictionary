import { describe, expect, it } from "vitest";
import { normalizeTerm, wordInputSchema, wordListQuerySchema } from "../src/index.js";

describe("dictionary contracts", () => {
  it("normalizes whitespace and case for stable uniqueness", () => {
    expect(normalizeTerm("  Saw   Through ")).toBe("saw through");
  });

  it("requires at least one useful translation", () => {
    expect(
      wordInputSchema.safeParse({ term: "saw", translations: [] }).success,
    ).toBe(false);
  });

  it("coerces pagination coming from query strings", () => {
    const parsed = wordListQuerySchema.parse({ page: "2", pageSize: "25" });
    expect(parsed.page).toBe(2);
    expect(parsed.pageSize).toBe(25);
  });
});
