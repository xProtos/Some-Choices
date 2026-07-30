# Ruby on Rails Full-Stack

**Rails 7.2 + Puma + Sidekiq + PostgreSQL + Redis.** One image, two roles:
the `web` and `worker` services run the *same build* with different commands.

```
docker-compose.yml   postgres, redis, web (Puma), worker (Sidekiq)
rails/               Dockerfile + entrypoint + representative configs
                     (Gemfile, puma.rb, sidekiq.yml, sidekiq initializer)
```

## Quickstart

1. Scaffold or copy your Rails app into `rails/`:
   ```bash
   cd rails
   rails new . --database=postgresql --skip-test --asset-pipeline=propshaft
   bundle add devise sidekiq
   ```
   (Keep/merge the provided `config/puma.rb`, `config/sidekiq.yml`,
   `config/initializers/sidekiq.rb`.)
2. `cp .env.example .env`; generate `SECRET_KEY_BASE` with
   `bundle exec rails secret` (or `openssl rand -hex 64`).
3. `docker compose up -d --build`

## Design decisions worth knowing

- **Only `web` migrates** (`db:prepare` in the entrypoint). The worker
  deliberately skips it — no migration races. Scaling web replicas? Set
  `SKIP_DB_PREPARE=1` on the extras.
- **Redis is `noeviction`** — correct for a job queue. An LRU cache setting
  here would *silently delete Sidekiq jobs* under memory pressure. If you also
  want a big Rails cache, run a second Redis with LRU.
- **YJIT is on** (`RUBY_YJIT_ENABLE=1`) — free ~15-30% speedup on Ruby 3.3.
- **Healthchecks**: web uses Rails' built-in `/up`; worker uses `pgrep -f sidekiq`.

## Tips & tricks

- **Console:** `docker compose exec web bin/rails console`
- **Run a migration manually:** `docker compose exec web bin/rails db:migrate`
- **Sidekiq dashboard**: mount `Sidekiq::Web` in `routes.rb` behind Devise
  auth — never expose it unauthenticated.
- **Tuning**: `WEB_CONCURRENCY` (Puma processes) ≈ CPU cores;
  `RAILS_MAX_THREADS` (threads each) 3–5; `SIDEKIQ_CONCURRENCY` ≤ DB pool size.
- **Kamal instead of Coolify?** This Dockerfile works as-is with Kamal — it
  follows the same conventions as Rails 7.2's generated one.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `assets:precompile` fails at build | It's `\|\| true`-guarded pre-app; once you add your app, real errors will surface in `docker compose logs web` at runtime instead |
| Worker healthy but jobs not running | Check `config.active_job.queue_adapter = :sidekiq` is set in application.rb |
| PG::ConnectionBad | Postgres not healthy yet or DATABASE_URL password mismatch |
