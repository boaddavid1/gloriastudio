import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service';
import { ApiSuccessResponse, UserRole } from '@elearning/shared';
import { AppError } from '../errors/app-error';

export class AnalyticsController {
  /**
   * GET /api/v1/analytics/student
   * Retrieves personal learner metrics, quiz attempt history, and progress.
   */
  public async getStudentAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const analytics = await analyticsService.getStudentAnalytics(userId);

      const response: ApiSuccessResponse<typeof analytics> = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/analytics/instructor
   * Retrieves analytics strictly for courses authored by the authenticated instructor.
   */
  public async getInstructorAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      const role = req.user?.role as UserRole;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      if (role !== UserRole.INSTRUCTOR && role !== UserRole.ADMIN && role !== UserRole.SUPER_ADMIN) {
        throw AppError.forbidden('Only instructors and administrators can access instructor analytics');
      }

      const analytics = await analyticsService.getInstructorAnalytics(userId);

      const response: ApiSuccessResponse<typeof analytics> = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/analytics/admin
   * Retrieves platform-wide health, registration, and activity analytics for Admins.
   */
  public async getAdminAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const role = req.user?.role as UserRole;
      if (role !== UserRole.ADMIN && role !== UserRole.SUPER_ADMIN) {
        throw AppError.forbidden('Administrative privileges required');
      }

      const analytics = await analyticsService.getAdminAnalytics();

      const response: ApiSuccessResponse<typeof analytics> = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();

