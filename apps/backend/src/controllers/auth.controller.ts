import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { authService } from '../services/auth.service';
import {
  RegisterRequestSchema,
  LoginRequestSchema,
  GoogleCredentialRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  AuthSessionResponse,
  AuthProvidersStatus,
} from '@elearning/shared';
import { AppError } from '../errors/app-error';
import { revokeAccessToken } from '../middlewares/auth.middleware';
import { emailService } from '../services/email.service';
import {
  googleOAuthService,
  getGoogleClientId,
  isGoogleIdTokenConfigured,
  isGoogleRedirectConfigured,
  resolveFrontendOrigin,
  resolveGoogleCallbackUrl,
  sanitizeRedirectPath,
} from '../services/google-oauth.service';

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
      const authHeader = req.headers.authorization;
      const headerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      const accessToken = req.cookies?.accessToken || headerToken;
      if (accessToken) {
        revokeAccessToken(accessToken, authService.getExpiresInSeconds());
      }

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

  public static async providers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const clientId = getGoogleClientId();
      const status: AuthProvidersStatus = {
        googleEnabled: isGoogleIdTokenConfigured(),
        googleRedirectEnabled: isGoogleRedirectConfigured(),
        ...(clientId ? { googleClientId: clientId } : {}),
        emailConfigured: emailService.isConfigured(),
      };

      res.status(200).json({
        success: true,
        data: status,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async googleAuthStart(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const mode: 'login' | 'register' = req.query.mode === 'register' ? 'register' : 'login';
      const redirectTo = sanitizeRedirectPath(req.query.redirect_to);
      const frontendOrigin = resolveFrontendOrigin(req.query.origin, req.headers.referer);
      const authPath = mode === 'register' ? '/register' : '/login';

      const clientId = getGoogleClientId();
      if (!clientId || !isGoogleRedirectConfigured()) {
        const errorUrl = new URL(`${frontendOrigin}${authPath}`);
        errorUrl.searchParams.set(
          'auth_error',
          'Google Sign-In is not configured on the server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.'
        );
        res.redirect(errorUrl.toString());
        return;
      }

      const isProd = process.env.NODE_ENV === 'production';
      const nonce = crypto.randomBytes(24).toString('hex');
      res.cookie('google_oauth_state', nonce, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge: 10 * 60 * 1000,
        path: '/',
      });

      const state = googleOAuthService.createOAuthState({
        nonce,
        mode,
        frontendOrigin,
        redirectTo,
      });

      const redirectUri = resolveGoogleCallbackUrl(req);
      const authUrl = googleOAuthService.buildAuthorizationUrl({
        clientId,
        redirectUri,
        state,
      });

      res.redirect(authUrl);
    } catch (err) {
      next(err);
    }
  }

  public static async googleAuthCallback(req: Request, res: Response): Promise<void> {
    const isProd = process.env.NODE_ENV === 'production';
    const cookieNonce = req.cookies?.google_oauth_state as string | undefined;
    res.clearCookie('google_oauth_state', {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
    });

    let frontendOrigin = resolveFrontendOrigin(undefined, req.headers.referer);
    let authPath = '/login';
    let redirectTo: string | undefined;

    try {
      const rawState = typeof req.query.state === 'string' ? req.query.state : '';
      const verifiedState = googleOAuthService.verifyOAuthState(rawState, cookieNonce);
      frontendOrigin = verifiedState.frontendOrigin;
      authPath = verifiedState.mode === 'register' ? '/register' : '/login';
      redirectTo = sanitizeRedirectPath(verifiedState.redirectTo);

      if (typeof req.query.error === 'string' && req.query.error) {
        const message =
          req.query.error === 'access_denied'
            ? 'Google sign-in was cancelled.'
            : `Google authentication error: ${req.query.error}`;
        const errUrl = new URL(`${frontendOrigin}${authPath}`);
        errUrl.searchParams.set('auth_error', message);
        res.redirect(errUrl.toString());
        return;
      }

      const code = typeof req.query.code === 'string' ? req.query.code : '';
      if (!code) {
        throw AppError.badRequest('Missing authorization code from Google');
      }

      const redirectUri = resolveGoogleCallbackUrl(req);
      const googleProfile = await googleOAuthService.exchangeCodeForProfile(code, redirectUri);
      const session = await authService.authenticateWithGoogle(googleProfile);

      setAuthCookies(res, session);

      const successUrl = new URL(`${frontendOrigin}${authPath}`);
      successUrl.searchParams.set('google_auth', 'success');
      if (redirectTo) {
        successUrl.searchParams.set('redirect_to', redirectTo);
      }
      res.redirect(successUrl.toString());
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in. Please try again.';
      const errUrl = new URL(`${frontendOrigin}${authPath}`);
      errUrl.searchParams.set('auth_error', message);
      res.redirect(errUrl.toString());
    }
  }

  public static async googleCredentialLogin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const validated = await GoogleCredentialRequestSchema.parseAsync(req.body);
      const googleProfile = await googleOAuthService.verifyGoogleIdToken(validated.credential);
      const session = await authService.authenticateWithGoogle(googleProfile);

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

  public static async forgotPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const validated = await ForgotPasswordRequestSchema.parseAsync(req.body);
      const frontendOrigin = resolveFrontendOrigin(req.headers.origin, req.headers.referer);
      const result = await authService.requestPasswordReset(validated.email, frontendOrigin);

      res.status(200).json({
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const validated = await ResetPasswordRequestSchema.parseAsync(req.body);
      const result = await authService.resetPassword(validated.token, validated.newPassword);

      res.status(200).json({
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

