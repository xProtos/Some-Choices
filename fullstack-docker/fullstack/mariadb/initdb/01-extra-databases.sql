-- Runs ONCE on the very first startup (empty data volume only).
-- Use this to give each app its own database while sharing one MariaDB.

CREATE DATABASE IF NOT EXISTS nextjs_db;
CREATE DATABASE IF NOT EXISTS express_db;
CREATE DATABASE IF NOT EXISTS php_db;
CREATE DATABASE IF NOT EXISTS python_db;

-- The MARIADB_USER from .env gets access to all of them:
GRANT ALL PRIVILEGES ON nextjs_db.*  TO 'appuser'@'%';
GRANT ALL PRIVILEGES ON express_db.* TO 'appuser'@'%';
GRANT ALL PRIVILEGES ON php_db.*     TO 'appuser'@'%';
GRANT ALL PRIVILEGES ON python_db.*  TO 'appuser'@'%';
FLUSH PRIVILEGES;
