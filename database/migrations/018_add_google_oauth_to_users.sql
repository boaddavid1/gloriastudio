-- Migration: 018_add_google_oauth_to_users.sql
-- Description: Adds Google OAuth provider columns and allows passwordless OAuth users.

ALTER TABLE users
  MODIFY COLUMN password_hash VARCHAR(255) NULL,
  ADD COLUMN google_id VARCHAR(255) NULL UNIQUE AFTER password_hash,
  ADD COLUMN auth_provider VARCHAR(50) NOT NULL DEFAULT 'local' AFTER google_id,
  ADD COLUMN avatar_url VARCHAR(500) NULL AFTER auth_provider;
