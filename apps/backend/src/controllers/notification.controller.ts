import { Request, Response, NextFunction } from 'express';
import { notificationService } from '../services/notification.service';
import { NotificationCategory } from '@elearning/shared';
import { AppError } from '../errors/app-error';

export class NotificationController {
  public async getNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const { page, limit, unreadOnly, category } = req.query;

      const result = await notificationService.getUserNotifications(userId, {
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
        unreadOnly: unreadOnly === 'true' || unreadOnly === '1',
        category: category as NotificationCategory,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  public async getUnreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const unreadCount = await notificationService.getUnreadCount(userId);

      res.status(200).json({
        success: true,
        data: { unreadCount },
      });
    } catch (err) {
      next(err);
    }
  }

  public async markAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const notificationId = parseInt(req.params.id, 10);
      if (isNaN(notificationId)) {
        throw AppError.badRequest('Invalid notification ID');
      }

      const updated = await notificationService.markAsRead(userId, notificationId);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  public async markAllAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const result = await notificationService.markAllAsRead(userId);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  public async deleteNotification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const notificationId = parseInt(req.params.id, 10);
      if (isNaN(notificationId)) {
        throw AppError.badRequest('Invalid notification ID');
      }

      await notificationService.deleteNotification(userId, notificationId);

      res.status(200).json({
        success: true,
        message: 'Notification deleted successfully',
      });
    } catch (err) {
      next(err);
    }
  }
}

export const notificationController = new NotificationController();

