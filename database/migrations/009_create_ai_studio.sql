-- =============================================================================
-- Migration 009: AI Learning Assistant & Educational Media Studio Schema
-- Phase 5 Core Persistence: AI Generation History, Drafts, and Daily Usage Records
-- =============================================================================

-- 1. AI Generation History & Saved Drafts
CREATE TABLE IF NOT EXISTS ai_generation_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  generation_type ENUM(
    'tutor_chat',
    'lesson_summary',
    'practice_questions',
    'code_explanation',
    'lesson_script',
    'video_outline',
    'subtitles',
    'course_content'
  ) NOT NULL,
  course_id VARCHAR(50) NULL,
  lesson_id VARCHAR(50) NULL,
  title VARCHAR(255) NOT NULL,
  prompt_summary VARCHAR(500) NULL,
  input_metadata JSON NULL,
  generated_content LONGTEXT NOT NULL,
  provider VARCHAR(50) NOT NULL DEFAULT 'gemini',
  model VARCHAR(100) NULL,
  status ENUM('draft', 'saved', 'reviewed', 'published', 'archived') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ai_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_ai_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE SET NULL,
  INDEX idx_ai_user_created (user_id, created_at),
  INDEX idx_ai_type (generation_type),
  INDEX idx_ai_course (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Daily User AI Usage Quota Tracking
CREATE TABLE IF NOT EXISTS ai_usage_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  usage_date DATE NOT NULL,
  request_count INT NOT NULL DEFAULT 1,
  total_input_chars INT NOT NULL DEFAULT 0,
  total_output_chars INT NOT NULL DEFAULT 0,
  last_request_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_usage_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_daily_usage (user_id, usage_date),
  INDEX idx_usage_date (usage_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

