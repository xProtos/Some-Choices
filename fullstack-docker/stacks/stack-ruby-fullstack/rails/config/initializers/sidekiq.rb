# =============================================================================
# Wire Sidekiq + Active Job to Redis. Put this at config/initializers/sidekiq.rb
# in your real app. REDIS_URL is supplied by the compose file.
# =============================================================================
require "sidekiq"

redis_url = ENV.fetch("REDIS_URL", "redis://redis:6379/0")

Sidekiq.configure_server do |config|
  config.redis = { url: redis_url }
end

Sidekiq.configure_client do |config|
  config.redis = { url: redis_url }
end

# In config/application.rb:  config.active_job.queue_adapter = :sidekiq
