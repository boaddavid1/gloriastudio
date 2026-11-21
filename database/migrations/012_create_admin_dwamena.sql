-- Migration: 012_create_admin_dwamena.sql
-- Description: Provision admin credentials for dwamena@admin.com

INSERT INTO users (email, password_hash, full_name, role, account_status)
VALUES (
  'dwamena@admin.com',
  '$2a$10$3vygp2RZugk8zg3f5b/Lc.ApSEw6nThLZaQ28QBjDwBqP1Rlwr3xm',
  'Dwamena Admin',
  'super_admin',
  'active'
)
ON DUPLICATE KEY UPDATE
  password_hash = '$2a$10$3vygp2RZugk8zg3f5b/Lc.ApSEw6nThLZaQ28QBjDwBqP1Rlwr3xm',
  role = 'super_admin',
  account_status = 'active';

