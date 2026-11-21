-- Migration: 011_create_phase6_finalization.sql
-- Description: Phase 6 Finalization schema: Enhanced certificates verification, student activity tracking, and system operational logs.

-- 1. Enhance certificates table with snapshot data and unique constraint
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS student_name VARCHAR(255) NULL AFTER course_id;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS course_title VARCHAR(255) NULL AFTER student_name;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS instructor_name VARCHAR(255) NULL AFTER course_title;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS issuing_organization VARCHAR(255) NOT NULL DEFAULT 'Gloria Studio E-Learning Foundation' AFTER instructor_name;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS completion_criteria_met JSON NULL AFTER issuing_organization;

-- Add unique constraint to prevent duplicate certificates for the same student and course
-- (Check if unique key already exists before adding)
SET @uk_exists = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'certificates'
    AND index_name = 'uq_user_course_cert'
);
SET @sql_stmt = IF(@uk_exists = 0,
  'ALTER TABLE certificates ADD UNIQUE KEY uq_user_course_cert (user_id, course_id)',
  'SELECT 1'
);
PREPARE stmt FROM @sql_stmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Student Activity Logs for authentic database-backed learning analytics
CREATE TABLE IF NOT EXISTS student_activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  activity_type ENUM(
    'login',
    'lesson_view',
    'lesson_complete',
    'quiz_attempt',
    'code_run',
    'ai_query',
    'cert_earned'
  ) NOT NULL,
  course_id VARCHAR(100) NULL,
  lesson_id VARCHAR(100) NULL,
  metadata JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sal_user_time (user_id, created_at),
  INDEX idx_sal_course_time (course_id, created_at),
  INDEX idx_sal_type (activity_type),
  CONSTRAINT fk_sal_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_sal_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. System Operational and Error Health Logs for Administrator Telemetry
CREATE TABLE IF NOT EXISTS system_operational_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  level ENUM('info', 'warn', 'error', 'critical') NOT NULL DEFAULT 'info',
  category VARCHAR(100) NOT NULL DEFAULT 'system',
  message TEXT NOT NULL,
  details JSON NULL,
  endpoint VARCHAR(255) NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sol_level (level),
  INDEX idx_sol_category (category),
  INDEX idx_sol_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

