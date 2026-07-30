// =============================================================================
// Express + Socket.IO + Redis — real-time backend (messenger-ready)
//
// Speed/ability combos included:
//   • Socket.IO ......... WebSockets w/ fallbacks, rooms, acks — chat core
//   • Redis adapter ..... pub/sub fan-out → scale to N instances later
//   • helmet ............ security headers
//   • compression ....... gzip responses
//   • jsonwebtoken ...... stateless auth for sockets + REST
//   • libsodium ......... E2EE primitives (X25519/XChaCha20 — Signal-style)
//   • pg / mariadb ...... EXTERNAL database drivers (set DB_KIND + URL)
// =============================================================================
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import jwt from "jsonwebtoken";
import sodium from "libsodium-wrappers";

const app = express();
app.set("trust proxy", 1); // behind nginx
app.use(helmet());
app.use(compression());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true, credentials: true }));
app.use(express.json({ limit: "1mb" }));

// ---- external DB (either Postgres or MariaDB — pick via env) --------------
let db = null;
async function connectDb() {
  const kind = process.env.DB_KIND ?? "postgres";
  if (kind === "postgres") {
    const { default: pg } = await import("pg");
    db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    await db.query("SELECT 1");
  } else {
    const mariadb = await import("mariadb");
    db = mariadb.createPool(process.env.DATABASE_URL);
    const c = await db.getConnection(); await c.ping(); c.release();
  }
  console.log(`[db] connected (${kind})`);
}

// ---- redis: cache + socket.io pub/sub fan-out -----------------------------
const redisUrl = process.env.REDIS_URL ?? "redis://redis:6379";
const pubClient = new Redis(redisUrl);
const subClient = pubClient.duplicate();

// ---- REST -----------------------------------------------------------------
app.get("/health", async (_req, res) => {
  try {
    await pubClient.ping();
    res.json({ status: "ok", redis: "up", db: db ? "up" : "not-configured" });
  } catch {
    res.status(503).json({ status: "degraded" });
  }
});

// Demo login → issues a JWT the socket handshake can use.
// Replace with real user auth against your external DB.
app.post("/auth/token", (req, res) => {
  const { username } = req.body ?? {};
  if (!username) return res.status(400).json({ error: "username required" });
  const token = jwt.sign({ sub: username }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token });
});

// E2EE bootstrap: hand clients a fresh X25519 keypair example.
// In a real messenger, clients generate keys ON-DEVICE and you only ever
// store PUBLIC keys server-side (that's what makes it end-to-end).
app.get("/crypto/demo-keypair", async (_req, res) => {
  await sodium.ready;
  const kp = sodium.crypto_box_keypair();
  res.json({
    note: "Generate on-device in production; server should only see public keys.",
    publicKey: sodium.to_base64(kp.publicKey),
    privateKey: sodium.to_base64(kp.privateKey),
  });
});

// ---- Socket.IO: the chat engine -------------------------------------------
const httpServer = createServer(app);
const io = new Server(httpServer, {
  adapter: createAdapter(pubClient, subClient),
  cors: { origin: process.env.CORS_ORIGIN?.split(",") ?? true, credentials: true },
});

// JWT handshake auth
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    socket.data.user = jwt.verify(token, process.env.JWT_SECRET).sub;
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});

io.on("connection", (socket) => {
  const user = socket.data.user;
  console.log(`[ws] ${user} connected`);

  socket.on("join", (room) => {
    socket.join(room);
    socket.to(room).emit("system", `${user} joined ${room}`);
  });

  // Relay messages. For E2EE: payload arrives already encrypted on-device;
  // the server just routes ciphertext it cannot read.
  socket.on("message", ({ room, ciphertext, nonce }, ack) => {
    socket.to(room).emit("message", { from: user, ciphertext, nonce, ts: Date.now() });
    ack?.({ delivered: true });
  });

  socket.on("disconnect", () => console.log(`[ws] ${user} disconnected`));
});

// ---- boot ------------------------------------------------------------------
const port = Number(process.env.PORT ?? 4000);
connectDb()
  .catch((e) => console.warn("[db] not connected yet:", e.message))
  .finally(() => {
    httpServer.listen(port, "0.0.0.0", () => console.log(`Express+Socket.IO on :${port}`));
  });

for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    io.close();
    httpServer.close(() => process.exit(0));
  });
}
