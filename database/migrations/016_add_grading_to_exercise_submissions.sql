-- Migration: 016_add_grading_to_exercise_submissions.sql
-- Description: Adds grade score, instructor feedback, and grading audit timestamps to exercise submissions

ALTER TABLE exercise_submissions
  ADD COLUMN grade INT NULL AFTER status,
  ADD COLUMN feedback TEXT NULL AFTER grade,
  ADD COLUMN graded_by INT NULL AFTER feedback,
  ADD COLUMN graded_at TIMESTAMP NULL AFTER graded_by;

ALTER TABLE exercise_submissions
  ADD CONSTRAINT fk_es_graded_by FOREIGN KEY (graded_by) REFERENCES users(id) ON DELETE SET NULL;

