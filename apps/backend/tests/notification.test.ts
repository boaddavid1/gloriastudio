import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { notificationService } from '../src/services/notification.service';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@elearning/shared';

describe('Notification Endpoints (/api/v1/notifications)', () => {
  const app = createApp();

  const studentToken = authService.generateAccessToken({
    id: 10,
    email: 'student@gloria.org',
    role: UserRole.STUDENT,
    fullName: 'Test Student',
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/notifications', () => {
    it('should reject unauthenticated request with 401', async () => {
      const res = await request(app).get('/api/v1/notifications');
      expect(res.status).toBe(401);
    });

    it('should return paginated list of notifications for authenticated user', async () => {
      vi.spyOn(notificationService, 'getUserNotifications').mockResolvedValue({
        notifications: [
          {
            id: 1,
            recipientId: 10,
            actorId: 1,
            actorName: 'Faculty Mentor',
            title: 'Assignment Evaluated',
            message: 'Your assignment has been graded.',
            category: 'grade',
            actionUrl: '/dashboard',
            actionLabel: 'View Grade',
            isRead: false,
            readAt: null,
            createdAt: new Date().toISOString(),
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        unreadCount: 1,
      });

      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.notifications.length).toBe(1);
      expect(res.body.data.unreadCount).toBe(1);
    });
  });

  describe('GET /api/v1/notifications/unread-count', () => {
    it('should return unread count for user', async () => {
      vi.spyOn(notificationService, 'getUnreadCount').mockResolvedValue(5);

      const res = await request(app)
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.unreadCount).toBe(5);
    });
  });

  describe('PATCH /api/v1/notifications/:id/read', () => {
    it('should mark single notification as read', async () => {
      vi.spyOn(notificationService, 'markAsRead').mockResolvedValue({
        id: 1,
        recipientId: 10,
        title: 'Assignment Evaluated',
        message: 'Graded',
        category: 'grade',
        isRead: true,
        readAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .patch('/api/v1/notifications/1/read')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isRead).toBe(true);
    });
  });

  describe('PATCH /api/v1/notifications/read-all', () => {
    it('should mark all unread notifications as read', async () => {
      vi.spyOn(notificationService, 'markAllAsRead').mockResolvedValue({ updatedCount: 3 });

      const res = await request(app)
        .patch('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.updatedCount).toBe(3);
    });
  });

  describe('DELETE /api/v1/notifications/:id', () => {
    it('should delete notification', async () => {
      vi.spyOn(notificationService, 'deleteNotification').mockResolvedValue(undefined);

      const res = await request(app)
        .delete('/api/v1/notifications/1')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});

