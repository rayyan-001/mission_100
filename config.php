<?php
/**
 * MISSION 100 — Database configuration
 * Edit these four values to match your MySQL / XAMPP setup, then import
 * database/schema.sql via phpMyAdmin before running the app.
 */

define('DB_HOST', 'localhost');
define('DB_NAME', 'mission100');
define('DB_USER', 'root');
define('DB_PASS', '');

function get_pdo() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
                DB_USER,
                DB_PASS,
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
        } catch (PDOException $e) {
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode([
                'error' => 'Database connection failed. Check config.php credentials and make sure the "mission100" database has been imported from database/schema.sql.',
                'details' => $e->getMessage()
            ]);
            exit;
        }
    }
    return $pdo;
}
