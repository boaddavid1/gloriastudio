import { Request, Response, NextFunction } from 'express';
import { progressService } from '../services/progress.service';
import { AppError } from '../errors/app-error';
import { UserRole } from '@elearning/shared';

export class ProgressController {
  public static async getCourseProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { courseId } = req.params;
      if (!courseId) {
        throw AppError.badRequest('courseId parameter is required');
      }

      const progress = await progressService.getCourseProgress(courseId, req.user.id);

      res.status(200).json({
        success: true,
        data: progress,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getInstructorStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== UserRole.INSTRUCTOR && req.user.role !== UserRole.ADMIN) {
        throw AppError.forbidden('Instructor privileges required');
      }

      const stats = await progressService.getInstructorAnalytics(req.user.id);

      res.status(200).json({
        success: true,
        data: stats,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

