import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { authService } from '../src/services/auth.service';
import { pool } from '../src/db/pool';
import { notificationService } from '../src/services/notification.service';
import { UserRole } from '@elearning/shared';

describe('Playground & Grading Endpoints (/api/v1/playground)', () => {
  const app = createApp();

  const instructorToken = authService.generateAccessToken({
    id: 5,
    email: 'instructor@gloria.org',
    role: UserRole.INSTRUCTOR,
    fullName: 'Professor Mensah',
  });

  const studentToken = authService.generateAccessToken({
    id: 10,
    email: 'student@gloria.org',
    role: UserRole.STUDENT,
    fullName: 'Kwame Asante',
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/playground/submissions', () => {
    it('should reject unauthenticated request with 401', async () => {
      const res = await request(app).get('/api/v1/playground/submissions');
      expect(res.status).toBe(401);
    });

    it('should reject unauthorized student with 403', async () => {
      const res = await request(app)
        .get('/api/v1/playground/submissions')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(403);
    });

    it('should return submissions queue for instructor', async () => {
      vi.spyOn(pool, 'query')
        .mockResolvedValueOnce([[{ total: 1 }] as any, []])
        .mockResolvedValueOnce([
          [
            {
              id: 1,
              exerciseId: 101,
              userId: 10,
              studentName: 'Kwame Asante',
              studentEmail: 'student@gloria.org',
              exerciseTitle: 'CSS Grid Layout Lab',
              lessonId: 'lesson-101',
              submittedHtml: '<div>Test</div>',
              submittedCss: '.test {}',
              submittedJs: '',
              status: 'submitted',
              grade: null,
              feedback: null,
              createdAt: '2026-11-17T12:00:00Z',
              gradedAt: null,
            },
          ] as any,
          [],
        ]);

      const res = await request(app)
        .get('/api/v1/playground/submissions')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items.length).toBe(1);
      expect(res.body.data.items[0].studentName).toBe('Kwame Asante');
    });
  });

  describe('PATCH /api/v1/playground/submissions/:id/grade', () => {
    it('should reject invalid grade score with 400', async () => {
      const res = await request(app)
        .patch('/api/v1/playground/submissions/1/grade')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({ grade: 150 });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('Grade must be an integer between 0 and 100');
    });

    it('should update grade, save feedback, and dispatch real-time alert', async () => {
      vi.spyOn(pool, 'query').mockResolvedValueOnce([
        [
          {
            id: 1,
            user_id: 10,
            title: 'CSS Grid Layout Lab',
            lesson_id: 'lesson-101',
            instructor_id: 5,
          },
        ] as any,
        [],
      ]);
      vi.spyOn(pool, 'execute').mockResolvedValueOnce([{ affectedRows: 1 } as any, []]);
      const notifSpy = vi.spyOn(notificationService, 'createNotification').mockResolvedValue({
        id: 99,
        recipientId: 10,
        actorId: 5,
        title: 'Lab Exercise Evaluated',
        message: 'Your code submission was graded',
        category: 'grade',
        actionUrl: '/playground/lesson-101',
        actionLabel: 'Review Code & Grade',
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .patch('/api/v1/playground/submissions/1/grade')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          grade: 92,
          feedback: 'Excellent clean CSS architecture and responsive grid definition.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.grade).toBe(92);
      expect(notifSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          recipientId: 10,
          category: 'grade',
        })
      );
    });
  });

  describe('GET /api/v1/playground/exercises/:exerciseId/submission', () => {
    it('should return latest submission for authenticated student', async () => {
      vi.spyOn(pool, 'query').mockResolvedValueOnce([
        [
          {
            id: 1,
            exerciseId: 101,
            userId: 10,
            submittedHtml: '<main>Hello</main>',
            submittedCss: 'main { color: red; }',
            submittedJs: 'console.log("hi");',
            status: 'passed',
            grade: 95,
            feedback: 'Great work!',
            createdAt: '2026-11-17T12:00:00Z',
            gradedAt: '2026-11-17T12:30:00Z',
          },
        ] as any,
        [],
      ]);

      const res = await request(app)
        .get('/api/v1/playground/exercises/101/submission')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.grade).toBe(95);
      expect(res.body.data.submittedHtml).toBe('<main>Hello</main>');
    });
  });

  describe('Access Controls on Exercise & Video Validation Routes', () => {
    it('GET /api/v1/playground/:lessonId rejects unauthenticated request with 401', async () => {
      const res = await request(app).get('/api/v1/playground/lesson-101');
      expect(res.status).toBe(401);
    });

    it('POST /api/v1/videos/validate-vtt rejects unauthenticated and student requests', async () => {
      const unauthRes = await request(app)
        .post('/api/v1/videos/validate-vtt')
        .send({ vttContent: 'WEBVTT' });
      expect(unauthRes.status).toBe(401);

      const studentRes = await request(app)
        .post('/api/v1/videos/validate-vtt')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ vttContent: 'WEBVTT' });
      expect(studentRes.status).toBe(403);
    });
  });
});

