import { Request, Response, NextFunction } from 'express';
import { lessonService } from '../services/lesson.service';
import { AppError } from '../errors/app-error';

export class LessonController {
  public static async getLesson(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { courseId, lessonId } = req.params;
      if (!courseId || !lessonId) {
        throw AppError.badRequest('courseId and lessonId parameters are required');
      }

      const lesson = await lessonService.getLessonDetails(
        courseId,
        lessonId,
        req.user?.id,
        req.user?.role
      );

      res.status(200).json({
        success: true,
        data: lesson,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getLessonById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { lessonId } = req.params;
      if (!lessonId) {
        throw AppError.badRequest('lessonId parameter is required');
      }

      const lesson = await lessonService.getLessonDetailsById(
        lessonId,
        req.user?.id,
        req.user?.role
      );

      res.status(200).json({
        success: true,
        data: lesson,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async markComplete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { courseId, lessonId } = req.params;
      if (!courseId || !lessonId) {
        throw AppError.badRequest('courseId and lessonId parameters are required');
      }

      const completed = req.body?.completed !== false;
      const progress = await lessonService.markLessonComplete(courseId, lessonId, req.user.id, completed);

      res.status(200).json({
        success: true,
        data: progress,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

