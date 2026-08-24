import "dotenv/config";
import path from "node:path";
import cookie from "@fastify/cookie";
import fastifyJwt from "@fastify/jwt";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { registerAuthRoutes } from "./auth.js";
import { config } from "./config.js";
import { registerSkillRoutes } from "./skills.js";
import { registerProcessRoutes } from "./processes.js";

const app = Fastify({ logger: true });

await app.register(cookie);
await app.register(fastifyJwt, {
  secret: config.jwtSecret,
  cookie: {
    cookieName: "skill_notebook_session",
    signed: false,
  },
});

registerAuthRoutes(app);
registerSkillRoutes(app);
registerProcessRoutes(app);

app.get("/api/health", async () => ({ status: "ok" }));

if (config.isProduction) {
  await app.register(fastifyStatic, {
    root: path.resolve(process.cwd(), "dist"),
    wildcard: false,
  });
}

app.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  const errorDetails = error as { message?: string; statusCode?: number };
  const statusCode =
    errorDetails.statusCode && errorDetails.statusCode < 500
      ? errorDetails.statusCode
      : 500;
  return reply.code(statusCode).send({
    message:
      statusCode === 500
        ? "서버 오류가 발생했습니다."
        : errorDetails.message ?? "요청을 처리하지 못했습니다.",
  });
});

app.setNotFoundHandler((request, reply) => {
  if (request.url.startsWith("/api/")) {
    return reply.code(404).send({ message: "API를 찾을 수 없습니다." });
  }

  if (config.isProduction) {
    return reply.sendFile("index.html");
  }

  return reply.code(404).send({ message: "페이지를 찾을 수 없습니다." });
});

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
