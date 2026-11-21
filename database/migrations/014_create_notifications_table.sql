-- Migration: 014_create_notifications_table.sql
-- Description: Persistent real-time notifications schema with recipient indexes and foreign key references

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_id INT NOT NULL,
  actor_id INT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  category ENUM('course', 'assignment', 'grade', 'announcement', 'system', 'quiz') NOT NULL DEFAULT 'system',
  action_url VARCHAR(500) NULL,
  action_label VARCHAR(100) NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_notif_recipient_unread (recipient_id, is_read, created_at DESC),
  INDEX idx_notif_recipient_created (recipient_id, created_at DESC),
  INDEX idx_notif_category (category),
  CONSTRAINT fk_notif_recipient FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
