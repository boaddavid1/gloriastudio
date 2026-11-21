import {
  NotificationDTO,
  NotificationListResponse,
  NotificationFilterParams,
} from '@elearning/shared';
import { apiClient } from './apiClient';

export const notificationClient = {
  async getNotifications(params: NotificationFilterParams = {}): Promise<NotificationListResponse> {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.set('page', String(params.page));
    if (params.limit) searchParams.set('limit', String(params.limit));
    if (params.unreadOnly) searchParams.set('unreadOnly', 'true');
    if (params.category) searchParams.set('category', params.category);

    const query = searchParams.toString();
    const endpoint = `/notifications${query ? `?${query}` : ''}`;
    return apiClient<NotificationListResponse>(endpoint, { method: 'GET' });
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient<{ unreadCount: number }>('/notifications/unread-count', {
      method: 'GET',
    });
    return res.unreadCount;
  },

  async markAsRead(id: number): Promise<NotificationDTO> {
    return apiClient<NotificationDTO>(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  async markAllAsRead(): Promise<{ updatedCount: number }> {
    return apiClient<{ updatedCount: number }>('/notifications/read-all', {
      method: 'PATCH',
    });
  },

  async deleteNotification(id: number): Promise<void> {
    await apiClient(`/notifications/${id}`, {
      method: 'DELETE',
    });
  },
};

