// Minimal Express + MongoDB example - replace with your real app.
// npm i express mongodb
const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
app.use(express.json());

const client = new MongoClient(process.env.MONGO_URL);
let db;

app.get("/health", async (_req, res) => {
  try {
    await db.command({ ping: 1 });
    res.json({ status: "ok", db: "up" });
  } catch {
    res.status(503).json({ status: "degraded", db: "down" });
  }
});

app.get("/", (_req, res) => {
  res.json({ service: "node-mongo-api", message: "Hello from Express + Mongo" });
});

const port = Number(process.env.PORT || 4000);
client
  .connect()
  .then(() => {
    db = client.db(); // "app" from the connection string
    app.listen(port, "0.0.0.0", () =>
      console.log(`API listening on :${port}`)
    );
  })
  .catch((err) => {
    console.error("Mongo connection failed:", err.message);
    process.exit(1);
  });
