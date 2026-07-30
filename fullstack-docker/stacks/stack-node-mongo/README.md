# Node + MongoDB Stack

**Express API + MongoDB 7 + Redis + mongo-express admin UI.**

```
docker-compose.yml   4 services: mongo, redis, api, mongo-express
api/                 Express app (server.js) + Dockerfile
```

## Quickstart

1. Replace `api/server.js` with your app (keep the `/health` endpoint —
   the healthcheck depends on it).
2. `cp .env.example .env`, set `MONGO_PASSWORD`, `REDIS_PASSWORD`,
   `JWT_SECRET`, `ME_PASSWORD`.
3. `docker compose up -d --build`

## Notes

- The API connects with `MONGO_URL` (already wired, `authSource=admin`).
- Redis is capped at 256 MB with LRU eviction — good cache defaults.
- **mongo-express is a loaded gun**: it has full DB access. Keep it on a
  private/obscure domain, keep the basic-auth credentials strong, or comment
  the service out entirely in production.

## Tips & tricks

- **Mongo shell:** `docker compose exec mongo mongosh -u root -p`
- **Dump/restore:**
  `docker compose exec mongo mongodump --archive > backup.dump`
- **Add npm deps:** edit `api/package.json`, then
  `docker compose up -d --build api` — the BuildKit npm cache makes it quick.
- **Connection refused on first boot?** Mongo needs ~20 s to init; the
  healthcheck-gated `depends_on` handles it — don't remove it.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| api restarts in a loop | `MONGO_URL` auth failed — did you change MONGO_PASSWORD after first boot? Volumes persist the old password: `docker compose down -v` (destroys data) or update the user in mongosh |
| mongo-express 502 | It races mongo on cold start; it'll recover, or restart it |
