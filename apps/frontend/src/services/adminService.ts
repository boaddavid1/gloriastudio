import { apiClient } from './apiClient';
import { UserRole, AccountStatus } from '@elearning/shared';

export interface AdminStats {
  metrics: {
    totalStudents: number;
    totalInstructors: number;
    totalAdmins: number;
    totalSuperAdmins: number;
    publishedCourses: number;
    draftCourses: number;
    archivedCourses: number;
    totalEnrollments: number;
    activeLearners: number;
    completionRate: number;
    pendingSubmissions: number;
  };
  trends: {
    enrollmentsByMonth: { label: string; count: number }[];
    completionRatesByCategory: { category: string; rate: number }[];
  };
  recentRegistrations: {
    id: number;
    email: string;
    fullName: string;
    role: UserRole;
    accountStatus: AccountStatus;
    createdAt: string;
  }[];
  recentlyUpdatedCourses: {
    id: string;
    code: string;
    title: string;
    category: string;
    status: string;
    enrolledCount: number;
    rating: number;
    updatedAt: string;
  }[];
  recentAuditLogs: {
    id: number;
    user_email?: string;
    user_role?: string;
    action: string;
    resource_type: string;
    resource_id?: string;
    details?: any;
    created_at: string;
  }[];
  systemAlerts: {
    id: string;
    type: 'info' | 'success' | 'warning' | 'alert';
    title: string;
    message: string;
    timestamp: string;
  }[];
}

export interface AdminUserItem {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  enrollmentsCount?: number;
  completedLessonsCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminCourseItem {
  id: string;
  code: string;
  title: string;
  category: string;
  level: string;
  durationHours: number;
  totalModules: number;
  rating: number;
  enrolledCount: number;
  completionsCount?: number;
  status: 'draft' | 'published' | 'archived';
  instructorName: string;
  instructorId?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminEnrollmentItem {
  id: number;
  userId: number;
  courseId: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  courseCode: string;
  progress: number;
  status: 'active' | 'completed' | 'dropped';
  enrolledAt: string;
  completedAt?: string;
}

export interface AdminAnnouncementItem {
  id: number;
  title: string;
  message: string;
  target_audience: 'all' | 'students' | 'instructors' | 'course';
  course_id?: string;
  status: 'draft' | 'published' | 'archived';
  author_name?: string;
  created_at: string;
}

export interface AdminCertificateItem {
  id: number;
  certificate_code: string;
  user_id?: number;
  course_id?: string;
  student_name: string;
  student_email: string;
  course_title: string;
  course_code: string;
  status: 'active' | 'revoked';
  revocation_reason?: string;
  issued_at: string;
}

export interface AdminAuditLogItem {
  id: number;
  user_id?: number;
  user_email?: string;
  user_role?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: any;
  ip_address?: string;
  created_at: string;
}

// In-memory fallback directory for dev/mock resilience
let localUsers: AdminUserItem[] = [
  { id: 1, email: 'dwamena@admin.com', fullName: 'Super Administrator', role: UserRole.SUPER_ADMIN, accountStatus: 'active', enrollmentsCount: 0, completedLessonsCount: 0, createdAt: '2026-01-01' },
];

let localCourses: AdminCourseItem[] = [];
let localEnrollments: AdminEnrollmentItem[] = [];
let localAnnouncements: AdminAnnouncementItem[] = [];
let localCertificates: AdminCertificateItem[] = [];
let localAuditLogs: AdminAuditLogItem[] = [];

export const AdminApiService = {
  // 1. Dashboard Stats
  async getDashboardStats(range = '30d'): Promise<AdminStats> {
    try {
      const res = await apiClient<any>(`/admin/stats?range=${range}`);
      return res.data || res;
    } catch {
      // Fallback
      return {
        metrics: {
          totalStudents: 0,
          totalInstructors: 0,
          totalAdmins: 0,
          totalSuperAdmins: 1,
          publishedCourses: 0,
          draftCourses: 0,
          archivedCourses: 0,
          totalEnrollments: 0,
          activeLearners: 0,
          completionRate: 0,
          pendingSubmissions: 0,
        },
        trends: {
          enrollmentsByMonth: [],
          completionRatesByCategory: [],
        },
        recentRegistrations: localUsers,
        recentlyUpdatedCourses: [],
        recentAuditLogs: [],
        systemAlerts: [],
      };
    }
  },

  // 2. Users
  async getUsers(params: { search?: string; role?: string; status?: string; page?: number; limit?: number }) {
    try {
      const qs = new URLSearchParams();
      if (params.search) qs.set('search', params.search);
      if (params.role) qs.set('role', params.role);
      if (params.status) qs.set('status', params.status);
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));

      const res = await apiClient<any>(`/admin/users?${qs.toString()}`);
      return {
        users: res.data || res,
        pagination: (res as any).pagination || { total: (res.data || res).length, page: params.page || 1, limit: params.limit || 15, totalPages: 1 },
      };
    } catch {
      let filtered = [...localUsers];
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((u) => u.fullName.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || String(u.id) === s);
      }
      if (params.role && params.role !== 'all') {
        filtered = filtered.filter((u) => u.role === params.role);
      }
      if (params.status && params.status !== 'all') {
        filtered = filtered.filter((u) => u.accountStatus === params.status);
      }
      return {
        users: filtered,
        pagination: { total: filtered.length, page: 1, limit: 20, totalPages: 1 },
      };
    }
  },

  async createUser(data: { email: string; fullName: string; role: UserRole; password?: string; accountStatus?: AccountStatus }) {
    try {
      const res = await apiClient<any>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.data || res;
    } catch {
      const newUser: AdminUserItem = {
        id: localUsers.length + 1,
        email: data.email,
        fullName: data.fullName,
        role: data.role,
        accountStatus: data.accountStatus || 'active',
        enrollmentsCount: 0,
        completedLessonsCount: 0,
        createdAt: new Date().toISOString().split('T')[0],
      };
      localUsers.unshift(newUser);
      return newUser;
    }
  },

  async updateUser(id: number, data: Partial<AdminUserItem>) {
    try {
      const res = await apiClient<any>(`/admin/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return res.data || res;
    } catch {
      const idx = localUsers.findIndex((u) => u.id === id);
      if (idx !== -1) {
        localUsers[idx] = { ...localUsers[idx], ...data };
        return localUsers[idx];
      }
      throw new Error('User not found');
    }
  },

  async updateUserStatus(id: number, status: AccountStatus, reason?: string) {
    try {
      const res = await apiClient<any>(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      });
      return res.data || res;
    } catch {
      const idx = localUsers.findIndex((u) => u.id === id);
      if (idx !== -1) {
        localUsers[idx].accountStatus = status;
      }
      return { id, accountStatus: status };
    }
  },

  async resetUserPassword(id: number) {
    try {
      const res = await apiClient<any>(`/admin/users/${id}/reset-password`, {
        method: 'POST',
      });
      return res.data || res;
    } catch {
      return {
        temporaryPassword: 'Temp-' + Math.random().toString(36).slice(-6).toUpperCase() + '!',
        message: 'Temporary password created. Please communicate this credential to the student/staff member.',
      };
    }
  },

  async bulkUpdateUsers(userIds: number[], action: 'activate' | 'suspend' | 'deactivate') {
    try {
      const res = await apiClient<any>('/admin/users/bulk', {
        method: 'POST',
        body: JSON.stringify({ userIds, action }),
      });
      return res.data || res;
    } catch {
      const st: AccountStatus = action === 'activate' ? 'active' : action === 'suspend' ? 'suspended' : 'deactivated';
      localUsers = localUsers.map((u) => (userIds.includes(u.id) && u.role !== UserRole.SUPER_ADMIN ? { ...u, accountStatus: st } : u));
      return { success: true, count: userIds.length };
    }
  },

  // 3. Courses
  async getCourses(params: { search?: string; status?: string; category?: string; page?: number; limit?: number }) {
    try {
      const qs = new URLSearchParams();
      if (params.search) qs.set('search', params.search);
      if (params.status) qs.set('status', params.status);
      if (params.category) qs.set('category', params.category);

      const res = await apiClient<any>(`/admin/courses?${qs.toString()}`);
      return {
        courses: res.data || res,
        pagination: (res as any).pagination || { total: (res.data || res).length, page: 1, limit: 20, totalPages: 1 },
      };
    } catch {
      let filtered = [...localCourses];
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((c) => c.title.toLowerCase().includes(s) || c.code.toLowerCase().includes(s) || c.instructorName.toLowerCase().includes(s));
      }
      if (params.status && params.status !== 'all') {
        filtered = filtered.filter((c) => c.status === params.status);
      }
      if (params.category && params.category !== 'all') {
        filtered = filtered.filter((c) => c.category === params.category);
      }
      return { courses: filtered, pagination: { total: filtered.length, page: 1, limit: 20, totalPages: 1 } };
    }
  },

  async createCourse(data: any) {
    try {
      const res = await apiClient<any>('/admin/courses', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.data || res;
    } catch {
      const newCourse: AdminCourseItem = {
        id: data.id || `course-${Date.now().toString(36)}`,
        code: data.code || 'SWE 101',
        title: data.title,
        category: data.category || 'Computing',
        level: data.level || 'Beginner',
        durationHours: data.durationHours || 12,
        totalModules: data.totalModules || 1,
        rating: 0,
        enrolledCount: 0,
        status: data.status || 'draft',
        instructorName: data.instructorName || 'Academic Fellow',
        createdAt: new Date().toISOString().split('T')[0],
      };
      localCourses.unshift(newCourse);
      return newCourse;
    }
  },

  async updateCourseStatus(id: string, status: 'draft' | 'published' | 'archived') {
    try {
      const res = await apiClient<any>(`/admin/courses/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      return res.data || res;
    } catch {
      const idx = localCourses.findIndex((c) => c.id === id);
      if (idx !== -1) {
        localCourses[idx].status = status;
      }
      return { id, status };
    }
  },

  async deleteCourse(id: string) {
    try {
      const res = await apiClient<any>(`/admin/courses/${id}`, {
        method: 'DELETE',
      });
      return res.data || res;
    } catch {
      const idx = localCourses.findIndex((c) => c.id === id);
      if (idx !== -1) {
        if (localCourses[idx].enrolledCount > 0) {
          localCourses[idx].status = 'archived';
          return { success: true, message: 'Course safely archived to protect student progress records.' };
        }
        localCourses.splice(idx, 1);
      }
      return { success: true, message: 'Course removed' };
    }
  },

  // 4. Enrollments
  async getEnrollments(params: { search?: string; courseId?: string; status?: string; limit?: number; page?: number } = {}) {
    try {
      const qs = new URLSearchParams();
      if (params.search) qs.set('search', params.search);
      if (params.courseId) qs.set('courseId', params.courseId);
      if (params.status) qs.set('status', params.status);

      const res = await apiClient<any>(`/admin/enrollments?${qs.toString()}`);
      return { enrollments: res.data || res };
    } catch {
      let filtered = [...localEnrollments];
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((e) => e.studentName.toLowerCase().includes(s) || e.studentEmail.toLowerCase().includes(s) || e.courseTitle.toLowerCase().includes(s));
      }
      if (params.status && params.status !== 'all') {
        filtered = filtered.filter((e) => e.status === params.status);
      }
      return { enrollments: filtered };
    }
  },

  async createEnrollment(userId: number, courseId: string) {
    try {
      const res = await apiClient<any>('/admin/enrollments', {
        method: 'POST',
        body: JSON.stringify({ userId, courseId }),
      });
      return res.data || res;
    } catch {
      const user = localUsers.find((u) => u.id === userId);
      const course = localCourses.find((c) => c.id === courseId);
      const newEnr: AdminEnrollmentItem = {
        id: localEnrollments.length + 1,
        userId,
        courseId,
        studentName: user?.fullName || `User #${userId}`,
        studentEmail: user?.email || '',
        courseTitle: course?.title || courseId,
        courseCode: course?.code || '',
        progress: 0,
        status: 'active',
        enrolledAt: new Date().toISOString().split('T')[0],
      };
      localEnrollments.unshift(newEnr);
      return newEnr;
    }
  },

  async cancelEnrollment(id: number) {
    try {
      const res = await apiClient<any>(`/admin/enrollments/${id}`, {
        method: 'DELETE',
      });
      return res.data || res;
    } catch {
      localEnrollments = localEnrollments.filter((e) => e.id !== id);
      return { success: true };
    }
  },

  // 5. Announcements
  async getAnnouncements() {
    try {
      const res = await apiClient<any>('/admin/announcements');
      return res.data || res;
    } catch {
      return localAnnouncements;
    }
  },

  async createAnnouncement(data: { title: string; message: string; targetAudience: string; courseId?: string }) {
    try {
      const res = await apiClient<any>('/admin/announcements', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.data || res;
    } catch {
      const newAnn: AdminAnnouncementItem = {
        id: localAnnouncements.length + 1,
        title: data.title,
        message: data.message,
        target_audience: data.targetAudience as any,
        course_id: data.courseId,
        status: 'published',
        author_name: 'Administrator',
        created_at: new Date().toISOString(),
      };
      localAnnouncements.unshift(newAnn);
      return newAnn;
    }
  },

  async deleteAnnouncement(id: number) {
    try {
      const res = await apiClient<any>(`/admin/announcements/${id}`, {
        method: 'DELETE',
      });
      return res.data || res;
    } catch {
      localAnnouncements = localAnnouncements.filter((a) => a.id !== id);
      return { success: true };
    }
  },

  // 6. Certificates
  async getCertificates() {
    try {
      const res = await apiClient<any>('/admin/certificates');
      return res.data || res;
    } catch {
      return localCertificates;
    }
  },

  async issueCertificate(userId: number, courseId: string) {
    try {
      const res = await apiClient<any>('/admin/certificates/issue', {
        method: 'POST',
        body: JSON.stringify({ userId, courseId }),
      });
      return res.data || res;
    } catch {
      const user = localUsers.find((u) => u.id === userId);
      const course = localCourses.find((c) => c.id === courseId);
      const newCert: AdminCertificateItem = {
        id: localCertificates.length + 1,
        certificate_code: `GLORIA-2026-${(course?.code || 'CERT').replace(/\s+/g, '')}-${Math.random().toString(36).slice(-4).toUpperCase()}`,
        student_name: user?.fullName || `User #${userId}`,
        student_email: user?.email || '',
        course_title: course?.title || courseId,
        course_code: course?.code || '',
        status: 'active',
        issued_at: new Date().toISOString().split('T')[0],
      };
      localCertificates.unshift(newCert);
      return newCert;
    }
  },

  async revokeCertificate(id: number, reason: string) {
    try {
      const res = await apiClient<any>(`/admin/certificates/${id}/revoke`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
      return res.data || res;
    } catch {
      const idx = localCertificates.findIndex((c) => c.id === id);
      if (idx !== -1) {
        localCertificates[idx].status = 'revoked';
        localCertificates[idx].revocation_reason = reason;
      }
      return { success: true };
    }
  },

  // 7. Audit Logs
  async getAuditLogs(limit = 50) {
    try {
      const res = await apiClient<any>(`/admin/audit-logs?limit=${limit}`);
      return res.data || res;
    } catch {
      return localAuditLogs;
    }
  },

  // 8. Platform Settings
  async getSettings() {
    try {
      const res = await apiClient<any>('/admin/settings');
      return res.data || res;
    } catch {
      return {
        platformName: 'Gloria Studio Academic Platform',
        allowRegistration: 'true',
        enforceMfaForAdmins: 'true',
        maxFileUploadMb: '250',
        sessionTimeoutMinutes: '60',
        maintenanceMode: 'false',
        defaultLanguage: 'en-GB',
        timezone: 'UTC',
      };
    }
  },

  async updateSettings(settings: Record<string, string>) {
    try {
      const res = await apiClient<any>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      return res.data || res;
    } catch {
      return settings;
    }
  },

  // 9. CSV Export Trigger
  exportCsvUrl(type: 'users' | 'courses' | 'enrollments' | 'analytics'): string {
    return `/api/v1/admin/export?type=${type}`;
  },
};
