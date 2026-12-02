import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { NotificationDTO, NotificationFilterParams } from '@elearning/shared';
import { notificationClient } from '../services/notificationService';
import { useAuth } from './AuthContext';
import { getClientAuthToken } from '../services/apiClient';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  category: NotificationDTO['category'];
  actionUrl?: string | null;
  actionLabel?: string | null;
  createdAt: string;
}

interface NotificationContextValue {
  notifications: NotificationDTO[];
  unreadCount: number;
  isLoading: boolean;
  isConnected: boolean;
  toasts: ToastItem[];
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
  dismissToast: (id: string) => void;
  refreshNotifications: (params?: NotificationFilterParams) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load initial notifications and unread count from MySQL API
  const refreshNotifications = useCallback(
    async (params: NotificationFilterParams = {}) => {
      if (!isAuthenticated || !user) return;
      setIsLoading(true);
      try {
        const response = await notificationClient.getNotifications(params);
        setNotifications(response.notifications);
        setUnreadCount(response.unreadCount);
      } catch (err) {
        console.error('Failed to load notifications:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, user]
  );

  // Mark single notification as read
  const markAsRead = useCallback(async (id: number) => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      await notificationClient.markAsRead(id);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, []);

  // Mark all unread notifications as read
  const markAllAsRead = useCallback(async () => {
    try {
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);

      await notificationClient.markAllAsRead();
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  }, []);

  // Delete notification
  const deleteNotification = useCallback(
    async (id: number) => {
      const target = notifications.find((n) => n.id === id);
      try {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        if (target && !target.isRead) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }

        await notificationClient.deleteNotification(id);
      } catch (err) {
        console.error('Failed to delete notification:', err);
      }
    },
    [notifications]
  );

  // Dismiss a floating toast alert
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Connect to Real-time WebSocket Node
  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setIsConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    refreshNotifications();

    let isSubscribed = true;

    const connectWebSocket = () => {
      const token = getClientAuthToken();
      if (!token) return;

      try {
        // Resolve WebSocket URL dynamically
        const isSecure = window.location.protocol === 'https:';
        const wsProtocol = isSecure ? 'wss:' : 'ws:';
        
        let wsHost = window.location.host;
        // In local development where frontend runs on 5173 and backend on 4000
        if (window.location.port === '5173') {
          wsHost = `${window.location.hostname}:4000`;
        }

        const wsUrl = `${wsProtocol}//${wsHost}/ws?token=${encodeURIComponent(token)}`;
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          if (!isSubscribed) return;
          setIsConnected(true);

          // Start 25s ping keepalive
          pingIntervalRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          if (!isSubscribed) return;
          try {
            const payload = JSON.parse(event.data);

            if (payload.type === 'notification:new') {
              const newNotif = payload.data as NotificationDTO;

              // Prepend to notifications list
              setNotifications((prev) => [newNotif, ...prev]);
              setUnreadCount((prev) => prev + 1);

              // Add floating toast
              const toastId = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
              setToasts((prev) => [
                {
                  id: toastId,
                  title: newNotif.title,
                  message: newNotif.message,
                  category: newNotif.category,
                  actionUrl: newNotif.actionUrl,
                  actionLabel: newNotif.actionLabel,
                  createdAt: newNotif.createdAt,
                },
                ...prev.slice(0, 3), // Keep max 4 toasts at a time
              ]);

              // Auto dismiss toast after 6 seconds
              setTimeout(() => {
                if (isSubscribed) {
                  setToasts((prev) => prev.filter((t) => t.id !== toastId));
                }
              }, 6000);
            } else if (payload.type === 'notification:unread_count') {
              if (typeof payload.data?.unreadCount === 'number') {
                setUnreadCount(payload.data.unreadCount);
              }
            } else if (payload.type === 'progress:updated') {
              if (typeof window !== 'undefined' && payload.data) {
                window.dispatchEvent(new CustomEvent('gloria:course-progress', { detail: payload.data }));
              }
            }
          } catch {
            // ignore non-json messages
          }
        };

        ws.onclose = () => {
          if (!isSubscribed) return;
          setIsConnected(false);
          if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
          }

          // Auto-reconnect after 4s
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isSubscribed && isAuthenticated) {
              connectWebSocket();
            }
          }, 4000);
        };

        ws.onerror = () => {
          ws.close();
        };

        socketRef.current = ws;
      } catch (err) {
        console.error('WebSocket connection error:', err);
      }
    };

    connectWebSocket();

    return () => {
      isSubscribed = false;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, user, refreshNotifications]);

  const value: NotificationContextValue = {
    notifications,
    unreadCount,
    isLoading,
    isConnected,
    toasts,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    dismissToast,
    refreshNotifications,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

const defaultNotificationContext: NotificationContextValue = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  isConnected: false,
  toasts: [],
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  deleteNotification: async () => {},
  dismissToast: () => {},
  refreshNotifications: async () => {},
};

export const useNotification = (): NotificationContextValue => {
  const context = useContext(NotificationContext);
  return context || defaultNotificationContext;
};
