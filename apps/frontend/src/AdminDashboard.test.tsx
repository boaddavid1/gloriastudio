// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
expect.extend(matchers);
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { UserRole, UserProfile } from '@elearning/shared';
import { AuthContext } from './context/AuthContext';
import { AdminApiService } from './services/adminService';
import { analyticsService } from './services/analyticsService';

// Mock AuthContext user
const mockSuperAdminUser: UserProfile = {
  id: 1,
  email: 'superadmin@gloriastudio.test',
  fullName: 'Super Administrator',
  role: UserRole.SUPER_ADMIN,
  accountStatus: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const mockAuthValue = {
  user: mockSuperAdminUser,
  role: UserRole.SUPER_ADMIN,
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshSession: vi.fn(),
};

const renderAdminDashboard = (auth = mockAuthValue) => {
  return render(
    <BrowserRouter>
      <AuthContext.Provider value={auth}>
        <AdminDashboardPage />
      </AuthContext.Provider>
    </BrowserRouter>
  );
};

const mockStats = {
  metrics: {
    totalStudents: 1240,
    totalInstructors: 42,
    totalAdmins: 5,
    totalSuperAdmins: 2,
    publishedCourses: 18,
    draftCourses: 6,
    archivedCourses: 2,
    totalEnrollments: 3450,
    activeLearners: 890,
    completionRate: 74.2,
    pendingSubmissions: 14,
  },
  trends: {
    enrollmentsByMonth: [
      { label: 'Jun', count: 120 },
      { label: 'Jul', count: 180 },
      { label: 'Aug', count: 240 },
      { label: 'Sep', count: 310 },
    ],
    completionRatesByCategory: [
      { category: 'Computing', rate: 81.8 },
    ],
  },
  recentRegistrations: [
    {
      id: 1,
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      role: UserRole.STUDENT,
      accountStatus: 'active' as const,
      createdAt: '2026-11-01T10:00:00.000Z',
    },
  ],
  recentlyUpdatedCourses: [
    {
      id: 'course-swe-101',
      code: 'SWE 101',
      title: 'Full-Stack Software Engineering 101',
      category: 'Software Engineering',
      status: 'published',
      enrolledCount: 420,
      rating: 4.8,
      updatedAt: '2026-11-05T12:00:00.000Z',
    },
  ],
  recentAuditLogs: [
    {
      id: 1,
      action: 'USER_ROLE_UPDATED',
      user_email: 'superadmin@gloriastudio.test',
      user_role: 'super_admin',
      resource_type: 'USER',
      resource_id: 'usr-test-2',
      details: {},
      ip_address: '127.0.0.1',
      created_at: '2026-11-09T08:00:00.000Z',
    },
  ],
  systemAlerts: [
    {
      id: 'alert-1',
      type: 'warning' as const,
      title: 'Pending Manual Review',
      message: 'Pending manual evaluation: 14 student submissions awaiting grading',
      timestamp: '2026-11-09T10:00:00.000Z',
    },
  ],
};

const mockUsersList = {
  users: [
    {
      id: 1,
      email: 'student@example.com',
      fullName: 'Student One',
      role: UserRole.STUDENT,
      accountStatus: 'active' as const,
      createdAt: '2026-10-01T00:00:00.000Z',
      lastLoginAt: '2026-11-08T00:00:00.000Z',
      enrollmentCount: 3,
      completedCoursesCount: 1,
    },
    {
      id: 2,
      email: 'instructor@example.com',
      fullName: 'Lead Instructor',
      role: UserRole.INSTRUCTOR,
      accountStatus: 'active' as const,
      createdAt: '2026-09-01T00:00:00.000Z',
      lastLoginAt: '2026-11-09T00:00:00.000Z',
      enrollmentCount: 0,
      completedCoursesCount: 0,
    },
  ],
  pagination: { total: 2, page: 1, limit: 20, totalPages: 1 },
};

const mockCoursesList = {
  courses: [
    {
      id: 'course-swe-101',
      code: 'SWE 101',
      title: 'Full-Stack Software Engineering 101',
      description: 'Comprehensive curriculum covering modern architecture.',
      status: 'published' as const,
      level: 'intermediate',
      instructorId: 1,
      instructorName: 'Sarah Connor',
      category: 'Software Engineering',
      thumbnailUrl: '',
      modulesCount: 6,
      lessonsCount: 32,
      enrolledCount: 340,
      completionRate: 78.5,
      createdAt: '2026-08-01T00:00:00.000Z',
      updatedAt: '2026-11-02T00:00:00.000Z',
    },
  ],
  pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
};

describe('Super Admin Dashboard Integration', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    vi.spyOn(AdminApiService, 'getDashboardStats').mockResolvedValue(mockStats as any);
    vi.spyOn(AdminApiService, 'getUsers').mockResolvedValue(mockUsersList as any);
    vi.spyOn(AdminApiService, 'getCourses').mockResolvedValue(mockCoursesList as any);
    vi.spyOn(AdminApiService, 'getEnrollments').mockResolvedValue([] as any);
    vi.spyOn(AdminApiService, 'getAnnouncements').mockResolvedValue([] as any);
    vi.spyOn(AdminApiService, 'getCertificates').mockResolvedValue([] as any);
    vi.spyOn(AdminApiService, 'getAuditLogs').mockResolvedValue([] as any);
    vi.spyOn(AdminApiService, 'getSettings').mockResolvedValue({
      platformName: 'Vanguard Studio',
      registrationOpen: true,
      requireEmailVerification: true,
      defaultStudentRole: 'student',
      maxUploadSizeBytes: 104857600,
      allowPublicEnrollment: true,
      maintenanceMode: false,
      supportEmail: 'support@gloriastudio.test',
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Super Admin Dashboard overview and critical platform metrics', async () => {
    renderAdminDashboard();

    // Verify brand and header landmarks
    expect(screen.getByText('VANGUARD STUDIO')).toBeInTheDocument();
    expect(screen.getByText('Super Admin Portal')).toBeInTheDocument();

    // Verify overview statistics
    await waitFor(() => {
      expect(screen.getByText('1,240')).toBeInTheDocument(); // Total Students
      expect(screen.getByText('18')).toBeInTheDocument(); // Published courses
      expect(screen.getAllByText('74.2%')[0]).toBeInTheDocument(); // Completion rate
    });

    // Verify presence of quick action button
    expect(screen.getByRole('button', { name: /Quick Action/i })).toBeInTheDocument();
  });

  it('switches between navigation tabs and shows corresponding modules', async () => {
    renderAdminDashboard();

    await waitFor(() => {
      expect(screen.getByText('1,240')).toBeInTheDocument();
    });

    // Click "User Governance" tab
    const userTabBtn = screen.getAllByRole('button', { name: /User Governance/i })[0];
    fireEvent.click(userTabBtn);

    // Verify User Management view elements appear
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search users by name, email, or ID/i)).toBeInTheDocument();
      expect(screen.getAllByText('Export CSV')[0]).toBeInTheDocument();
      expect(screen.getAllByText('student@example.com')[0]).toBeInTheDocument();
    });

    // Click "Course Catalog" tab
    const courseTabBtn = screen.getAllByRole('button', { name: /Course Catalog/i })[0];
    fireEvent.click(courseTabBtn);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search courses by code, title, tutor/i)).toBeInTheDocument();
      expect(screen.getAllByText('Full-Stack Software Engineering 101')[0]).toBeInTheDocument();
    });
  });

  it('allows filtering by date range on the dashboard overview', async () => {
    const getStatsSpy = vi.spyOn(AdminApiService, 'getDashboardStats').mockResolvedValue(mockStats as any);

    renderAdminDashboard();

    await waitFor(() => {
      expect(screen.getByText('1,240')).toBeInTheDocument();
    });

    const dateSelect = screen.getAllByLabelText('Filter overview by date range')[0];
    fireEvent.change(dateSelect, { target: { value: '7d' } });

    await waitFor(() => {
      expect(getStatsSpy).toHaveBeenCalledWith('7d');
    });
  });

  it('opens and closes the Quick Actions modal', async () => {
    renderAdminDashboard();

    const quickActionBtn = screen.getAllByRole('button', { name: /Quick Action/i })[0];
    fireEvent.click(quickActionBtn);

    // Modal title should appear
    expect(screen.getByText('Administrative Quick Actions')).toBeInTheDocument();
    expect(screen.getAllByText('New Course')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Add User')[0]).toBeInTheDocument();

    // Close modal
    const closeBtn = screen.getByRole('button', { name: /Close dialog/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByText('Administrative Quick Actions')).not.toBeInTheDocument();
    });
  });

  it('renders Super Admin restricted audit logs tab with access confirmation', async () => {
    renderAdminDashboard();

    const auditTabBtn = screen.getAllByRole('button', { name: /Security Audit Logs/i })[0];
    fireEvent.click(auditTabBtn);

    await waitFor(() => {
      expect(screen.getByText(/Administrative Security & Audit Trail/i)).toBeInTheDocument();
    });
  });

  it('renders analytics tab using backend AdminAnalytics response shape without crashing', async () => {
    vi.spyOn(analyticsService, 'getAdminAnalytics').mockResolvedValue({
      usersByRole: {
        student: 24,
        instructor: 4,
        admin: 2,
        super_admin: 1,
      },
      totalCourses: 9,
      publishedCoursesCount: 7,
      draftCoursesCount: 2,
      totalEnrollments: 68,
      totalCertificatesIssued: 19,
      recentActivity: [],
      operationalHealth: {
        status: 'healthy',
        databaseUptimeSeconds: 7380,
        activeConnections: 6,
        errorCountLast24h: 0,
        recentErrors: [],
      },
    });

    window.history.pushState({}, '', '/admin/dashboard?tab=analytics');
    renderAdminDashboard();

    await waitFor(() => {
      expect(screen.getByText(/Institutional Learning Analytics & Platform Health/i)).toBeInTheDocument();
      expect(screen.getByText('31')).toBeInTheDocument(); // 24 + 4 + 2 + 1
      expect(screen.getByText('7 Published')).toBeInTheDocument();
      expect(screen.getByText('68')).toBeInTheDocument();
      expect(screen.getByText('19')).toBeInTheDocument();
      expect(screen.getByText('HEALTHY')).toBeInTheDocument();
      expect(screen.getByText('2h 3m')).toBeInTheDocument();
    });
  });
});
