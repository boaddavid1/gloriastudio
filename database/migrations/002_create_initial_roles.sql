-- Migration: 002_create_initial_roles.sql
-- Description: Creates the core roles table and initial seed records for student, instructor, and admin.

CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO roles (name, description) VALUES
  ('student', 'Student role with access to courses, interactive media, and practice labs'),
  ('instructor', 'Instructor role with course authoring, lab management, and review capabilities'),
  ('admin', 'Administrator role with platform governance and controlled system privileges');

