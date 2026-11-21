-- Migration: 007_create_elearning_core.sql
-- Description: Core E-Learning, Interactive Video, Code Playground, Quizzes, and Progress Tracking tables.

-- 1. Categories
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  slug VARCHAR(150) NOT NULL UNIQUE,
  description TEXT NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial categories
INSERT IGNORE INTO categories (id, name, slug, description, display_order) VALUES
('cat-swe', 'Software Engineering', 'software-engineering', 'Full-stack systems, modern frontend architectures, and distributed services.', 1),
('cat-ai', 'Applied AI & Data', 'applied-ai-data', 'Practical machine learning, computer vision, and NLP workflows.', 2),
('cat-media', 'Media & Production', 'media-production', 'Interactive media production, digital audio workstations, and streaming video.', 3),
('cat-cloud', 'Cloud & Security', 'cloud-security', 'Resilient cloud infrastructure, database scaling, and defensive security.', 4);

-- 2. Update courses with slug and instructor_id
ALTER TABLE courses ADD COLUMN IF NOT EXISTS slug VARCHAR(150) NULL AFTER id;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS instructor_id INT NULL AFTER instructor_bio;

UPDATE courses SET slug = id WHERE slug IS NULL;

-- 3. Enhance course_lessons with rich content, video, slug, publication status
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS slug VARCHAR(150) NULL AFTER id;
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS description TEXT NULL AFTER title;
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS video_url VARCHAR(500) NULL AFTER duration_minutes;
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS content LONGTEXT NULL AFTER video_url;
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER content;

UPDATE course_lessons SET slug = id WHERE slug IS NULL;

-- 4. Lesson Progress Tracking
CREATE TABLE IF NOT EXISTS lesson_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  course_id VARCHAR(100) NOT NULL,
  lesson_id VARCHAR(100) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT TRUE,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_user_lesson (user_id, lesson_id),
  INDEX idx_lp_user_course (user_id, course_id),
  INDEX idx_lp_lesson (lesson_id),
  CONSTRAINT fk_lp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_lp_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_lp_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Code Exercises for In-Browser Playground
CREATE TABLE IF NOT EXISTS code_exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  instructions TEXT NOT NULL,
  initial_html MEDIUMTEXT NOT NULL,
  initial_css MEDIUMTEXT NOT NULL,
  initial_js MEDIUMTEXT NOT NULL,
  solution_html MEDIUMTEXT NULL,
  solution_css MEDIUMTEXT NULL,
  solution_js MEDIUMTEXT NULL,
  test_rubric JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_exercise_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Exercise Submissions (Text-only persistence; strictly client-side preview execution)
CREATE TABLE IF NOT EXISTS exercise_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exercise_id INT NOT NULL,
  user_id INT NOT NULL,
  submitted_html MEDIUMTEXT NOT NULL,
  submitted_css MEDIUMTEXT NOT NULL,
  submitted_js MEDIUMTEXT NOT NULL,
  status ENUM('draft', 'submitted', 'passed') NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_es_user (user_id),
  CONSTRAINT fk_es_exercise FOREIGN KEY (exercise_id) REFERENCES code_exercises(id) ON DELETE CASCADE,
  CONSTRAINT fk_es_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. WebVTT Subtitles
CREATE TABLE IF NOT EXISTS video_subtitles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id VARCHAR(100) NOT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'en',
  label VARCHAR(50) NOT NULL DEFAULT 'English',
  vtt_content LONGTEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_subtitles_lesson (lesson_id),
  CONSTRAINT fk_subtitles_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Interactive Video Markers (Timestamp-based trigger cues for questions/notes)
CREATE TABLE IF NOT EXISTS video_interactive_markers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id VARCHAR(100) NOT NULL,
  timestamp_seconds INT NOT NULL,
  marker_type ENUM('info', 'quiz', 'reflection') NOT NULL DEFAULT 'info',
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  question_payload JSON NULL,
  duration_seconds INT NOT NULL DEFAULT 15,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_markers_lesson (lesson_id, timestamp_seconds),
  CONSTRAINT fk_markers_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Quizzes
CREATE TABLE IF NOT EXISTS quizzes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  instructions TEXT NOT NULL,
  passing_score INT NOT NULL DEFAULT 70,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_quizzes_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Quiz Questions
CREATE TABLE IF NOT EXISTS quiz_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT NOT NULL,
  question_text TEXT NOT NULL,
  question_type ENUM('single_choice', 'multiple_choice') NOT NULL DEFAULT 'single_choice',
  display_order INT NOT NULL DEFAULT 1,
  explanation TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_qq_quiz (quiz_id),
  CONSTRAINT fk_qq_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Quiz Options (Authoritative is_correct stored server-side only)
CREATE TABLE IF NOT EXISTS quiz_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question_id INT NOT NULL,
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT NOT NULL DEFAULT 1,
  INDEX idx_qo_question (question_id),
  CONSTRAINT fk_qo_question FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Quiz Attempts & Server-Side Scoring Records
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT NOT NULL,
  user_id INT NOT NULL,
  score INT NOT NULL,
  passed BOOLEAN NOT NULL,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_qa_user (user_id),
  INDEX idx_qa_quiz (quiz_id),
  CONSTRAINT fk_qa_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  CONSTRAINT fk_qa_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  attempt_id INT NOT NULL,
  question_id INT NOT NULL,
  selected_option_id INT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  INDEX idx_qaa_attempt (attempt_id),
  CONSTRAINT fk_qaa_attempt FOREIGN KEY (attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  CONSTRAINT fk_qaa_question FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE,
  CONSTRAINT fk_qaa_option FOREIGN KEY (selected_option_id) REFERENCES quiz_options(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
