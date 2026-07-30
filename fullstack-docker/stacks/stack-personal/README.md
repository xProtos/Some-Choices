# Personal Stack — Messenger Foundation 🚀

**nginx (subdomain reverse proxy) + Vue 3 + Next.js + Express/Socket.IO/Redis +
PHP + FastAPI + phpMyAdmin — with an EXTERNAL database.**

Built as the foundation for a real-time chat platform (Discord/Messenger
competitor) with device-side encryption, later extendable to mobile
(Snapchat/WhatsApp-style).

```
nginx/       subdomain routing, WebSocket-aware (the traffic front door)
vue/         Vue 3 SPA — chat UI candidate            vue.yourdomain.com
nextjs/      Next.js — app shell / marketing          next.yourdomain.com
express/     Express + Socket.IO + Redis — CHAT CORE  api.yourdomain.com
php/         PHP 8.3 (Apache)                         php.yourdomain.com
python/      FastAPI                                  py.yourdomain.com
phpMyAdmin   admin for the external DB                pma.yourdomain.com
redis        internal: cache + Socket.IO pub/sub
```

## Quickstart

1. `cp .env.example .env` — point `DATABASE_URL` + `EXTERNAL_DB_*` at your
   managed Postgres **or** MariaDB (`DB_KIND` picks the Express driver).
2. Local dev subdomains: modern browsers resolve `*.localhost` automatically
   (vue.localhost, api.localhost, …). If not, add them to
   `C:\Windows\System32\drivers\etc\hosts` → `127.0.0.1`.
3. `docker compose up -d --build`
4. Smoke test: `curl http://api.localhost/health`

## The messenger architecture (why these pieces)

- **Socket.IO** = rooms (channels/DMs), delivery acks, reconnection, typing
  indicators — the chat primitives, batteries included.
- **Redis adapter** = pub/sub fan-out. One Express instance today; when you
  scale to five, messages still reach every connected client. This is the
  same pattern Discord grew on.
- **JWT handshake auth** on every socket connection (see `server.js`).
- **E2EE done right**: `libsodium` is installed on BOTH ends (express +
  vue/next package.json). Clients generate keypairs **on-device**, exchange
  public keys, encrypt with `crypto_box` — **the server only ever relays
  ciphertext it cannot read**. The demo `message` handler already works this
  way. Never send plaintext or private keys to the server; that's the whole
  E2EE contract.
- **nginx WebSocket config**: `Upgrade`/`Connection` headers + 24 h read
  timeouts on the api subdomain. Without these, Socket.IO silently degrades
  to slow HTTP polling.

## Frontend kits (everything preinstalled — one `npm install`)

- **Vue**: `socket.io-client`, `libsodium-wrappers`, `axios`, `@vueuse/core`,
  `date-fns`, `emoji-picker-element`, PrimeVue + Tailwind
- **Next.js**: `socket.io-client`, `libsodium-wrappers`, `@tanstack/react-query`,
  `jotai`, TypeScript types included

## Tips & tricks

- **Chat message flow to copy**: client A `crypto_box_easy(msg, nonce, B_pub,
  A_priv)` → `socket.emit("message", {room, ciphertext, nonce})` → server
  relays → client B `crypto_box_open_easy(...)`. Store ciphertext in your
  external DB for history; only devices can decrypt it.
- **Scaling Express**: `docker compose up -d --scale express=3` works because
  of the Redis adapter — but you'll need `ip_hash` or sticky sessions in the
  nginx upstream for Socket.IO's HTTP fallback (pure-WebSocket clients don't
  need it).
- **Key management is the hard part** of E2EE (multi-device, key rotation,
  forward secrecy). When you outgrow raw libsodium, study the Signal Protocol
  (X3DH + Double Ratchet) — libsodium gives you the primitives it's built from.
- **Mobile app later**: Socket.IO has first-class iOS/Android/React Native
  clients; the same JWT + ciphertext relay works unchanged.
- **phpMyAdmin faces your production DB — treat it as radioactive.** Strong
  creds, obscure subdomain, IP allowlist in nginx, or keep it off entirely and
  tunnel in when needed.
- **SSL**: for a public launch put Coolify/Traefik in front, or add certbot +
  a 443 server block (copy the pattern from `fullstack-docker`'s standalone
  profile).

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Sockets connect then drop every ~60 s | Proxy timeouts too low — this config sets 86400 s; check nothing else sits between |
| CORS errors in browser | Add your frontend origins to `CORS_ORIGIN` in .env (comma-separated) |
| Express: db not connected warning | Fine at boot if your external DB is unreachable — the API still runs; fix DATABASE_URL |
| pma can't login | phpMyAdmin only speaks MySQL/MariaDB — if your external DB is Postgres, use pgAdmin/adminer instead |
