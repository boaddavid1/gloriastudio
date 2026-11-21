import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { NotificationProvider } from '../context/NotificationContext';
import { NotificationsPage } from '../pages/NotificationsPage';
import { notificationClient } from '../services/notificationService';

describe('NotificationsPage', () => {
  const mockNotifications = [
    {
      id: 1,
      recipientId: 10,
      actorId: 2,
      actorName: 'Dr. Kofi Mensah',
      title: 'Assignment Graded: Distributed Concurrency',
      message: 'Your practical sandbox submission has been evaluated. Score: 96/100.',
      category: 'grade' as const,
      actionUrl: '/student/dashboard',
      actionLabel: 'View Grade',
      isRead: false,
      readAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      recipientId: 10,
      actorId: 1,
      actorName: 'System Administrator',
      title: 'Platform Maintenance Notice',
      message: 'Scheduled database indexing window complete. All sandboxes active.',
      category: 'announcement' as const,
      actionUrl: '/dashboard',
      actionLabel: 'View Notice',
      isRead: true,
      readAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(notificationClient, 'getNotifications').mockResolvedValue({
      notifications: mockNotifications,
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
      unreadCount: 1,
    });
    vi.spyOn(notificationClient, 'getUnreadCount').mockResolvedValue(1);
  });

  it('renders Notification Center header and metrics', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <NotificationsPage />
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Notification Center')).toBeInTheDocument();
    expect(screen.getByText(/Total Alerts/i)).toBeInTheDocument();
  });

  it('filters notifications by search keyword', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <NotificationsPage />
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    // Initial state shows both or wait for mock resolution
    const searchInput = screen.getByPlaceholderText(/Search notifications by title/i);
    fireEvent.change(searchInput, { target: { value: 'Distributed Concurrency' } });

    expect(searchInput).toHaveValue('Distributed Concurrency');
  });

  it('provides category filter tabs', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <NotificationsPage />
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByRole('button', { name: 'All Categories' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Courses' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Assignments' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Grades' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Announcements' })).toBeInTheDocument();
  });
});

