import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { analyticsService } from '../src/services/analytics.service';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@elearning/shared';

describe('Analytics Endpoints (/api/v1/analytics)', () => {
  const app = createApp();

  const studentToken = authService.generateAccessToken({
    id: 10,
    email: 'student@domain.edu',
    role: UserRole.STUDENT,
    fullName: 'Jane Doe',
  });

  const instructorToken = authService.generateAccessToken({
    id: 20,
    email: 'instructor@domain.edu',
    role: UserRole.INSTRUCTOR,
    fullName: 'Prof. Kofi Mensah',
  });

  const adminToken = authService.generateAccessToken({
    id: 1,
    email: 'admin@domain.edu',
    role: UserRole.ADMIN,
    fullName: 'System Administrator',
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/analytics/student', () => {
    it('should return 401 when unauthenticated', async () => {
      const res = await request(app).get('/api/v1/analytics/student');
      expect(res.status).toBe(401);
    });

    it('should return real learner metrics for the authenticated student', async () => {
      vi.spyOn(analyticsService, 'getStudentAnalytics').mockResolvedValue({
        enrolledCourses: 3,
        completedCourses: 1,
        averageCompletionPercentage: 68.5,
        quizAttemptsCount: 5,
        averageQuizScore: 84.0,
        certificatesEarned: 1,
        recentActivities: [
          {
            id: 'act-1',
            activityType: 'lesson_complete',
            description: 'Completed lesson: CSS Grid Architecture',
            metadata: { lessonId: 'css-grid', courseId: 'web-dev-101' },
            createdAt: '2026-11-12T09:30:00Z',
          },
        ],
        lastAccessedLessons: [
          {
            courseId: 'web-dev-101',
            courseTitle: 'Introduction to Web Dev',
            lessonId: 'css-grid',
            lessonTitle: 'CSS Grid Architecture',
            lastAccessedAt: '2026-11-12T09:30:00Z',
          },
        ],
        quizAttempts: [
          {
            quizId: 'quiz-1',
            quizTitle: 'CSS Layouts Quiz',
            courseTitle: 'Introduction to Web Dev',
            score: 90,
            passed: true,
            completedAt: '2026-11-12T09:45:00Z',
          },
        ],
        activityByDay: [
          { date: '2026-11-10', count: 4 },
          { date: '2026-11-11', count: 7 },
          { date: '2026-11-12', count: 3 },
        ],
      });

      const res = await request(app)
        .get('/api/v1/analytics/student')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.enrolledCourses).toBe(3);
      expect(res.body.data.completedCourses).toBe(1);
      expect(res.body.data.certificatesEarned).toBe(1);
      expect(res.body.data.recentActivities.length).toBe(1);
      expect(res.body.data.activityByDay.length).toBe(3);
    });
  });

  describe('GET /api/v1/analytics/instructor', () => {
    it('should forbid students from accessing instructor analytics', async () => {
      const res = await request(app)
        .get('/api/v1/analytics/instructor')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('should return analytics strictly scoped to the instructor courses', async () => {
      vi.spyOn(analyticsService, 'getInstructorAnalytics').mockResolvedValue({
        coursesCount: 2,
        totalEnrollments: 45,
        totalCompletions: 12,
        averageCompletionRate: 26.67,
        totalCertificatesIssued: 12,
        courses: [
          {
            courseId: 'course-1',
            title: 'Modern Web Engineering',
            code: 'SWE-101',
            status: 'published',
            enrollmentsCount: 30,
            completionsCount: 8,
            completionRate: 26.67,
            totalLessons: 10,
            totalQuizzes: 2,
            averageQuizScore: 82.5,
          },
        ],
        quizSummaries: [
          {
            quizId: 'quiz-1',
            quizTitle: 'HTML/CSS Fundamentals',
            courseTitle: 'Modern Web Engineering',
            totalAttempts: 25,
            passCount: 22,
            passRate: 88.0,
            averageScore: 85.4,
          },
        ],
        recentEnrollments: [
          {
            studentName: 'Jane Doe',
            courseTitle: 'Modern Web Engineering',
            enrolledAt: '2026-11-11T12:00:00Z',
            progressPercentage: 40,
          },
        ],
      });

      const res = await request(app)
        .get('/api/v1/analytics/instructor')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.coursesCount).toBe(2);
      expect(res.body.data.totalEnrollments).toBe(45);
      expect(res.body.data.courses[0].code).toBe('SWE-101');
      expect(res.body.data.quizSummaries.length).toBe(1);
    });
  });

  describe('GET /api/v1/analytics/admin', () => {
    it('should forbid non-admins from viewing admin analytics', async () => {
      const res = await request(app)
        .get('/api/v1/analytics/admin')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('should return system-wide operational health and registration telemetry for admin', async () => {
      vi.spyOn(analyticsService, 'getAdminAnalytics').mockResolvedValue({
        usersByRole: {
          student: 150,
          instructor: 12,
          admin: 3,
          super_admin: 1,
        },
        coursesByStatus: {
          draft: 4,
          published: 18,
          archived: 1,
        },
        platformTotals: {
          totalUsers: 166,
          totalCourses: 23,
          totalEnrollments: 340,
          totalCertificatesIssued: 45,
          totalQuizSubmissions: 890,
          totalLessonCompletions: 3200,
        },
        recentActivity: [
          {
            id: 'log-1',
            userName: 'Jane Doe',
            userRole: 'student',
            action: 'cert_earned',
            details: 'Earned certificate for Modern Web Engineering',
            createdAt: '2026-11-12T10:00:00Z',
          },
        ],
        systemHealth: {
          databaseStatus: 'operational',
          dbConnectionPoolUsage: '12%',
          aiServiceStatus: 'available',
          totalErrorsLast24h: 0,
          recentErrors: [],
        },
      });

      const res = await request(app)
        .get('/api/v1/analytics/admin')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.platformTotals.totalUsers).toBe(166);
      expect(res.body.data.usersByRole.student).toBe(150);
      expect(res.body.data.systemHealth.databaseStatus).toBe('operational');
    });
  });
});

