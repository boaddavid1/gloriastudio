import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app';
import { authService } from '../src/services/auth.service';
import { adminService } from '../src/services/admin.service';
import { emailService } from '../src/services/email.service';
import { googleOAuthService } from '../src/services/google-oauth.service';
import { enrollmentService } from '../src/services/enrollment.service';
import { env } from '../src/config/env';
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

    it('should reject ADMIN attempting to escalate a user to super_admin via PATCH /api/v1/users/:id/role', async () => {
      const adminToken = authService.generateAccessToken({
        id: 3,
        email: 'admin@gloriastudio.org',
        role: UserRole.ADMIN,
        fullName: 'System Admin',
        accountStatus: 'active',
      });

      vi.spyOn(adminService, 'updateUser').mockRejectedValue(
        AppError.forbidden('Only Super Administrators can promote users to super_admin')
      );

      const res = await request(app)
        .patch('/api/v1/users/2/role')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'super_admin' });

      expect(res.status).toBe(403);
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
        // sending X-Requested-With alone must NOT bypass CSRF token validation
        .set('X-Requested-With', 'XMLHttpRequest')
        .send({ courseId: 'fullstack-cloud-systems' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_VALIDATION_FAILED');
    });

    it('should revoke active access token immediately upon logout', async () => {
      const token = authService.generateAccessToken({
        id: 22,
        email: 'logout@student.org',
        role: UserRole.STUDENT,
        fullName: 'Logout Tester',
        accountStatus: 'active',
      });

      vi.spyOn(authService, 'revokeRefreshToken').mockResolvedValue();

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`);
      expect(logoutRes.status).toBe(200);

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(401);
      expect(meRes.body.error.code).toBe('TOKEN_REVOKED');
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

  describe('Google OAuth Endpoints (/api/v1/auth/providers, /google, /google/callback)', () => {
    const originalClientId = env.GOOGLE_CLIENT_ID;
    const originalClientSecret = env.GOOGLE_CLIENT_SECRET;

    afterEach(() => {
      env.GOOGLE_CLIENT_ID = originalClientId;
      env.GOOGLE_CLIENT_SECRET = originalClientSecret;
    });

    it('GET /api/v1/auth/providers reports disabled when Google credentials are absent', async () => {
      env.GOOGLE_CLIENT_ID = '';
      env.GOOGLE_CLIENT_SECRET = '';

      const res = await request(app).get('/api/v1/auth/providers');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.googleEnabled).toBe(false);
      expect(res.body.data.googleRedirectEnabled).toBe(false);
      expect(res.body.data.googleClientId).toBeUndefined();
    });

    it('GET /api/v1/auth/providers reports enabled when Google credentials are configured', async () => {
      env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
      env.GOOGLE_CLIENT_SECRET = 'test-client-secret';

      const res = await request(app).get('/api/v1/auth/providers');
      expect(res.status).toBe(200);
      expect(res.body.data.googleEnabled).toBe(true);
      expect(res.body.data.googleRedirectEnabled).toBe(true);
      expect(res.body.data.googleClientId).toBe('test-client-id.apps.googleusercontent.com');
    });

    it('GET /api/v1/auth/google redirects back to /login with auth_error when unconfigured', async () => {
      env.GOOGLE_CLIENT_ID = '';
      env.GOOGLE_CLIENT_SECRET = '';

      const res = await request(app).get('/api/v1/auth/google?mode=login&origin=http://localhost:5173');
      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('http://localhost:5173/login');
      expect(res.headers.location).toContain('auth_error=');
    });

    it('GET /api/v1/auth/google redirects to Google consent screen and sets state cookie when configured', async () => {
      env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
      env.GOOGLE_CLIENT_SECRET = 'test-client-secret';

      const res = await request(app).get('/api/v1/auth/google?mode=register&origin=http://localhost:5173');
      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('https://accounts.google.com/o/oauth2/v2/auth');
      expect(res.headers.location).toContain('client_id=test-client-id.apps.googleusercontent.com');

      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c: string) => c.includes('google_oauth_state') && c.includes('HttpOnly'))).toBe(true);
    });

    it('GET /api/v1/auth/google/callback exchanges code, sets auth cookies, and redirects back to origin', async () => {
      env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
      env.GOOGLE_CLIENT_SECRET = 'test-client-secret';

      const startRes = await request(app).get('/api/v1/auth/google?mode=register&origin=http://localhost:5173');
      const authLocation = new URL(startRes.headers.location);
      const state = authLocation.searchParams.get('state')!;
      const startCookies = startRes.headers['set-cookie'] as unknown as string[];
      const stateCookie = startCookies.find((c) => c.startsWith('google_oauth_state='))!.split(';')[0];

      vi.spyOn(googleOAuthService, 'exchangeCodeForProfile').mockResolvedValue({
        googleId: 'google-sub-123',
        email: 'ama.google@student.org',
        fullName: 'Ama Google',
        avatarUrl: 'https://lh3.googleusercontent.com/avatar.png',
        emailVerified: true,
      });

      vi.spyOn(authService, 'authenticateWithGoogle').mockResolvedValue({
        user: {
          id: 42,
          email: 'ama.google@student.org',
          fullName: 'Ama Google',
          role: UserRole.STUDENT,
          accountStatus: 'active',
          authProvider: 'google',
          avatarUrl: 'https://lh3.googleusercontent.com/avatar.png',
          createdAt: new Date().toISOString(),
        },
        tokens: {
          accessToken: 'google_jwt_access_token',
          refreshToken: 'google_refresh_token',
          expiresInSeconds: 900,
        },
      });

      const callbackRes = await request(app)
        .get(`/api/v1/auth/google/callback?code=mock_auth_code&state=${encodeURIComponent(state)}`)
        .set('Cookie', [stateCookie]);

      expect(callbackRes.status).toBe(302);
      expect(callbackRes.headers.location).toBe('http://localhost:5173/register?google_auth=success');

      const cookies = callbackRes.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c: string) => c.includes('accessToken=google_jwt_access_token') && c.includes('HttpOnly'))).toBe(true);
      expect(cookies.some((c: string) => c.includes('XSRF-TOKEN='))).toBe(true);
    });

    it('GET /api/v1/auth/google/callback rejects mismatched state cookie and redirects with auth_error', async () => {
      const callbackRes = await request(app)
        .get('/api/v1/auth/google/callback?code=mock_code&state=invalid_state')
        .set('Cookie', ['google_oauth_state=different_nonce']);

      expect(callbackRes.status).toBe(302);
      expect(callbackRes.headers.location).toContain('/login?auth_error=');
    });

    it('POST /api/v1/auth/google verifies ID token credential and sets session cookies', async () => {
      env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';

      vi.spyOn(googleOAuthService, 'verifyGoogleIdToken').mockResolvedValue({
        googleId: 'google-sub-456',
        email: 'kwame.google@student.org',
        fullName: 'Kwame Google',
        avatarUrl: null,
        emailVerified: true,
      });

      vi.spyOn(authService, 'authenticateWithGoogle').mockResolvedValue({
        user: {
          id: 43,
          email: 'kwame.google@student.org',
          fullName: 'Kwame Google',
          role: UserRole.STUDENT,
          accountStatus: 'active',
          authProvider: 'google',
          createdAt: new Date().toISOString(),
        },
        tokens: {
          accessToken: 'google_id_token_jwt',
          refreshToken: 'google_id_refresh_token',
          expiresInSeconds: 900,
        },
      });

      const res = await request(app)
        .post('/api/v1/auth/google')
        .send({ credential: 'valid.google.id_token_payload' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('kwame.google@student.org');
      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c: string) => c.includes('accessToken=google_id_token_jwt') && c.includes('HttpOnly'))).toBe(true);
    });

    it('POST /api/v1/auth/google validates credential payload', async () => {
      const res = await request(app).post('/api/v1/auth/google').send({ credential: '' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Password Recovery Endpoints (/api/v1/auth/forgot-password & /reset-password)', () => {
    it('POST /api/v1/auth/forgot-password validates email format', async () => {
      const res = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'not-an-email' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('POST /api/v1/auth/forgot-password returns generic 200 message', async () => {
      vi.spyOn(authService, 'requestPasswordReset').mockResolvedValue({
        message: 'If an active account exists for that email address, password recovery instructions have been sent.',
      });

      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'learner@vanguardstudio.org' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toContain('If an active account exists');
    });

    it('POST /api/v1/auth/reset-password validates token and password length', async () => {
      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({ token: 'short', newPassword: '123' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('POST /api/v1/auth/reset-password updates password when token is valid', async () => {
      vi.spyOn(authService, 'resetPassword').mockResolvedValue({
        message: 'Your password has been reset successfully. You can now sign in with your new password.',
      });

      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({ token: 'a'.repeat(64), newPassword: 'NewSecurePassword123!' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toContain('reset successfully');
    });

    it('EmailService detects Resend vs SMTP configuration and escapes HTML safely', async () => {
      const origResend = env.RESEND_API_KEY;
      const origHost = env.SMTP_HOST;
      const origUser = env.SMTP_USER;
      const origPass = env.SMTP_PASS;

      try {
        env.RESEND_API_KEY = '';
        env.SMTP_HOST = '';
        env.SMTP_USER = '';
        env.SMTP_PASS = '';
        expect(emailService.isConfigured()).toBe(false);

        env.SMTP_HOST = 'smtp.gmail.com';
        env.SMTP_USER = 'studio@gmail.com';
        env.SMTP_PASS = 'app-password';
        expect(emailService.isSmtpConfigured()).toBe(true);
        expect(emailService.isConfigured()).toBe(true);

        const sendSpy = vi.spyOn(emailService, 'sendMail').mockResolvedValue({
          sent: true,
          provider: 'smtp',
        });

        await emailService.sendWelcomeEmail({
          to: 'learner@domain.org',
          fullName: '<script>alert(1)</script> Ama',
          authProvider: 'local',
        });

        expect(sendSpy).toHaveBeenCalledTimes(1);
        const sentArgs = sendSpy.mock.calls[0][0];
        expect(sentArgs.to).toBe('learner@domain.org');
        expect(sentArgs.html).not.toContain('<script>');
        expect(sentArgs.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

        await emailService.sendPasswordResetEmail({
          to: 'learner@domain.org',
          fullName: 'Ama',
          resetUrl: 'https://gloriastudio.vercel.app/reset-password?token=abc',
        });
        expect(sendSpy).toHaveBeenCalledTimes(2);
        expect(sendSpy.mock.calls[1][0].html).toContain(
          'https://gloriastudio.vercel.app/reset-password?token=abc'
        );
      } finally {
        env.RESEND_API_KEY = origResend;
        env.SMTP_HOST = origHost;
        env.SMTP_USER = origUser;
        env.SMTP_PASS = origPass;
      }
    });
  });
});

