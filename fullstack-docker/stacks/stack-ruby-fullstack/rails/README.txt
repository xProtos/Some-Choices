This directory should contain your real Ruby on Rails application.

The included Gemfile, config/puma.rb, config/sidekiq.yml and
config/initializers/sidekiq.rb illustrate the recommended "Typical Modern
Ruby Stack" and keep the image buildable, but they are NOT a full app on
their own.

------------------------------------------------------------------------------
Scaffold a fresh Rails app into this directory
------------------------------------------------------------------------------
  # Postgres + Hotwire + propshaft, skip the default test dir (we use RSpec)
  rails new . --database=postgresql --skip-test --asset-pipeline=propshaft

  # Add the recommended gems
  bundle add devise sidekiq
  bundle add rspec-rails factory_bot_rails capybara rubocop brakeman --group "development,test"

  # Health endpoint: Rails 7.1+ ships GET /up (used by the Docker HEALTHCHECK)

------------------------------------------------------------------------------
Frontend options (pick one — they are mutually exclusive-ish)
------------------------------------------------------------------------------
  • Hotwire (default here): turbo-rails + stimulus-rails, minimal JS
  • React / Vue / Svelte:   add jsbundling-rails + esbuild/vite
  • Inertia.js:             inertia_rails + a Vue/React adapter

------------------------------------------------------------------------------
Background jobs
------------------------------------------------------------------------------
  • Sidekiq (default here): needs Redis; the compose file runs a `worker`
    service off the same image with `bundle exec sidekiq`.
  • Solid Queue:            DB-backed, no Redis; swap the worker command.
