import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { ApiErrorResponse } from '@elearning/shared';
import { AppError } from '../errors/app-error';
import { env } from '../config/env';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const timestamp = new Date().toISOString();
  const requestId = req.headers['x-request-id'] as string | undefined;

  // Handle explicit operational AppError
  if (err instanceof AppError) {
    const response: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
      meta: {
        timestamp,
        requestId,
      },
    };
    res.status(err.statusCode).json(response);
    return;
  }

  // Handle Zod schema validation errors
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
      code: issue.code,
    }));

    const response: ApiErrorResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request payload validation failed',
        details,
      },
      meta: {
        timestamp,
        requestId,
      },
    };
    res.status(400).json(response);
    return;
  }

  // Handle malformed JSON request bodies
  if ('type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    const response: ApiErrorResponse = {
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON payload in request body',
      },
      meta: {
        timestamp,
        requestId,
      },
    };
    res.status(400).json(response);
    return;
  }

  // Handle database connection / network failures gracefully (e.g. MySQL server offline)
  const isDbError =
    (err as { code?: string }).code === 'ECONNREFUSED' ||
    (err as { code?: string }).code === 'ENOTFOUND' ||
    (err as { code?: string }).code === 'PROTOCOL_CONNECTION_LOST' ||
    (err as { code?: string }).code === 'ER_ACCESS_DENIED_ERROR' ||
    (err as { code?: string }).code === 'ER_BAD_DB_ERROR' ||
    err.name === 'AggregateError' ||
    (err.message && (err.message.includes('ECONNREFUSED') || err.message.includes('connect EACCES')));

  if (isDbError) {
    console.error(
      JSON.stringify({
        level: 'error',
        timestamp,
        message: 'MySQL database connectivity failure',
        error: err.message,
        path: req.originalUrl,
        method: req.method,
      })
    );

    const response: ApiErrorResponse = {
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message:
          env.NODE_ENV === 'production'
            ? 'The database service is temporarily unavailable. Please try again shortly.'
            : 'Database service is unreachable. Please verify that MySQL is running on port 3306 and that database credentials in .env are configured.',
        details:
          env.NODE_ENV === 'production'
            ? undefined
            : [
                {
                  field: 'database',
                  message: `MySQL host: ${env.DB_HOST}:${env.DB_PORT}`,
                  code: 'ECONNREFUSED',
                },
              ],
      },
      meta: {
        timestamp,
        requestId,
      },
    };
    res.status(503).json(response);
    return;
  }

  // Handle unexpected unhandled errors (Sanitize - never expose internal stack or secrets)
  // Structured log for server diagnostics:
  console.error(
    JSON.stringify({
      level: 'error',
      timestamp,
      message: 'Unhandled server error',
      error: err.message,
      stack: env.NODE_ENV !== 'production' ? err.stack : undefined,
      path: req.originalUrl,
      method: req.method,
    })
  );

  const response: ApiErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal server error occurred',
    },
    meta: {
      timestamp,
      requestId,
    },
  };

  res.status(500).json(response);
}

