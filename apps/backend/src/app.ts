import express, { Express } from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { requestLogger } from './middlewares/logger.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { csrfProtection } from './middlewares/csrf.middleware';
import { AppError } from './errors/app-error';
import { UploadController } from './controllers/upload.controller';
import v1Router from './routes/v1';

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (allow cross-origin image/media embedding from /uploads)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS configuration (strict explicit origin allowlist; no wildcard subdomains)
  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ].filter(Boolean);
  const allowedOrigins = Array.from(
    new Set([
      ...env.CORS_ORIGIN.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter((o) => o && o !== '*'),
      ...(env.FRONTEND_URL ? [env.FRONTEND_URL.trim().replace(/\/+$/, '')] : []),
      ...vercelOrigins,
    ])
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
        if (!origin) return callback(null, true);
        const normalizedOrigin = origin.trim().replace(/\/+$/, '');
        if (allowedOrigins.includes(normalizedOrigin)) {
          return callback(null, true);
        }
        return callback(new AppError(`Origin ${origin} not allowed by CORS`, 403, 'CORS_DISALLOWED'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'X-Request-Id',
        'X-XSRF-Token',
        'X-CSRF-Token',
      ],
    })
  );

  // Larger JSON body limit strictly scoped to file upload endpoint; 1MB global limit elsewhere
  app.use('/api/v1/upload', express.json({ limit: '100mb' }), express.urlencoded({ extended: true, limit: '100mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Static uploads directory serving (hardened against inline script execution)
  const uploadsPath = process.env.VERCEL
    ? path.join('/tmp', 'uploads')
    : path.resolve(__dirname, '../uploads');
  if (!fs.existsSync(uploadsPath)) {
    try {
      fs.mkdirSync(uploadsPath, { recursive: true });
    } catch {
      // Ephemeral environments
    }
  }
  app.use('/uploads', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    next();
  });
  app.get('/uploads/:filename', UploadController.serveUploadedFile);
  app.use('/uploads', express.static(uploadsPath));

  // Cookie parser
  app.use(cookieParser());

  // CSRF protection for cookie-authenticated requests
  app.use(csrfProtection);

  // Structured request logging
  app.use(requestLogger);

  // Mount API v1 routes
  app.use('/api/v1', v1Router);

  // 404 Catch-all handler
  app.use((req, _res, next) => {
    next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
  });

  // Centralized Error Handling Middleware
  app.use(errorHandler);

  return app;
}

