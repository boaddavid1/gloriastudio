import { Request, Response, NextFunction } from 'express';
import { enrollmentService } from '../services/enrollment.service';
import { EnrollCourseRequestSchema } from '@elearning/shared';
import { AppError } from '../errors/app-error';

export class EnrollmentController {
  public static async enroll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required to enroll');
      }

      const { courseId } = await EnrollCourseRequestSchema.parseAsync(req.body);
      const result = await enrollmentService.enroll(req.user.id, courseId);

      const statusCode = result.alreadyEnrolled ? 200 : 201;
      res.status(statusCode).json({
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getMyEnrollments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const enrollments = await enrollmentService.getUserEnrollments(req.user.id);

      res.status(200).json({
        success: true,
        data: enrollments,
        meta: {
          count: enrollments.length,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

