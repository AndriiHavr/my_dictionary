import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgres://lml:lml@localhost:5432/lml";
process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
process.env.WEB_ORIGIN = "http://localhost:5173";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe("api shell", () => {
  it("exposes an unauthenticated health check", async () => {
    const { buildApp } = await import("../src/app.js");
    app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/health",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  }, 15_000);

  it("protects private dictionary routes", async () => {
    const { buildApp } = await import("../src/app.js");
    app = await buildApp();
    const response = await app.inject({ method: "GET", url: "/api/words" });

    expect(response.statusCode).toBe(401);
  });
});
