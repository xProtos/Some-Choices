# =============================================================================
# Puma configuration — production-tuned for containers.
# =============================================================================

# Threads per worker. WEB_CONCURRENCY controls the number of worker processes.
max_threads_count = Integer(ENV.fetch("RAILS_MAX_THREADS", 5))
min_threads_count = Integer(ENV.fetch("RAILS_MIN_THREADS", max_threads_count))
threads min_threads_count, max_threads_count

# Bind + port
port ENV.fetch("PORT", 3000)
environment ENV.fetch("RAILS_ENV", "production")

# Worker processes (cluster mode). Set WEB_CONCURRENCY to your CPU count.
workers Integer(ENV.fetch("WEB_CONCURRENCY", 2))

# Re-fork behaviour: preload the app so workers share memory (copy-on-write).
preload_app!

# Allow puma to be restarted by `bin/rails restart`
plugin :tmp_restart

# Reconnect the DB pool in each forked worker
on_worker_boot do
  ActiveRecord::Base.establish_connection if defined?(ActiveRecord)
end

pidfile ENV.fetch("PIDFILE", "tmp/pids/server.pid")
