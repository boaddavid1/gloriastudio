-- Migration: 004_create_courses_and_modules.sql
-- Description: Creates relational tables for courses, syllabus modules, and lessons.

CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(100) PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  tagline VARCHAR(500) NOT NULL,
  category VARCHAR(100) NOT NULL,
  level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Beginner',
  duration_hours INT NOT NULL DEFAULT 40,
  weekly_commitment_hours INT NOT NULL DEFAULT 6,
  total_modules INT NOT NULL DEFAULT 4,
  rating DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  review_count INT NOT NULL DEFAULT 0,
  enrolled_count INT NOT NULL DEFAULT 0,
  instructor_name VARCHAR(150) NOT NULL,
  instructor_title VARCHAR(200) NOT NULL,
  instructor_org VARCHAR(200) NOT NULL,
  instructor_bio TEXT NULL,
  overview TEXT NOT NULL,
  learning_outcomes JSON NOT NULL,
  prerequisites JSON NOT NULL,
  banner_gradient VARCHAR(100) NOT NULL DEFAULT 'from-blue-900 via-surface-900 to-indigo-950',
  featured BOOLEAN DEFAULT FALSE,
  status ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_courses_category (category),
  INDEX idx_courses_level (level),
  INDEX idx_courses_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS course_modules (
  id VARCHAR(100) PRIMARY KEY,
  course_id VARCHAR(100) NOT NULL,
  module_order INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  duration_hours INT NOT NULL,
  description TEXT NOT NULL,
  lab_project VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_modules_course (course_id),
  CONSTRAINT fk_modules_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS course_lessons (
  id VARCHAR(100) PRIMARY KEY,
  module_id VARCHAR(100) NOT NULL,
  lesson_order INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  duration_minutes INT NOT NULL,
  type ENUM('video', 'reading', 'lab', 'quiz') NOT NULL DEFAULT 'reading',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_lessons_module (module_id),
  CONSTRAINT fk_lessons_module FOREIGN KEY (module_id) REFERENCES course_modules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

