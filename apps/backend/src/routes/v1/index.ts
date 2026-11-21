import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import courseRoutes from './course.routes';
import enrollmentRoutes from './enrollment.routes';
import userRoutes from './user.routes';
import lessonRoutes from './lesson.routes';
import quizRoutes from './quiz.routes';
import videoRoutes from './video.routes';
import playgroundRoutes from './playground.routes';
import progressRoutes from './progress.routes';
import { aiRouter } from './ai.routes';
import adminRoutes from './admin.routes';
import certificateRoutes from './certificate.routes';
import analyticsRoutes from './analytics.routes';
import uploadRoutes from './upload.routes';
import notificationRoutes from './notification.routes';

const v1Router = Router();

v1Router.use('/health', healthRoutes);
v1Router.use('/auth', authRoutes);
v1Router.use('/courses', courseRoutes);
v1Router.use('/enrollments', enrollmentRoutes);
v1Router.use('/users', userRoutes);
v1Router.use('/lessons', lessonRoutes);
v1Router.use('/quizzes', quizRoutes);
v1Router.use('/videos', videoRoutes);
v1Router.use('/playground', playgroundRoutes);
v1Router.use('/progress', progressRoutes);
v1Router.use('/ai', aiRouter);
v1Router.use('/admin', adminRoutes);
v1Router.use('/certificates', certificateRoutes);
v1Router.use('/analytics', analyticsRoutes);
v1Router.use('/upload', uploadRoutes);
v1Router.use('/notifications', notificationRoutes);

export default v1Router;
