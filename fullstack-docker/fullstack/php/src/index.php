<?php
// Minimal example - PDO connection to the shared MariaDB.
$dsn = sprintf(
    'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
    getenv('DB_HOST') ?: 'mariadb',
    getenv('DB_PORT') ?: '3306',
    getenv('DB_NAME') ?: 'appdb'
);

try {
    $pdo = new PDO($dsn, getenv('DB_USER'), getenv('DB_PASSWORD'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
    $version = $pdo->query('SELECT VERSION()')->fetchColumn();
    echo "<h1>PHP service</h1><p>Connected to MariaDB: " . htmlspecialchars($version) . "</p>";
} catch (PDOException $e) {
    http_response_code(503);
    echo "<h1>PHP service</h1><p>Database connection failed.</p>";
}
