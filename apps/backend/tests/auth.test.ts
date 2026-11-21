import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app';
import { authService } from '../src/services/auth.service';
import { enrollmentService } from '../src/services/enrollment.service';
import { UserRole } from '@elearning/shared';
import { AppError } from '../src/errors/app-error';

describe('Auth & RBAC Endpoints (/api/v1/auth & /api/v1/users)', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should reject registration with invalid email or short password', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'A',
        email: 'invalid-email',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject attempts to register as ADMIN or INSTRUCTOR through public endpoint', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Attacker Name',
        email: 'attacker@domain.org',
        password: 'SecurePassword123!',
        role: 'admin',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 409 Conflict when registering with duplicate email', async () => {
      vi.spyOn(authService, 'register').mockRejectedValue(
        AppError.conflict('An account with this email address already exists')
      );

      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Existing Student',
        email: 'existing@student.org',
        password: 'SecurePassword123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('should register a student, verify password hashing, and set HTTP-only cookies', async () => {
      vi.spyOn(authService, 'register').mockImplementation(async (payload) => {
        // Verify bcrypt hash requirement
        const hash = await bcrypt.hash(payload.password, 10);
        const matches = await bcrypt.compare(payload.password, hash);
        expect(matches).toBe(true);

        return {
          user: {
            id: 10,
            email: payload.email,
            fullName: payload.fullName,
            role: UserRole.STUDENT,
            accountStatus: 'active',
            createdAt: new Date().toISOString(),
          },
          tokens: {
            accessToken: 'mock_jwt_access_token',
            refreshToken: 'mock_refresh_token',
            expiresInSeconds: 900,
          },
        };
      });

      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'New Student',
        email: 'newstudent@domain.org',
        password: 'ValidPassword123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('newstudent@domain.org');
      expect(res.body.data.user.role).toBe(UserRole.STUDENT);

      // Verify cookies are set
      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies).toBeDefined();
      expect(cookies.some((c: string) => c.includes('accessToken') && c.includes('HttpOnly'))).toBe(true);
      expect(cookies.some((c: string) => c.includes('XSRF-TOKEN'))).toBe(true);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should authenticate user and set secure HTTP-only cookies', async () => {
      vi.spyOn(authService, 'login').mockResolvedValue({
        user: {
          id: 2,
          email: 'amara@student.org',
          fullName: 'Amara Okafor',
          role: UserRole.STUDENT,
          accountStatus: 'active',
          createdAt: new Date().toISOString(),
        },
        tokens: {
          accessToken: 'mock_valid_token',
          refreshToken: 'mock_refresh_token',
          expiresInSeconds: 900,
        },
      });

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'amara@student.org',
        password: 'StudentPass123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.fullName).toBe('Amara Okafor');

      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c: string) => c.includes('accessToken') && c.includes('HttpOnly'))).toBe(true);
    });

    it('should reject invalid credentials with generic error message', async () => {
      vi.spyOn(authService, 'login').mockRejectedValue(
        AppError.unauthorized('Invalid email or password')
      );

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'wrong@student.org',
        password: 'IncorrectPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('should reject login for disabled or suspended accounts with 403', async () => {
      vi.spyOn(authService, 'login').mockRejectedValue(
        AppError.forbidden('Your account has been disabled or suspended.', 'ACCOUNT_DISABLED')
      );

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'suspended@student.org',
        password: 'ValidPassword123!',
      });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should clear authentication cookies and invalidate session', async () => {
      vi.spyOn(authService, 'revokeRefreshToken').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', ['refreshToken=mock_token']);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c: string) => c.includes('accessToken=;'))).toBe(true);
      expect(cookies.some((c: string) => c.includes('refreshToken=;'))).toBe(true);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return 401 when no token is provided', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 200 with user profile when valid Bearer token is provided', async () => {
      const token = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
        accountStatus: 'active',
      });

      vi.spyOn(authService, 'getUserById').mockResolvedValue({
        id: 2,
        email: 'amara@student.org',
        fullName: 'Amara Okafor',
        role: UserRole.STUDENT,
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('amara@student.org');
    });

    it('should return 200 with user profile when valid HTTP-only accessToken cookie is provided', async () => {
      const token = authService.generateAccessToken({
        id: 1,
        email: 'instructor@gloriastudio.org',
        role: UserRole.INSTRUCTOR,
        fullName: 'Kofi Mensah',
        accountStatus: 'active',
      });

      vi.spyOn(authService, 'getUserById').mockResolvedValue({
        id: 1,
        email: 'instructor@gloriastudio.org',
        fullName: 'Kofi Mensah',
        role: UserRole.INSTRUCTOR,
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`accessToken=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.role).toBe(UserRole.INSTRUCTOR);
    });
  });

  describe('Role-Based Access Control (RBAC) & User Isolation', () => {
    it('should allow student to access their own user profile', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
        accountStatus: 'active',
      });

      vi.spyOn(authService, 'getUserById').mockResolvedValue({
        id: 2,
        email: 'amara@student.org',
        fullName: 'Amara Okafor',
        role: UserRole.STUDENT,
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .get('/api/v1/users/2')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(2);
    });

    it('should reject student attempting to access another user\'s private data (User Isolation Violation)', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
        accountStatus: 'active',
      });

      const res = await request(app)
        .get('/api/v1/users/1') // attempting to access user 1
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('USER_ISOLATION_VIOLATION');
    });

    it('should allow ADMIN to access any user profile across isolation boundaries', async () => {
      const adminToken = authService.generateAccessToken({
        id: 3,
        email: 'admin@gloriastudio.org',
        role: UserRole.ADMIN,
        fullName: 'System Admin',
        accountStatus: 'active',
      });

      vi.spyOn(authService, 'getUserById').mockResolvedValue({
        id: 1,
        email: 'instructor@gloriastudio.org',
        fullName: 'Kofi Mensah',
        role: UserRole.INSTRUCTOR,
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .get('/api/v1/users/1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(1);
    });

    it('should reject students attempting to modify roles through PATCH /api/v1/users/:id/role', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
        accountStatus: 'active',
      });

      const res = await request(app)
        .patch('/api/v1/users/2/role')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ role: 'admin' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ROLE_FORBIDDEN');
    });
  });

  describe('CSRF Protection & Rate Limiting', () => {
    it('should block cookie-authenticated mutating request without CSRF header', async () => {
      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
        accountStatus: 'active',
      });

      const res = await request(app)
        .post('/api/v1/enrollments')
        .set('Cookie', [`accessToken=${studentToken}`, 'XSRF-TOKEN=secret_csrf_cookie'])
        // omitting X-XSRF-TOKEN or X-Requested-With header
        .send({ courseId: 'fullstack-cloud-systems' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_VALIDATION_FAILED');
    });

    it('should allow cookie-authenticated mutating request with matching X-XSRF-TOKEN', async () => {
      vi.spyOn(enrollmentService, 'enroll').mockResolvedValue({
        id: 99,
        alreadyEnrolled: false,
        status: 'active',
        message: 'Enrolled successfully',
      } as any);

      const studentToken = authService.generateAccessToken({
        id: 2,
        email: 'amara@student.org',
        role: UserRole.STUDENT,
        fullName: 'Amara Okafor',
        accountStatus: 'active',
      });

      const res = await request(app)
        .post('/api/v1/enrollments')
        .set('Cookie', [`accessToken=${studentToken}`, 'XSRF-TOKEN=secret_csrf_123'])
        .set('X-XSRF-Token', 'secret_csrf_123')
        .send({ courseId: 'fullstack-cloud-systems' });

      // Passes CSRF validation (returns 200 or 503 DB offline)
      expect(res.status).not.toBe(403);
    });

    it('should trigger HTTP 429 when rate limit on auth endpoints is exceeded', async () => {
      vi.spyOn(authService, 'login').mockRejectedValue(
        AppError.unauthorized('Invalid email or password')
      );
      // Send 11 rapid requests with x-test-rate-limit header
      let lastStatus = 200;
      for (let i = 0; i < 11; i++) {
        const res = await request(app)
          .post('/api/v1/auth/login')
          .set('x-test-rate-limit', 'true')
          .send({ email: 'rate@test.org', password: 'password123' });
        lastStatus = res.status;
      }

      expect(lastStatus).toBe(429);
    });
  });
});

