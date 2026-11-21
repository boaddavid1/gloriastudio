-- Migration: 013_enhance_modules_media_and_quizzes.sql
-- Description: Adds video, document (PDF/Word), final exam indicators, and module-level quiz links.

-- 1. Enhance course_modules with video, document, final exam flag, and quiz link
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS video_url VARCHAR(1000) NULL AFTER lab_project;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS document_url VARCHAR(1000) NULL AFTER video_url;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS document_name VARCHAR(255) NULL AFTER document_url;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS is_final BOOLEAN NOT NULL DEFAULT FALSE AFTER document_name;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS quiz_id INT NULL AFTER is_final;

-- 2. Enhance course_lessons with document attachment support
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS document_url VARCHAR(1000) NULL AFTER video_url;
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS document_name VARCHAR(255) NULL AFTER document_url;

-- 3. Allow quizzes to be directly associated with course modules
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS module_id VARCHAR(100) NULL AFTER lesson_id;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS course_id VARCHAR(100) NULL AFTER module_id;
ALTER TABLE quizzes MODIFY COLUMN lesson_id VARCHAR(100) NULL;

-- 4. Add index on module_id in quizzes if not exists
CREATE INDEX IF NOT EXISTS idx_quizzes_module ON quizzes (module_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_course ON quizzes (course_id);

