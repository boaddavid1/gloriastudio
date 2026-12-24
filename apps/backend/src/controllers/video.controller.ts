import { Request, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { UserRole } from '@elearning/shared';
import { videoService, parseAndValidateWebVTT } from '../services/video.service';
import { AppError } from '../errors/app-error';
import { executePrepared } from '../db/pool';

export class VideoController {
  private static async verifyLessonMediaAccess(req: Request, lessonId: string): Promise<void> {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    const [rows] = await executePrepared<RowDataPacket[]>(
      `SELECT l.id, l.is_published, c.id AS course_id, c.status AS course_status, c.instructor_id
       FROM course_lessons l
       JOIN course_modules m ON l.module_id = m.id
       JOIN courses c ON m.course_id = c.id
       WHERE l.id = ? OR l.slug = ?
       LIMIT 1`,
      [lessonId, lessonId]
    );

    if (rows.length === 0) {
      return;
    }

    const lesson = rows[0];
    const isOwnerOrAdmin =
      req.user.role === UserRole.ADMIN ||
      req.user.role === UserRole.SUPER_ADMIN ||
      (req.user.role === UserRole.INSTRUCTOR && lesson.instructor_id === req.user.id);

    if ((lesson.course_status === 'draft' || !Boolean(lesson.is_published)) && !isOwnerOrAdmin) {
      throw AppError.forbidden('You do not have permission to access media for this lesson');
    }

    if (!isOwnerOrAdmin && req.user.role === UserRole.STUDENT) {
      const [enrollment] = await executePrepared<RowDataPacket[]>(
        'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
        [req.user.id, lesson.course_id]
      );
      if (enrollment.length === 0) {
        throw AppError.forbidden('You must enroll in this course before accessing lesson media');
      }
    }
  }

  public static async getSubtitles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { lessonId } = req.params;
      if (!lessonId) {
        throw AppError.badRequest('lessonId parameter is required');
      }

      await VideoController.verifyLessonMediaAccess(req, lessonId);
      const tracks = await videoService.getSubtitles(lessonId);

      res.status(200).json({
        success: true,
        data: tracks,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getMarkers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { lessonId } = req.params;
      if (!lessonId) {
        throw AppError.badRequest('lessonId parameter is required');
      }

      await VideoController.verifyLessonMediaAccess(req, lessonId);
      const markers = await videoService.getMarkers(lessonId);

      res.status(200).json({
        success: true,
        data: markers,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async validateVtt(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { vttContent } = req.body;
      if (!vttContent || typeof vttContent !== 'string') {
        throw AppError.badRequest('vttContent string is required');
      }

      const cues = parseAndValidateWebVTT(vttContent);

      res.status(200).json({
        success: true,
        data: {
          valid: true,
          cueCount: cues.length,
          cues,
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

