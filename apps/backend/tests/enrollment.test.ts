import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { enrollmentService } from '../src/services/enrollment.service';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@elearning/shared';

describe('Enrollment Endpoints (/api/v1/enrollments)', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/enrollments', () => {
    it('should reject unauthenticated enrollment with 401', async () => {
      const res = await request(app).post('/api/v1/enrollments').send({
        courseId: 'fullstack-cloud-systems',
      });

      expect(res.status).toBe(401);
    });

    it('should allow student to enroll in course and return 201', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
      });

      vi.spyOn(enrollmentService, 'enroll').mockResolvedValue({
        id: 101,
        alreadyEnrolled: false,
        status: 'active',
        message: 'Successfully enrolled in programme',
      });

      const res = await request(app)
        .post('/api/v1/enrollments')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          courseId: 'fullstack-cloud-systems',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.alreadyEnrolled).toBe(false);
    });
  });

  describe('GET /api/v1/enrollments/my', () => {
    it('should return list of enrolled courses for authenticated user', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
      });

      vi.spyOn(enrollmentService, 'getUserEnrollments').mockResolvedValue([
        {
          enrollmentId: 101,
          courseId: 'fullstack-cloud-systems',
          courseCode: 'SWE-301',
          title: 'Full-Stack Systems & Resilient Web Engineering',
          tagline: 'Architect high-throughput web systems',
          level: 'Intermediate',
          progressPercentage: 45,
          status: 'active',
          enrolledAt: new Date().toISOString(),
          lastAccessedAt: new Date().toISOString(),
          completedAt: null,
          totalModules: 6,
          durationHours: 64,
        },
      ]);

      const res = await request(app)
        .get('/api/v1/enrollments/my')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].progressPercentage).toBe(45);
    });
  });
});

