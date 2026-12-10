import Fastify from "fastify";
import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import { ZodError } from "zod";
import { config } from "./config.js";
import { registerAuth } from "./auth.js";
import { registerWordRoutes } from "./word-routes.js";

export const buildApp = async () => {
  const app = Fastify({
    logger: config.NODE_ENV !== "test",
  });

  await app.register(sensible);
  await app.register(cors, {
    origin: config.WEB_ORIGIN,
    credentials: true,
  });

  app.get("/api/health", async () => ({ status: "ok" }));
  await registerAuth(app);
  await registerWordRoutes(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: "Validation failed",
        issues: error.issues,
      });
    }
    const databaseError = error as { code?: string; cause?: { code?: string } };
    if (
      databaseError.code === "23505" ||
      databaseError.cause?.code === "23505"
    ) {
      return reply.code(409).send({
        error:
          "This word is already in your lexicon. Open the existing entry to edit it.",
      });
    }
    const httpError = error as { statusCode?: number; message?: string };
    app.log.error(error);
    return reply.code(httpError.statusCode ?? 500).send({
      error: httpError.statusCode
        ? httpError.message
        : "Unexpected server error",
    });
  });

  return app;
};
