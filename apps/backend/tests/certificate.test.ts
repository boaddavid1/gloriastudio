import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { certificateService } from '../src/services/certificate.service';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@elearning/shared';
import { AppError } from '../src/errors/app-error';

describe('Certificate Endpoints (/api/v1/certificates)', () => {
  const app = createApp();

  const studentToken = authService.generateAccessToken({
    id: 10,
    email: 'student@domain.edu',
    role: UserRole.STUDENT,
    fullName: 'Jane Doe',
  });

  const otherStudentToken = authService.generateAccessToken({
    id: 99,
    email: 'other@domain.edu',
    role: UserRole.STUDENT,
    fullName: 'Other Student',
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/certificates/verify/:code (Public Verification)', () => {
    it('should successfully verify a valid certificate code and return sanitized public data', async () => {
      vi.spyOn(certificateService, 'verifyCertificate').mockResolvedValue({
        isValid: true,
        certificate: {
          code: 'VANGUARD-2026-A1B2-C3D4',
          courseTitle: 'Full-Stack Systems & Resilient Web Engineering',
          studentName: 'Jane Doe',
          instructorName: 'Kofi Mensah',
          issuingOrganization: 'Vanguard Studio Academy',
          issuedAt: '2026-11-12T10:00:00Z',
          criteriaMet: {
            completedLessons: 12,
            totalLessons: 12,
            passedQuizzes: 3,
            totalQuizzes: 3,
            averageScore: 92,
          },
        },
      });

      const res = await request(app).get('/api/v1/certificates/verify/VANGUARD-2026-A1B2-C3D4');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isValid).toBe(true);
      expect(res.body.data.certificate.studentName).toBe('Jane Doe');
      expect(res.body.data.certificate.code).toBe('VANGUARD-2026-A1B2-C3D4');
      // Ensure private fields like userId or email are NOT in the public response
      expect(res.body.data.certificate.userId).toBeUndefined();
      expect(res.body.data.certificate.email).toBeUndefined();
    });

    it('should return 404 when certificate code is not found', async () => {
      vi.spyOn(certificateService, 'verifyCertificate').mockRejectedValue(
        AppError.notFound('Certificate verification failed: No valid record matches this identifier.')
      );

      const res = await request(app).get('/api/v1/certificates/verify/INVALID-CODE');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/v1/certificates/claim', () => {
    it('should require authentication', async () => {
      const res = await request(app).post('/api/v1/certificates/claim').send({ courseId: 'web-dev-101' });

      expect(res.status).toBe(401);
    });

    it('should reject claim with 400 when completion criteria are not met', async () => {
      vi.spyOn(certificateService, 'claimCertificate').mockRejectedValue(
        AppError.badRequest(
          'Course completion criteria not satisfied. Complete all 10 lessons and pass all 2 quizzes before requesting a certificate.',
          [
            { field: 'completedLessons', message: '6 of 10 lessons completed.', code: 'INCOMPLETE_LESSONS' },
            { field: 'passedQuizzes', message: '1 of 2 quizzes passed.', code: 'INCOMPLETE_QUIZZES' },
          ],
          'CRITERIA_NOT_MET'
        )
      );

      const res = await request(app)
        .post('/api/v1/certificates/claim')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ courseId: 'web-dev-101' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CRITERIA_NOT_MET');
      expect(res.body.error.details.length).toBe(2);
    });

    it('should grant and return certificate when student meets all criteria', async () => {
      vi.spyOn(certificateService, 'claimCertificate').mockResolvedValue({
        id: 'cert-123',
        userId: 10,
        courseId: 'web-dev-101',
        certificateCode: 'VANGUARD-2026-X9Y8-Z7W6',
        studentName: 'Jane Doe',
        courseTitle: 'Full-Stack Systems & Resilient Web Engineering',
        instructorName: 'Kofi Mensah',
        issuingOrganization: 'Vanguard Studio Academy',
        issuedAt: '2026-11-12T12:00:00Z',
        criteriaMet: {
          completedLessons: 10,
          totalLessons: 10,
          passedQuizzes: 2,
          totalQuizzes: 2,
          averageScore: 95,
        },
      });

      const res = await request(app)
        .post('/api/v1/certificates/claim')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ courseId: 'web-dev-101' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.certificateCode).toBe('VANGUARD-2026-X9Y8-Z7W6');
      expect(res.body.data.courseTitle).toBe('Full-Stack Systems & Resilient Web Engineering');
    });
  });

  describe('GET /api/v1/certificates/my', () => {
    it('should return list of certificates earned by the authenticated user', async () => {
      vi.spyOn(certificateService, 'getMyCertificates').mockResolvedValue([
        {
          id: '1',
          userId: 10,
          courseId: 'web-dev-101',
          certificateCode: 'VANGUARD-2026-1111-2222',
          studentName: 'Jane Doe',
          courseTitle: 'Introduction to Modern Web Development',
          instructorName: 'Amina Bello',
          issuingOrganization: 'Vanguard Studio Academy',
          issuedAt: '2026-11-10T14:00:00Z',
          criteriaMet: {
            completedLessons: 8,
            totalLessons: 8,
            passedQuizzes: 2,
            totalQuizzes: 2,
            averageScore: 88,
          },
        },
      ]);

      const res = await request(app)
        .get('/api/v1/certificates/my')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].certificateCode).toBe('VANGUARD-2026-1111-2222');
    });
  });

  describe('GET /api/v1/certificates/:id (IDOR Protection)', () => {
    it('should prevent a student from retrieving another student certificate', async () => {
      vi.spyOn(certificateService, 'getCertificateById').mockRejectedValue(
        AppError.forbidden("Access denied: You cannot view another student's certificate record.")
      );

      const res = await request(app)
        .get('/api/v1/certificates/123')
        .set('Authorization', `Bearer ${otherStudentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });
});
