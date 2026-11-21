import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { executePrepared } from '../db/pool';
import {
  NotificationDTO,
  CreateNotificationPayload,
  NotificationListResponse,
  NotificationFilterParams,
  NotificationCategory,
} from '@elearning/shared';
import { realtimeServer } from '../realtime/socket.server';
import { AppError } from '../errors/app-error';

interface NotificationDbRow extends RowDataPacket {
  id: number;
  recipient_id: number;
  actor_id: number | null;
  actor_name: string | null;
  title: string;
  message: string;
  category: NotificationCategory;
  action_url: string | null;
  action_label: string | null;
  is_read: number; // MySQL TINYINT(1)
  read_at: Date | null;
  created_at: Date;
  updated_at: Date | null;
}

export class NotificationService {
  private static instance: NotificationService | null = null;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  private mapRowToDto(row: NotificationDbRow): NotificationDTO {
    return {
      id: row.id,
      recipientId: row.recipient_id,
      actorId: row.actor_id,
      actorName: row.actor_name,
      title: row.title,
      message: row.message,
      category: row.category,
      actionUrl: row.action_url,
      actionLabel: row.action_label,
      isRead: Boolean(row.is_read),
      readAt: row.read_at ? row.read_at.toISOString() : null,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
    };
  }

  /**
   * Retrieves paginated notifications for a specific user with optional filtering.
   */
  public async getUserNotifications(
    userId: number,
    params: NotificationFilterParams = {}
  ): Promise<NotificationListResponse> {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 20));
    const offset = (page - 1) * limit;

    const whereClauses: string[] = ['n.recipient_id = ?'];
    const queryParams: any[] = [userId];

    if (params.unreadOnly) {
      whereClauses.push('n.is_read = FALSE');
    }

    if (params.category) {
      whereClauses.push('n.category = ?');
      queryParams.push(params.category);
    }

    const whereSql = whereClauses.join(' AND ');

    // Query 1: Total matching count
    const [countRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM notifications n WHERE ${whereSql}`,
      queryParams
    );
    const total = Number(countRows[0]?.total || 0);

    // Query 2: Current unread count for user badge
    const [unreadRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(*) as unread FROM notifications WHERE recipient_id = ? AND is_read = FALSE`,
      [userId]
    );
    const unreadCount = Number(unreadRows[0]?.unread || 0);

    // Query 3: Paginated items with actor full name
    const [rows] = await executePrepared<NotificationDbRow[]>(
      `SELECT 
        n.id,
        n.recipient_id,
        n.actor_id,
        u.full_name as actor_name,
        n.title,
        n.message,
        n.category,
        n.action_url,
        n.action_label,
        n.is_read,
        n.read_at,
        n.created_at,
        n.updated_at
      FROM notifications n
      LEFT JOIN users u ON n.actor_id = u.id
      WHERE ${whereSql}
      ORDER BY n.created_at DESC
      LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    const notifications = rows.map((r) => this.mapRowToDto(r));

    return {
      notifications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      unreadCount,
    };
  }

  /**
   * Returns the count of unread notifications for a user.
   */
  public async getUnreadCount(userId: number): Promise<number> {
    const [rows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(*) as unread FROM notifications WHERE recipient_id = ? AND is_read = FALSE`,
      [userId]
    );
    return Number(rows[0]?.unread || 0);
  }

  /**
   * Persists a notification to MySQL and immediately pushes real-time WebSocket events.
   */
  public async createNotification(payload: CreateNotificationPayload): Promise<NotificationDTO> {
    const [result] = await executePrepared<ResultSetHeader>(
      `INSERT INTO notifications (
        recipient_id,
        actor_id,
        title,
        message,
        category,
        action_url,
        action_label,
        is_read
      ) VALUES (?, ?, ?, ?, ?, ?, ?, FALSE)`,
      [
        payload.recipientId,
        payload.actorId || null,
        payload.title,
        payload.message,
        payload.category || 'system',
        payload.actionUrl || null,
        payload.actionLabel || null,
      ]
    );

    const newId = result.insertId;

    // Fetch the newly created record with actor name
    const [rows] = await executePrepared<NotificationDbRow[]>(
      `SELECT 
        n.id,
        n.recipient_id,
        n.actor_id,
        u.full_name as actor_name,
        n.title,
        n.message,
        n.category,
        n.action_url,
        n.action_label,
        n.is_read,
        n.read_at,
        n.created_at,
        n.updated_at
      FROM notifications n
      LEFT JOIN users u ON n.actor_id = u.id
      WHERE n.id = ?`,
      [newId]
    );

    const notification = this.mapRowToDto(rows[0]);

    // Push real-time event to recipient's active socket connections
    realtimeServer.sendToUser(payload.recipientId, 'notification:new', notification);

    // Also push updated unread count
    const unreadCount = await this.getUnreadCount(payload.recipientId);
    realtimeServer.sendToUser(payload.recipientId, 'notification:unread_count', { unreadCount });

    return notification;
  }

  /**
   * Creates notifications for multiple recipients (e.g. course announcements or platform alerts).
   */
  public async createBulkNotifications(
    recipientIds: number[],
    payload: Omit<CreateNotificationPayload, 'recipientId'>
  ): Promise<void> {
    if (!recipientIds.length) return;

    for (const recipientId of recipientIds) {
      await this.createNotification({
        ...payload,
        recipientId,
      });
    }
  }

  /**
   * Marks a specific notification as read.
   */
  public async markAsRead(userId: number, notificationId: number): Promise<NotificationDTO> {
    const [updateResult] = await executePrepared<ResultSetHeader>(
      `UPDATE notifications 
       SET is_read = TRUE, read_at = NOW() 
       WHERE id = ? AND recipient_id = ?`,
      [notificationId, userId]
    );

    if (updateResult.affectedRows === 0) {
      throw AppError.notFound(`Notification not found or access denied`);
    }

    const [rows] = await executePrepared<NotificationDbRow[]>(
      `SELECT 
        n.id,
        n.recipient_id,
        n.actor_id,
        u.full_name as actor_name,
        n.title,
        n.message,
        n.category,
        n.action_url,
        n.action_label,
        n.is_read,
        n.read_at,
        n.created_at,
        n.updated_at
      FROM notifications n
      LEFT JOIN users u ON n.actor_id = u.id
      WHERE n.id = ?`,
      [notificationId]
    );

    const updated = this.mapRowToDto(rows[0]);

    // Update unread count for user in real-time
    const unreadCount = await this.getUnreadCount(userId);
    realtimeServer.sendToUser(userId, 'notification:unread_count', { unreadCount });

    return updated;
  }

  /**
   * Marks all unread notifications for a user as read.
   */
  public async markAllAsRead(userId: number): Promise<{ updatedCount: number }> {
    const [result] = await executePrepared<ResultSetHeader>(
      `UPDATE notifications 
       SET is_read = TRUE, read_at = NOW() 
       WHERE recipient_id = ? AND is_read = FALSE`,
      [userId]
    );

    // Push updated unread count (0)
    realtimeServer.sendToUser(userId, 'notification:unread_count', { unreadCount: 0 });

    return { updatedCount: result.affectedRows };
  }

  /**
   * Deletes a notification belonging to a user.
   */
  public async deleteNotification(userId: number, notificationId: number): Promise<void> {
    const [result] = await executePrepared<ResultSetHeader>(
      `DELETE FROM notifications WHERE id = ? AND recipient_id = ?`,
      [notificationId, userId]
    );

    if (result.affectedRows === 0) {
      throw AppError.notFound(`Notification not found or access denied`);
    }

    const unreadCount = await this.getUnreadCount(userId);
    realtimeServer.sendToUser(userId, 'notification:unread_count', { unreadCount });
  }
}

export const notificationService = NotificationService.getInstance();

