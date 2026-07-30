// =============================================================================
// Fastify API — the single Node runtime for the Vue full-stack.
// Connects to PostgreSQL (pg) and Redis (ioredis). Replace routes with your app.
// =============================================================================
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { Pool } from "pg";
import Redis from "ioredis";

const app = Fastify({
  logger: true,
  // Trust the proxy (Traefik/nginx) so client IPs & protocol are correct
  trustProxy: true,
});

await app.register(helmet);
await app.register(cors, {
  origin: process.env.CORS_ORIGIN?.split(",") ?? true,
  credentials: true,
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const redis = new Redis(process.env.REDIS_URL ?? "redis://redis:6379");

// Liveness/health — checks DB + Redis
app.get("/health", async (_req, reply) => {
  try {
    await pool.query("SELECT 1");
    await redis.ping();
    return { status: "ok", db: "up", redis: "up" };
  } catch (err) {
    app.log.error(err);
    return reply.code(503).send({ status: "degraded" });
  }
});

app.get("/", async () => ({
  service: "vue-fullstack-node-api",
  framework: "fastify",
  message: "Hello from Fastify",
}));

const port = Number(process.env.PORT ?? 4000);
try {
  await app.listen({ host: "0.0.0.0", port });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

// Graceful shutdown
for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, async () => {
    app.log.info(`${sig} received, shutting down`);
    await app.close();
    await pool.end();
    redis.disconnect();
    process.exit(0);
  });
}
