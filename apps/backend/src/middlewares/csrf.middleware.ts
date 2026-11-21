import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AppError } from '../errors/app-error';

/**
 * Double-submit cookie CSRF Protection Middleware.
 * Automatically issues a readable XSRF-TOKEN cookie on safe requests.
 * Enforces X-XSRF-TOKEN or X-Requested-With header validation on mutating requests
 * when ambient cookie authentication (accessToken) is used.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  const isProd = process.env.NODE_ENV === 'production';

  // Ensure XSRF-TOKEN cookie exists on safe GET / HEAD / OPTIONS requests
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    if (!req.cookies?.['XSRF-TOKEN']) {
      const token = crypto.randomBytes(24).toString('hex');
      res.cookie('XSRF-TOKEN', token, {
        httpOnly: false, // Must be readable by client JavaScript to mirror into request header
        secure: isProd,
        sameSite: 'lax',
        path: '/',
      });
    }
    return next();
  }

  // Mutating requests: POST, PUT, PATCH, DELETE
  // If the request uses ambient cookie authentication (accessToken in cookies)
  const hasCookieAuth = Boolean(req.cookies?.accessToken);

  if (hasCookieAuth) {
    const headerCsrfToken = req.headers['x-xsrf-token'] || req.headers['x-csrf-token'];
    const cookieCsrfToken = req.cookies?.['XSRF-TOKEN'];
    const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';

    // Must have matching double-submit cookie or trusted X-Requested-With header
    const tokenMatches =
      Boolean(headerCsrfToken) &&
      Boolean(cookieCsrfToken) &&
      headerCsrfToken === cookieCsrfToken;

    if (!tokenMatches && !hasRequestedWith) {
      return next(
        AppError.forbidden(
          'Cross-Site Request Forgery (CSRF) validation failed. Request rejected.',
          'CSRF_VALIDATION_FAILED'
        )
      );
    }
  }

  next();
}

