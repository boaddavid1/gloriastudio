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

  // CORS configuration
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes('*') ||
          allowedOrigins.includes(origin) ||
          origin.endsWith('.vercel.app')
        ) {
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

  // Body parsers - up to 50MB for video and document uploads
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Static uploads directory serving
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

