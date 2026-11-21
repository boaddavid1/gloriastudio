import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { authService } from '../services/auth.service';
import { RegisterRequestSchema, LoginRequestSchema, AuthSessionResponse } from '@elearning/shared';
import { AppError } from '../errors/app-error';

function setAuthCookies(res: Response, session: AuthSessionResponse): void {
  const isProd = process.env.NODE_ENV === 'production';

  // Secure HTTP-Only access token cookie
  res.cookie('accessToken', session.tokens.accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: session.tokens.expiresInSeconds * 1000,
    path: '/',
  });

  // Secure HTTP-Only refresh token cookie
  if (session.tokens.refreshToken) {
    res.cookie('refreshToken', session.tokens.refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  // Readable CSRF cookie for client-side X-XSRF-TOKEN header mirroring
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie('XSRF-TOKEN', csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookies(res: Response): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('accessToken', { httpOnly: true, secure: isProd, sameSite: 'lax', path: '/' });
  res.clearCookie('refreshToken', { httpOnly: true, secure: isProd, sameSite: 'lax', path: '/' });
  res.clearCookie('XSRF-TOKEN', { httpOnly: false, secure: isProd, sameSite: 'lax', path: '/' });
}

export class AuthController {
  public static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = await RegisterRequestSchema.parseAsync(req.body);
      const session = await authService.register(validated);

      setAuthCookies(res, session);

      res.status(201).json({
        success: true,
        data: session,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = await LoginRequestSchema.parseAsync(req.body);
      const session = await authService.login(validated);

      setAuthCookies(res, session);

      res.status(200).json({
        success: true,
        data: session,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const user = await authService.getUserById(req.user.id);
      if (!user) {
        throw AppError.notFound('User profile not found');
      }

      res.status(200).json({
        success: true,
        data: user,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
      if (refreshToken) {
        await authService.revokeRefreshToken(refreshToken);
      }

      clearAuthCookies(res);
      res.status(200).json({
        success: true,
        data: { message: 'Signed out successfully' },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

