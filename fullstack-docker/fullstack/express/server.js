// Minimal Express API wired to MariaDB - replace with your real app.
// npm i express mariadb
const express = require("express");
const mariadb = require("mariadb");

const app = express();
app.use(express.json());

const pool = mariadb.createPool({
  host: process.env.DB_HOST || "mariadb",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 5,
});

// Health endpoint used by the Docker HEALTHCHECK
app.get("/health", async (_req, res) => {
  try {
    const conn = await pool.getConnection();
    await conn.query("SELECT 1");
    conn.release();
    res.json({ status: "ok", db: "up" });
  } catch (err) {
    res.status(503).json({ status: "degraded", db: "down" });
  }
});

app.get("/", (_req, res) => {
  res.json({ service: "express-api", message: "Hello from Express" });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, "0.0.0.0", () => {
  console.log(`Express API listening on :${port}`);
});
