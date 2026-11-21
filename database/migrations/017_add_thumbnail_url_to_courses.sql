-- Migration: 017_add_thumbnail_url_to_courses.sql
-- Description: Adds thumbnail_url to courses table for course banner and card images

ALTER TABLE courses
  ADD COLUMN thumbnail_url VARCHAR(1000) NULL AFTER banner_gradient;

