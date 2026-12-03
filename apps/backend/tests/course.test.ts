import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { courseService } from '../src/services/course.service';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@elearning/shared';

describe('Course Endpoints (/api/v1/courses)', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/courses', () => {
    it('should return 200 with list of courses', async () => {
      vi.spyOn(courseService, 'listCourses').mockResolvedValue([
        {
          id: 'fullstack-cloud-systems',
          code: 'SWE-301',
          title: 'Full-Stack Systems & Resilient Web Engineering',
          tagline: 'Architect high-throughput web systems',
          category: 'Software Engineering',
          level: 'Intermediate',
          durationHours: 64,
          weeklyCommitmentHours: 8,
          totalModules: 6,
          rating: 4.92,
          reviewCount: 148,
          enrolledCount: 680,
          instructor: {
            name: 'Kofi Mensah',
            title: 'Principal Systems Architect',
            organization: 'Lagos Tech Hub',
            bio: 'Bio',
            verified: true,
          },
          bannerGradient: 'from-blue-900',
          featured: true,
          status: 'published',
        },
      ]);

      const res = await request(app).get('/api/v1/courses');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].code).toBe('SWE-301');
    });
  });

  describe('POST /api/v1/courses (Authorization Checks)', () => {
    it('should reject unauthenticated course creation with 401', async () => {
      const res = await request(app).post('/api/v1/courses').send({
        code: 'NEW-101',
        title: 'New Course',
      });

      expect(res.status).toBe(401);
    });

    it('should reject course creation by Student role with 403 Forbidden', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'student@domain.org',
        role: UserRole.STUDENT,
        fullName: 'Student User',
      });

      const res = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          code: 'NEW-101',
          title: 'Unauthorized Course',
        });

      expect(res.status).toBe(403);
      expect(['ROLE_FORBIDDEN', 'PERMISSION_DENIED']).toContain(res.body.error.code);
    });

    it('should allow course creation by Instructor role', async () => {
      const instructorToken = authService.generateAccessToken({
        id: 1,
        email: 'instructor@domain.org',
        role: UserRole.INSTRUCTOR,
        fullName: 'Instructor User',
      });

      vi.spyOn(courseService, 'createCourse').mockResolvedValue({
        id: 'new-course',
        code: 'AUT-201',
        title: 'Authorized Course',
        tagline: 'Course tagline text here',
        category: 'Software Engineering',
        level: 'Beginner',
        durationHours: 40,
        weeklyCommitmentHours: 6,
        totalModules: 4,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 0,
        instructor: {
          name: 'Instructor User',
          title: 'Author',
          organization: 'Vanguard Studio',
          bio: null,
          verified: true,
        },
        overview: 'Comprehensive course overview description',
        learningOutcomes: ['Outcome 1'],
        prerequisites: [],
        modules: [],
        bannerGradient: 'from-blue-900',
        featured: false,
        status: 'published',
      });

      const res = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          code: 'AUT-201',
          title: 'Authorized Course',
          tagline: 'Course tagline text here',
          category: 'Software Engineering',
          level: 'Beginner',
          durationHours: 40,
          weeklyCommitmentHours: 6,
          totalModules: 4,
          overview: 'Comprehensive course overview description text exceeding 20 chars',
          learningOutcomes: ['Outcome 1'],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toBe('AUT-201');
    });
  });

  describe('DELETE /api/v1/courses/:id', () => {
    it('should allow authorized instructor to delete course', async () => {
      const instructorToken = authService.generateAccessToken({
        id: 1,
        email: 'instructor@domain.org',
        role: UserRole.INSTRUCTOR,
        fullName: 'Instructor User',
      });

      vi.spyOn(courseService, 'deleteCourse').mockResolvedValue({ id: 'AUT-201' });

      const res = await request(app)
        .delete('/api/v1/courses/AUT-201')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe('AUT-201');
    });
  });

  describe('Module CRUD (/api/v1/courses/:courseId/modules/:moduleId)', () => {
    const instructorToken = authService.generateAccessToken({
      id: 1,
      email: 'instructor@domain.org',
      role: UserRole.INSTRUCTOR,
      fullName: 'Instructor User',
    });

    it('should allow updating a module', async () => {
      vi.spyOn(courseService, 'updateModule').mockResolvedValue({ id: 'mod-1', title: 'Updated Module' } as any);

      const res = await request(app)
        .patch('/api/v1/courses/AUT-201/modules/mod-1')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({ title: 'Updated Module' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Updated Module');
    });

    it('should allow deleting a module', async () => {
      vi.spyOn(courseService, 'deleteModule').mockResolvedValue({ id: 'mod-1' });

      const res = await request(app)
        .delete('/api/v1/courses/AUT-201/modules/mod-1')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe('mod-1');
    });
  });
});

