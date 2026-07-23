-- ============================================================
-- MISSION 100 — MySQL Schema
-- Import this file via phpMyAdmin (or `mysql -u root -p < schema.sql`)
-- ============================================================

CREATE DATABASE IF NOT EXISTS mission100 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mission100;

-- ---------------- App-wide state (single row, id = 1) ----------------
CREATE TABLE IF NOT EXISTS app_state (
  id INT PRIMARY KEY DEFAULT 1,
  start_date DATE NOT NULL,
  xp INT NOT NULL DEFAULT 0,
  last_target_reset DATE NOT NULL,
  last_streak_bonus_date DATE NULL,
  theme VARCHAR(10) NOT NULL DEFAULT 'dark',
  sound TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

INSERT INTO app_state (id, start_date, last_target_reset)
SELECT 1, CURDATE(), CURDATE()
WHERE NOT EXISTS (SELECT 1 FROM app_state WHERE id = 1);

-- ---------------- Profile (single row, id = 1) ----------------
CREATE TABLE IF NOT EXISTS profile (
  id INT PRIMARY KEY DEFAULT 1,
  name VARCHAR(100) NOT NULL DEFAULT '',
  exam VARCHAR(100) NOT NULL DEFAULT '',
  goal VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

INSERT INTO profile (id) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM profile WHERE id = 1);

-- ---------------- Study sessions ----------------
CREATE TABLE IF NOT EXISTS sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject VARCHAR(50) NOT NULL,
  topic VARCHAR(255) NOT NULL,
  hours DECIMAL(5,2) NOT NULL,
  session_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_session_date (session_date),
  INDEX idx_subject (subject)
) ENGINE=InnoDB;

-- ---------------- Daily targets checklist ----------------
CREATE TABLE IF NOT EXISTS targets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  text VARCHAR(255) NOT NULL,
  done TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT INTO targets (text, sort_order)
SELECT * FROM (SELECT 'Read 3 Articles' AS text, 1 AS sort_order
  UNION ALL SELECT 'Solve 4 LRDI Sets', 2
  UNION ALL SELECT 'Solve 30 Quant Questions', 3
  UNION ALL SELECT 'Editorial Reading', 4
  UNION ALL SELECT 'Vocabulary', 5
  UNION ALL SELECT 'Mock Test', 6
  UNION ALL SELECT 'Revision', 7) AS seed
WHERE NOT EXISTS (SELECT 1 FROM targets);

-- ---------------- CAT: Quant sub-areas ----------------
CREATE TABLE IF NOT EXISTS cat_quant (
  area VARCHAR(30) PRIMARY KEY,
  solved INT NOT NULL DEFAULT 0,
  accuracy INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT INTO cat_quant (area)
SELECT * FROM (SELECT 'Arithmetic' AS area UNION ALL SELECT 'Algebra' UNION ALL SELECT 'Geometry'
  UNION ALL SELECT 'Number System' UNION ALL SELECT 'Modern Math') AS seed
WHERE NOT EXISTS (SELECT 1 FROM cat_quant);

-- ---------------- CAT: LRDI + VARC counters ----------------
CREATE TABLE IF NOT EXISTS cat_other (
  k VARCHAR(30) PRIMARY KEY,
  v INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT INTO cat_other (k, v)
SELECT * FROM (SELECT 'lrdi_sets' AS k, 0 AS v UNION ALL SELECT 'lrdi_accuracy', 0
  UNION ALL SELECT 'varc_articles', 0 UNION ALL SELECT 'varc_reading_time', 0
  UNION ALL SELECT 'varc_vocab', 0 UNION ALL SELECT 'varc_mocks', 0) AS seed
WHERE NOT EXISTS (SELECT 1 FROM cat_other);

-- ---------------- Journal entries (one per date) ----------------
CREATE TABLE IF NOT EXISTS journal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entry_date DATE NOT NULL UNIQUE,
  mood VARCHAR(10) DEFAULT '',
  reflection TEXT,
  mistakes TEXT,
  wins TEXT,
  tomorrow TEXT
) ENGINE=InnoDB;

-- ---------------- Achievements unlocked ----------------
CREATE TABLE IF NOT EXISTS achievements_unlocked (
  achievement_id VARCHAR(30) PRIMARY KEY,
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------- Days the 10h goal was celebrated (avoid repeat toasts) ----------------
CREATE TABLE IF NOT EXISTS daily_goal_celebrated (
  celebrate_date DATE PRIMARY KEY
) ENGINE=InnoDB;
