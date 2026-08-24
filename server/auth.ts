import { createHash, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { config } from "./config.js";

const loginSchema = z.object({
  id: z.string().min(1),
  password: z.string().min(1),
});

function secureEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    await reply.code(401).send({ message: "로그인이 필요합니다." });
  }
}

export function registerAuthRoutes(app: FastifyInstance): void {
  app.post("/api/auth/login", async (request, reply) => {
    const result = loginSchema.safeParse(request.body);

    if (!result.success) {
      return reply.code(400).send({ message: "아이디와 비밀번호를 입력해 주세요." });
    }

    const isValid =
      secureEqual(result.data.id, config.loginId) &&
      secureEqual(result.data.password, config.loginPassword);

    if (!isValid) {
      return reply.code(401).send({ message: "아이디 또는 비밀번호가 올바르지 않습니다." });
    }

    const token = app.jwt.sign({ sub: config.loginId }, { expiresIn: "12h" });
    return reply
      .setCookie("skill_notebook_session", token, {
        path: "/",
        httpOnly: true,
        sameSite: "strict",
        secure: config.cookieSecure,
        maxAge: 60 * 60 * 12,
      })
      .send({ authenticated: true });
  });

  app.post(
    "/api/auth/logout",
    { preHandler: requireAuth },
    async (_request, reply) => {
      return reply
        .clearCookie("skill_notebook_session", { path: "/" })
        .send({ authenticated: false });
    },
  );

  app.get(
    "/api/auth/session",
    { preHandler: requireAuth },
    async () => ({ authenticated: true }),
  );
}
