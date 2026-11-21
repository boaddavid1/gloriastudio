export type NotificationCategory =
  | 'course'
  | 'assignment'
  | 'grade'
  | 'announcement'
  | 'system'
  | 'quiz';

export interface NotificationDTO {
  id: number;
  recipientId: number;
  actorId?: number | null;
  actorName?: string | null;
  title: string;
  message: string;
  category: NotificationCategory;
  actionUrl?: string | null;
  actionLabel?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface CreateNotificationPayload {
  recipientId: number;
  actorId?: number | null;
  title: string;
  message: string;
  category: NotificationCategory;
  actionUrl?: string | null;
  actionLabel?: string | null;
}

export interface NotificationListResponse {
  notifications: NotificationDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount: number;
}

export interface NotificationUnreadCountResponse {
  unreadCount: number;
}

export interface NotificationFilterParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  category?: NotificationCategory;
}

