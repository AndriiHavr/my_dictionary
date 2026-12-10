import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import fastifyCookie from "@fastify/cookie";
import fastifyJwt from "@fastify/jwt";
import { compare, hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { authInputSchema, type SessionUser } from "@lml/contracts";
import { db, users } from "@lml/database";
import { config } from "./config.js";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string; email: string };
    user: { sub: string; email: string };
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

const SESSION_COOKIE = "lml_session";

const publicUser = (user: {
  id: string;
  email: string;
  displayName: string;
}): SessionUser => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
});

export const registerAuth = async (app: FastifyInstance): Promise<void> => {
  await app.register(fastifyCookie);
  await app.register(fastifyJwt, {
    secret: config.JWT_SECRET,
    cookie: {
      cookieName: SESSION_COOKIE,
      signed: false,
    },
  });

  app.decorate("authenticate", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      await reply.unauthorized("Sign in to continue");
    }
  });

  const setSession = (reply: FastifyReply, user: SessionUser): void => {
    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "30d" });
    reply.setCookie(SESSION_COOKIE, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: config.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
    });
  };

  app.post("/api/auth/register", async (request, reply) => {
    const input = authInputSchema.parse(request.body);
    const passwordHash = await hash(input.password, 12);
    const displayName = input.email.split("@")[0]?.slice(0, 100) || "Learner";

    const [created] = await db
      .insert(users)
      .values({ email: input.email, passwordHash, displayName })
      .returning({ id: users.id, email: users.email, displayName: users.displayName });

    if (!created) return reply.internalServerError("Could not create the account");
    const user = publicUser(created);
    setSession(reply, user);
    return reply.code(201).send({ user });
  });

  app.post("/api/auth/login", async (request, reply) => {
    const input = authInputSchema.parse(request.body);
    const [storedUser] = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (!storedUser || !(await compare(input.password, storedUser.passwordHash))) {
      return reply.unauthorized("Email or password is incorrect");
    }

    const user = publicUser(storedUser);
    setSession(reply, user);
    return { user };
  });

  app.post("/api/auth/logout", async (_request, reply) => {
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return reply.code(204).send();
  });

  app.get(
    "/api/auth/me",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const [storedUser] = await db
        .select({ id: users.id, email: users.email, displayName: users.displayName })
        .from(users)
        .where(eq(users.id, request.user.sub))
        .limit(1);

      if (!storedUser) return reply.unauthorized("Account no longer exists");
      return { user: publicUser(storedUser) };
    },
  );
};
