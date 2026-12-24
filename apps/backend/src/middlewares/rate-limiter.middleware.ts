import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app-error';

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

/**
 * Creates an in-memory sliding-window rate limiter middleware.
 * @param windowMs Time window in milliseconds
 * @param maxRequests Maximum requests allowed within windowMs per IP
 * @param message Custom message on rate limit exceeded
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
}) {
  const { windowMs, maxRequests, message } = options;
  const store = new Map<string, RateLimitRecord>();

  // Periodically purge expired records to prevent memory leak
  const interval = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      if (now > record.resetAt) {
        store.delete(key);
      }
    }
  }, Math.max(windowMs, 30000));

  // Ensure timer does not prevent process exit
  interval.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    // In test environment, allow bypassing unless specifically testing rate limiter
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit']) {
      return next();
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown-ip';
    const key = `${req.baseUrl || ''}${req.path}:${ip}`;
    const now = Date.now();

    const record = store.get(key);

    if (!record || now > record.resetAt) {
      store.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });
      return next();
    }

    if (record.count >= maxRequests) {
      const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return next(
        new AppError(
          message || 'Too many authentication attempts. Please try again later.',
          429,
          'RATE_LIMIT_EXCEEDED'
        )
      );
    }

    record.count += 1;
    next();
  };
}

/**
 * Strict rate limiter for authentication endpoints:
 * 10 requests per minute per IP address.
 */
export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'Too many authentication attempts. Please wait 60 seconds before trying again.',
});

/**
 * Rate limiter for AI processing endpoints:
 * 30 requests per minute per IP address to protect against API quota exhaustion and abuse.
 */
export const aiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'AI request rate limit reached. Please wait a minute before making more requests.',
});

export const uploadRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Upload rate limit reached. Please wait a minute before uploading more files.',
});

