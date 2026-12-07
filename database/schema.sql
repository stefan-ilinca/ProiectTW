-- FlowForge schema, Stage 11
-- Runs automatically on the first start of the MariaDB container
-- (mounted in /docker-entrypoint-initdb.d by docker-compose.yml)

-- Without this line, non ASCII characters can be saved wrongly
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS flowforge
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE flowforge;

DROP TABLE IF EXISTS workflows;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- `trigger` is a reserved word in MariaDB, so it is always written between backticks.
-- The ENUM values must match TRIGGERS in backend/src/validation.js and frontend/src/constants.js.
CREATE TABLE workflows (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NULL,
  title VARCHAR(100) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT FALSE,
  `trigger` ENUM('webhook', 'schedule', 'manual') NOT NULL DEFAULT 'webhook',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_workflows_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_workflows_category
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
  INDEX idx_workflows_user (user_id)
);

-- Initial data
INSERT INTO categories (id, name) VALUES
  (1, 'Marketing'),
  (2, 'Development'),
  (3, 'Operations');

-- Demo users, the password for both is password123 (bcrypt hash, cost 10)
INSERT INTO users (id, name, email, password_hash) VALUES
  (1, 'Ana Demo', 'ana@flowforge.local',
   '$2b$10$An8ZNFRjPHiM.h77XCAAq.46jg4OmUCWBegH6UkH5nq21/ZnfOjt2'),
  (2, 'Bogdan Demo', 'bogdan@flowforge.local',
   '$2b$10$An8ZNFRjPHiM.h77XCAAq.46jg4OmUCWBegH6UkH5nq21/ZnfOjt2');

-- Different workflows for each user, so the separation of data can be seen.
-- Ana has the three sample workflows from the README, Bogdan the other two;
-- Support Ticket Escalation has no category, to show the LEFT JOIN
INSERT INTO workflows (user_id, category_id, title, active, `trigger`, created_at) VALUES
  (1, 1, 'Lead Qualification', TRUE, 'webhook', '2026-10-02 09:15:00'),
  (1, 1, 'Daily Sales Report', TRUE, 'schedule', '2026-10-05 07:30:00'),
  (1, 2, 'Customer Data Sync', FALSE, 'manual', '2026-10-09 13:45:00'),
  (2, 3, 'Weekly Invoice Reminder', TRUE, 'schedule', '2026-10-14 08:00:00'),
  (2, NULL, 'Support Ticket Escalation', FALSE, 'webhook', '2026-10-20 16:20:00');
