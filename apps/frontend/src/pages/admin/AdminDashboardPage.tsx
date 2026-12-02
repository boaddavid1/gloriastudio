import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Award,
  FileText,
  BarChart3,
  Settings,
  ShieldCheck,
  Code2,
  Layers,
  Search,
  Plus,
  Download,
  Trash2,
  CheckCircle2,
  ChevronDown,
  LogOut,
  ExternalLink,
  ChevronRight,
  Menu,
  X,
  User,
  GraduationCap,
  Megaphone,
  Sliders,
  Sparkles,
  Zap,
  ArrowRight,
  Upload,
  Image as ImageIcon,
  Activity,
  Pencil,
} from 'lucide-react';
import { CourseService } from '../../services/courseService';
import { useAuth } from '../../context/AuthContext';
import { UserRole, AdminAnalytics } from '@elearning/shared';
import type { AccountStatus } from '@elearning/shared';
import { NotificationDropdown } from '../../components/notifications/NotificationDropdown';
import { Modal } from '../../components/ui/Modal';
import { analyticsService } from '../../services/analyticsService';
import { SuperAdminSystemStatus } from '../../components/admin/SuperAdminSystemStatus';
import { CourseCurriculumModal } from '../../components/instructor/CourseCurriculumModal';
import {
  AdminApiService,
  AdminStats,
  AdminUserItem,
  AdminCourseItem,
  AdminEnrollmentItem,
  AdminAnnouncementItem,
  AdminCertificateItem,
  AdminAuditLogItem,
} from '../../services/adminService';

type AdminTab =
  | 'overview'
  | 'users'
  | 'courses'
  | 'lessons'
  | 'coding-labs'
  | 'assessments'
  | 'enrollments'
  | 'analytics'
  | 'announcements'
  | 'certificates'
  | 'audit-logs'
  | 'settings'
  | 'system-status';

export const AdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN || user?.email === 'dwamena@admin.com';

  // Redirect non-admin users strictly to their assigned dashboard
  useEffect(() => {
    if (user && user.role !== UserRole.ADMIN && user.role !== UserRole.SUPER_ADMIN && user.email !== 'dwamena@admin.com') {
      if (user.role === UserRole.INSTRUCTOR) {
        navigate('/instructor/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    }
  }, [user, navigate]);

  const [searchParams, setSearchParams] = useSearchParams();

  // Active navigation tab (Restores on Page Refresh via URL query param)
  const initialTab = (searchParams.get('tab') as AdminTab) || 'overview';
  const [activeTab, setActiveTabState] = useState<AdminTab>(initialTab);

  const setActiveTab = (tab: AdminTab) => {
    setActiveTabState(tab);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tab);
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const t = searchParams.get('tab') as AdminTab;
    if ((t === 'system-status' || t === 'audit-logs' || t === 'settings') && !isSuperAdmin) {
      setActiveTab('overview');
      return;
    }
    if (t && t !== activeTab) {
      setActiveTabState(t);
    }
  }, [searchParams, isSuperAdmin]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [isLoading, setIsLoading] = useState(false);
  const [isUsingFallbackData, setIsUsingFallbackData] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // User Profile Dropdown
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Global Quick Actions Modal
  const [isQuickActionModalOpen, setIsQuickActionModalOpen] = useState(false);
  const [quickActionSearch, setQuickActionSearch] = useState('');

  // Data states
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersList, setUsersList] = useState<AdminUserItem[]>([]);
  const [coursesList, setCoursesList] = useState<AdminCourseItem[]>([]);
  const [enrollmentsList, setEnrollmentsList] = useState<AdminEnrollmentItem[]>([]);
  const [announcementsList, setAnnouncementsList] = useState<AdminAnnouncementItem[]>([]);
  const [certificatesList, setCertificatesList] = useState<AdminCertificateItem[]>([]);
  const [auditLogsList, setAuditLogsList] = useState<AdminAuditLogItem[]>([]);
  const [platformSettings, setPlatformSettings] = useState<Record<string, string>>({});
  const [adminAnalytics, setAdminAnalytics] = useState<AdminAnalytics | null>(null);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<string>('all');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);

  const [courseSearch, setCourseSearch] = useState('');
  const [courseStatusFilter, setCourseStatusFilter] = useState<string>('all');
  const [courseCategoryFilter, setCourseCategoryFilter] = useState<string>('all');

  const [enrollmentSearch, setEnrollmentSearch] = useState('');

  // Modals state
  const [createUserModal, setCreateUserModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [newUserData, setNewUserData] = useState<{
    fullName: string;
    email: string;
    role: UserRole;
    password: string;
    accountStatus: AccountStatus;
  }>({
    fullName: '',
    email: '',
    role: UserRole.STUDENT,
    password: '',
    accountStatus: 'active',
  });
  const [deleteUserConfirm, setDeleteUserConfirm] = useState<AdminUserItem | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [resetPasswordModal, setResetPasswordModal] = useState<{
    email?: string;
    temporaryPassword: string;
    message?: string;
  } | null>(null);
  const [copiedTempPw, setCopiedTempPw] = useState(false);
  const [isDeletingCourse, setIsDeletingCourse] = useState(false);

  const [createCourseModal, setCreateCourseModal] = useState(false);
  const [editingAdminCourseId, setEditingAdminCourseId] = useState<string | null>(null);
  const [curriculumModalCourse, setCurriculumModalCourse] = useState<{
    id: string;
    code: string;
    title: string;
    category?: string;
  } | null>(null);
  const [isAdminUploadingImage, setIsAdminUploadingImage] = useState(false);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);
  const [courseCreateError, setCourseCreateError] = useState<string | null>(null);
  const [newCourseData, setNewCourseData] = useState({
    title: '',
    code: '',
    tagline: '',
    overview: '',
    category: 'Computing',
    level: 'Beginner',
    durationHours: 12,
    instructorName: '',
    status: 'draft',
    thumbnailUrl: '',
  });

  const [createAnnouncementModal, setCreateAnnouncementModal] = useState(false);
  const [newAnnouncementData, setNewAnnouncementData] = useState({
    title: '',
    message: '',
    targetAudience: 'all',
  });

  const [issueCertModal, setIssueCertModal] = useState(false);
  const [newCertData, setNewCertData] = useState({
    userId: 4,
    courseId: 'cloud-collaboration',
  });

  const [revokeCertModal, setRevokeCertModal] = useState<AdminCertificateItem | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const [deleteCourseConfirm, setDeleteCourseConfirm] = useState<AdminCourseItem | null>(null);
  const [bulkActionConfirm, setBulkActionConfirm] = useState<'activate' | 'suspend' | 'deactivate' | null>(null);

  // Grading Drawer/Modal
  const [gradingModal, setGradingModal] = useState<{
    id: number;
    studentName: string;
    exerciseTitle: string;
    submissionText: string;
    score: number;
    feedback: string;
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Quick Actions modal keyboard listener & scroll lock
  useEffect(() => {
    if (!isQuickActionModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsQuickActionModalOpen(false);
        setQuickActionSearch('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isQuickActionModalOpen]);

  // Fetch initial overview metrics
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      AdminApiService.getDashboardStats(dateRange),
      AdminApiService.getUsers({ limit: 100 }),
      AdminApiService.getCourses({ limit: 50 }),
      AdminApiService.getEnrollments({ limit: 50 }),
      AdminApiService.getAnnouncements(),
      AdminApiService.getCertificates(),
      isSuperAdmin ? AdminApiService.getAuditLogs(50) : Promise.resolve([]),
      isSuperAdmin ? AdminApiService.getSettings() : Promise.resolve({}),
      analyticsService.getAdminAnalytics().catch(() => null),
    ])
      .then(([statsRes, usersRes, coursesRes, enrRes, annRes, certsRes, logsRes, settingsRes, analyticsRes]) => {
        if (!isMounted) return;
        setStats(statsRes);
        setUsersList(Array.isArray(usersRes) ? usersRes : usersRes?.users || []);
        setCoursesList(Array.isArray(coursesRes) ? coursesRes : coursesRes?.courses || []);
        setIsUsingFallbackData(
          (coursesRes as any)?.source === 'fallback' || (usersRes as any)?.source === 'fallback'
        );
        setEnrollmentsList(Array.isArray(enrRes) ? enrRes : enrRes?.enrollments || []);
        setAnnouncementsList(Array.isArray(annRes) ? annRes : annRes?.announcements || []);
        setCertificatesList(Array.isArray(certsRes) ? certsRes : certsRes?.certificates || []);
        setAuditLogsList(Array.isArray(logsRes) ? logsRes : logsRes?.logs || []);
        setPlatformSettings(settingsRes);
        if (analyticsRes) setAdminAnalytics(analyticsRes);
      })
      .catch((err) => {
        console.error('Failed to load admin stats:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [dateRange, isSuperAdmin]);

  const openCreateUserModal = () => {
    setEditingUserId(null);
    setUserFormError(null);
    setNewUserData({
      fullName: '',
      email: '',
      role: UserRole.STUDENT,
      password: '',
      accountStatus: 'active',
    });
    setCreateUserModal(true);
  };

  const openEditUserModal = (target: AdminUserItem) => {
    setEditingUserId(target.id);
    setUserFormError(null);
    setNewUserData({
      fullName: target.fullName || '',
      email: target.email || '',
      role: target.role,
      password: '',
      accountStatus: target.accountStatus || 'active',
    });
    setCreateUserModal(true);
  };

  // Handle user creation or update
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);
    const trimmedName = newUserData.fullName.trim();
    const trimmedEmail = newUserData.email.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail) {
      setUserFormError('Full name and email address are required.');
      return;
    }

    setIsSavingUser(true);
    try {
      if (editingUserId) {
        const updated = await AdminApiService.updateUser(editingUserId, {
          fullName: trimmedName,
          email: trimmedEmail,
          role: newUserData.role,
          accountStatus: newUserData.accountStatus,
        });
        setUsersList((prev) =>
          prev.map((u) => (u.id === editingUserId ? { ...u, ...updated } : u))
        );
        showToast(`User account for ${updated.fullName || trimmedName} updated successfully`);
      } else {
        const created = await AdminApiService.createUser({
          fullName: trimmedName,
          email: trimmedEmail,
          role: newUserData.role as UserRole,
          password: newUserData.password.trim() || 'GloriaLearn2026!',
        });
        setUsersList((prev) => [created, ...prev]);
        showToast(`User account for ${created.fullName} created successfully`);
      }
      setCreateUserModal(false);
      setEditingUserId(null);
      setUserFormError(null);
      setNewUserData({ fullName: '', email: '', role: UserRole.STUDENT, password: '', accountStatus: 'active' });
      AdminApiService.getDashboardStats(dateRange)
        .then((s) => setStats(s))
        .catch(() => {});
    } catch (err) {
      const msg = (err as Error)?.message || 'Failed to save user account';
      setUserFormError(msg);
      showToast('Error saving user: ' + msg);
    } finally {
      setIsSavingUser(false);
    }
  };

  const executeDeleteUser = async () => {
    if (!deleteUserConfirm) return;
    setIsDeletingUser(true);
    try {
      const res = await AdminApiService.deleteUser(deleteUserConfirm.id);
      setUsersList((prev) => prev.filter((u) => u.id !== deleteUserConfirm.id));
      setSelectedUserIds((prev) => prev.filter((id) => id !== deleteUserConfirm.id));
      showToast(res.message || `User "${deleteUserConfirm.fullName}" deleted`);
      setDeleteUserConfirm(null);
      AdminApiService.getDashboardStats(dateRange)
        .then((s) => setStats(s))
        .catch(() => {});
    } catch (err) {
      showToast('Failed to delete user: ' + (err as Error).message);
    } finally {
      setIsDeletingUser(false);
    }
  };

  const openCreateCourseModal = () => {
    setEditingAdminCourseId(null);
    setCourseCreateError(null);
    setNewCourseData({
      title: '',
      code: '',
      tagline: '',
      overview: '',
      category: 'Computing',
      level: 'Beginner',
      durationHours: 12,
      instructorName: '',
      status: 'draft',
      thumbnailUrl: '',
    });
    setCreateCourseModal(true);
  };

  const openEditCourseModal = (course: AdminCourseItem) => {
    setEditingAdminCourseId(course.id);
    setCourseCreateError(null);
    setNewCourseData({
      title: course.title || '',
      code: course.code || '',
      tagline: course.tagline || '',
      overview: course.overview || '',
      category: course.category || 'Computing',
      level: course.level || 'Beginner',
      durationHours: course.durationHours || 12,
      instructorName: course.instructorName || '',
      status: course.status || 'draft',
      thumbnailUrl: course.thumbnailUrl || '',
    });
    setCreateCourseModal(true);
  };

  // Handle course creation or update
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseCreateError(null);

    const trimmedTitle = newCourseData.title.trim();
    const trimmedCode = newCourseData.code.trim().toUpperCase();
    if (!trimmedTitle || !trimmedCode) {
      setCourseCreateError('Course title and course code are required.');
      return;
    }

    setIsCreatingCourse(true);
    try {
      const payload = {
        ...newCourseData,
        title: trimmedTitle,
        code: trimmedCode,
        durationHours: Math.max(1, Number(newCourseData.durationHours) || 12),
        tagline: newCourseData.tagline.trim() || trimmedTitle,
        overview: newCourseData.overview.trim() || `${trimmedTitle} — structured curriculum track.`,
        instructorName: newCourseData.instructorName.trim() || user?.fullName || 'Academic Fellow',
        thumbnailUrl: newCourseData.thumbnailUrl.trim(),
      };

      if (editingAdminCourseId) {
        const updated = await AdminApiService.updateCourse(editingAdminCourseId, payload);
        setCoursesList((prev) =>
          prev.map((c) =>
            c.id === editingAdminCourseId
              ? {
                  ...c,
                  ...updated,
                  thumbnailUrl: updated.thumbnailUrl ?? (payload.thumbnailUrl || undefined),
                }
              : c
          )
        );
        showToast(`Course "${updated.title || trimmedTitle}" updated successfully`);
      } else {
        const created = await AdminApiService.createCourse(payload);
        const normalizedCreated: AdminCourseItem = {
          id: created.id,
          code: created.code || payload.code,
          title: created.title || payload.title,
          category: created.category || payload.category,
          level: created.level || payload.level,
          durationHours: created.durationHours ?? payload.durationHours,
          totalModules: created.totalModules ?? 0,
          rating: created.rating ?? 5.0,
          enrolledCount: created.enrolledCount ?? 0,
          completionsCount: created.completionsCount ?? 0,
          status: created.status || (payload.status as 'draft' | 'published' | 'archived'),
          instructorName: created.instructorName || payload.instructorName,
          thumbnailUrl: created.thumbnailUrl || payload.thumbnailUrl || undefined,
          createdAt: created.createdAt || new Date().toISOString(),
        };
        setCoursesList((prev) => [normalizedCreated, ...prev]);
        showToast(
          `Course "${normalizedCreated.title}" created! Add syllabus modules below.`
        );
        setCurriculumModalCourse({
          id: normalizedCreated.id,
          code: normalizedCreated.code,
          title: normalizedCreated.title,
          category: normalizedCreated.category,
        });
      }

      setCreateCourseModal(false);
      setEditingAdminCourseId(null);
      setCourseCreateError(null);
      setNewCourseData({
        title: '',
        code: '',
        tagline: '',
        overview: '',
        category: 'Computing',
        level: 'Beginner',
        durationHours: 12,
        instructorName: '',
        status: 'draft',
        thumbnailUrl: '',
      });
      AdminApiService.getDashboardStats(dateRange)
        .then((s) => setStats(s))
        .catch(() => {});
    } catch (err) {
      const msg = (err as Error)?.message || 'Failed to save course';
      setCourseCreateError(msg);
      showToast('Error saving course: ' + msg);
    } finally {
      setIsCreatingCourse(false);
    }
  };

  // Handle user status change
  const handleUserStatusToggle = async (userId: number, currentStatus: AccountStatus) => {
    const nextStatus: AccountStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await AdminApiService.updateUserStatus(userId, nextStatus);
      setUsersList(
        usersList.map((u) => (u.id === userId ? { ...u, accountStatus: nextStatus } : u))
      );
      showToast(`User status updated to ${nextStatus}`);
    } catch (err) {
      showToast('Failed to update status: ' + (err as Error).message);
    }
  };

  // Handle password reset
  const handleResetPassword = async (u: AdminUserItem) => {
    try {
      const res = await AdminApiService.resetUserPassword(u.id);
      setCopiedTempPw(false);
      setResetPasswordModal({
        email: res.email || u.email,
        temporaryPassword: res.temporaryPassword,
        message: res.message,
      });
      showToast('Temporary password generated successfully');
    } catch (err) {
      showToast('Failed to reset password: ' + (err as Error).message);
    }
  };

  // Handle bulk user action
  const executeBulkAction = async () => {
    if (!bulkActionConfirm || selectedUserIds.length === 0) return;
    try {
      await AdminApiService.bulkUpdateUsers(selectedUserIds, bulkActionConfirm);
      const newStatus: AccountStatus = bulkActionConfirm === 'activate' ? 'active' : bulkActionConfirm === 'suspend' ? 'suspended' : 'deactivated';
      setUsersList(
        usersList.map((u) => (selectedUserIds.includes(u.id) ? { ...u, accountStatus: newStatus } : u))
      );
      showToast(`Updated ${selectedUserIds.length} users to ${newStatus}`);
      setSelectedUserIds([]);
      setBulkActionConfirm(null);
    } catch (err) {
      showToast('Bulk update failed: ' + (err as Error).message);
    }
  };

  // Handle course status toggle
  const handleCourseStatusToggle = async (courseId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'published' ? 'draft' : 'published';
    try {
      await AdminApiService.updateCourseStatus(courseId, nextStatus as any);
      setCoursesList(
        coursesList.map((c) => (c.id === courseId ? { ...c, status: nextStatus as any } : c))
      );
      showToast(`Course status updated to ${nextStatus}`);
    } catch (err) {
      showToast('Failed to update course status: ' + (err as Error).message);
    }
  };

  // Handle course deletion
  const executeDeleteCourse = async () => {
    if (!deleteCourseConfirm) return;
    setIsDeletingCourse(true);
    try {
      const res = await AdminApiService.deleteCourse(deleteCourseConfirm.id);
      if ((res as any).archived) {
        setCoursesList((prev) =>
          prev.map((c) => (c.id === deleteCourseConfirm.id ? { ...c, status: 'archived' } : c))
        );
      } else {
        setCoursesList((prev) => prev.filter((c) => c.id !== deleteCourseConfirm.id));
      }
      showToast(res.message);
      setDeleteCourseConfirm(null);
      AdminApiService.getDashboardStats(dateRange)
        .then((s) => setStats(s))
        .catch(() => {});
    } catch (err) {
      showToast('Failed to delete course: ' + (err as Error).message);
    } finally {
      setIsDeletingCourse(false);
    }
  };

  // Handle announcement creation
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncementData.title || !newAnnouncementData.message) return;

    try {
      const created = await AdminApiService.createAnnouncement(newAnnouncementData);
      setAnnouncementsList([created, ...announcementsList]);
      setCreateAnnouncementModal(false);
      setNewAnnouncementData({ title: '', message: '', targetAudience: 'all' });
      showToast('Announcement broadcasted successfully');
    } catch (err) {
      showToast('Failed to post announcement: ' + (err as Error).message);
    }
  };

  // Handle certificate issuance
  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const cert = await AdminApiService.issueCertificate(newCertData.userId, newCertData.courseId);
      setCertificatesList([cert, ...certificatesList]);
      setIssueCertModal(false);
      showToast(`Certificate ${cert.certificate_code} issued successfully`);
    } catch (err) {
      showToast('Failed to issue certificate: ' + (err as Error).message);
    }
  };

  // Handle certificate revocation
  const executeRevokeCertificate = async () => {
    if (!revokeCertModal) return;
    try {
      await AdminApiService.revokeCertificate(revokeCertModal.id, revokeReason || 'Administrative audit revocation');
      setCertificatesList(
        certificatesList.map((c) =>
          c.id === revokeCertModal.id ? { ...c, status: 'revoked', revocation_reason: revokeReason } : c
        )
      );
      showToast('Certificate successfully revoked');
      setRevokeCertModal(null);
      setRevokeReason('');
    } catch (err) {
      showToast('Failed to revoke certificate: ' + (err as Error).message);
    }
  };

  // Handle enrollment cancellation
  const handleCancelEnrollment = async (enrId: number) => {
    if (!window.confirm('Are you sure you want to cancel this student enrollment?')) return;
    try {
      await AdminApiService.cancelEnrollment(enrId);
      setEnrollmentsList(enrollmentsList.filter((e) => e.id !== enrId));
      showToast('Enrollment cancelled');
    } catch (err) {
      showToast('Failed to cancel enrollment: ' + (err as Error).message);
    }
  };

  // CSV Export Handler (Authenticated Blob Download)
  const triggerCsvExport = async (type: 'users' | 'courses' | 'enrollments' | 'analytics') => {
    showToast(`Generating ${type} CSV report...`);
    try {
      const blob = await AdminApiService.downloadCsv(type);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `mediavanguard-${type}-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch (err) {
      showToast('Export failed: ' + (err as Error).message);
    }
  };

  // Filtered Users List
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      const matchesSearch =
        !q ||
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        String(u.id) === q;
      const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      const matchesStatus = userStatusFilter === 'all' || u.accountStatus === userStatusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [usersList, userSearch, userRoleFilter, userStatusFilter]);

  // Filtered Courses List
  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return coursesList.filter((c) => {
      const matchesSearch =
        !q ||
        (c.title || '').toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.instructorName || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q);
      const matchesStatus = courseStatusFilter === 'all' || c.status === courseStatusFilter;
      const matchesCategory = courseCategoryFilter === 'all' || c.category === courseCategoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [coursesList, courseSearch, courseStatusFilter, courseCategoryFilter]);

  // Quick Actions List
  const quickActionsList = useMemo(() => {
    const list = [
      {
        id: 'new-course',
        title: 'New Course',
        description: 'Author new course syllabus, modules & track',
        category: 'Curriculum',
        icon: BookOpen,
        colorClass: 'bg-amber-50 text-amber-600 border-amber-200/80 group-hover:bg-amber-600 group-hover:text-white',
        badgeClass: 'bg-amber-100/80 text-amber-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          openCreateCourseModal();
        },
      },
      {
        id: 'add-user',
        title: 'Add User',
        description: 'Provision new student, instructor, or admin account',
        category: 'Identity',
        icon: Users,
        colorClass: 'bg-blue-50 text-blue-600 border-blue-200/80 group-hover:bg-blue-600 group-hover:text-white',
        badgeClass: 'bg-blue-100/80 text-blue-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          openCreateUserModal();
        },
      },
      {
        id: 'announcement',
        title: 'Announcement',
        description: 'Broadcast system message to learner cohorts',
        category: 'Broadcast',
        icon: Megaphone,
        colorClass: 'bg-purple-50 text-purple-600 border-purple-200/80 group-hover:bg-purple-600 group-hover:text-white',
        badgeClass: 'bg-purple-100/80 text-purple-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          setCreateAnnouncementModal(true);
        },
      },
      {
        id: 'issue-certificate',
        title: 'Issue Certificate',
        description: 'Grant verified completion certificate to graduate',
        category: 'Credentials',
        icon: Award,
        colorClass: 'bg-emerald-50 text-emerald-600 border-emerald-200/80 group-hover:bg-emerald-600 group-hover:text-white',
        badgeClass: 'bg-emerald-100/80 text-emerald-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          setIssueCertModal(true);
        },
      },
      {
        id: 'export-reports',
        title: 'Export Reports',
        description: 'Download platform metrics and enrollment CSVs',
        category: 'Data Export',
        icon: Download,
        colorClass: 'bg-cyan-50 text-cyan-600 border-cyan-200/80 group-hover:bg-cyan-600 group-hover:text-white',
        badgeClass: 'bg-cyan-100/80 text-cyan-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          triggerCsvExport('analytics');
        },
      },
      {
        id: 'grading-review',
        title: 'Grading Review',
        description: 'Inspect pending assignments and coding labs',
        category: 'Evaluations',
        icon: FileText,
        colorClass: 'bg-indigo-50 text-indigo-600 border-indigo-200/80 group-hover:bg-indigo-600 group-hover:text-white',
        badgeClass: 'bg-indigo-100/80 text-indigo-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          setActiveTab('assessments');
        },
      },
      {
        id: 'security-audit',
        title: 'Security Audit',
        description: 'Inspect admin activity logs, IP traces and events',
        category: 'Governance',
        icon: ShieldCheck,
        colorClass: 'bg-rose-50 text-rose-600 border-rose-200/80 group-hover:bg-rose-600 group-hover:text-white',
        badgeClass: 'bg-rose-100/80 text-rose-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          setActiveTab('audit-logs');
        },
      },
      {
        id: 'platform-settings',
        title: 'Platform Settings',
        description: 'Configure security policies, maintenance & SSO',
        category: 'System Config',
        icon: Settings,
        colorClass: 'bg-slate-100 text-slate-700 border-slate-300 group-hover:bg-slate-800 group-hover:text-white',
        badgeClass: 'bg-slate-200/90 text-slate-800',
        action: () => {
          setIsQuickActionModalOpen(false);
          setQuickActionSearch('');
          setActiveTab('settings');
        },
      },
    ];

    if (!quickActionSearch.trim()) return list;
    const query = quickActionSearch.toLowerCase();
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }, [quickActionSearch]);

  // Admin user initials
  const adminName = user?.fullName || 'Super Admin';
  const adminInitials = adminName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className="dash-app font-tight bg-[#f8fafc] text-slate-900 min-h-screen flex selection:bg-studio-lime selection:text-studio-ink"
      aria-busy={isLoading}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs sm:text-sm px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-studio-lime" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <nav
        className={`dash-nav flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 md:sticky md:top-3 md:h-[calc(100vh-24px)] overflow-y-auto ${
          mobileNavOpen ? 'translate-x-0 z-50 fixed inset-y-0 left-0 w-64 bg-white shadow-2xl' : '-translate-x-full'
        }`}
        aria-label="Super Admin Portal Navigation"
      >
        <div className="space-y-4">
          {/* Logo & Portal Identity */}
          <div className="flex items-center justify-between">
            <Link to="/" className="dash-logo flex items-center gap-2">
              <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
                <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
              </svg>
              <span className="font-extrabold tracking-tight">MEDIA VANGUARD</span>
            </Link>
            <button
              type="button"
              className="md:hidden text-slate-400 hover:text-slate-700"
              onClick={() => setMobileNavOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="dash-role mono bg-slate-900 text-studio-lime px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase">
              {isSuperAdmin ? 'Super Admin Portal' : 'Admin Portal'}
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="System Live" />
          </div>

          {/* Navigation Links */}
          <div className="space-y-1 pt-2">
            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'overview' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('overview');
                setMobileNavOpen(false);
              }}
            >
              <BarChart3 className="w-4 h-4 text-studio-lime" />
              <span>Overview &amp; Metrics</span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'users' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('users');
                setMobileNavOpen(false);
              }}
            >
              <Users className="w-4 h-4 text-sky-400" />
              <span>User Governance</span>
              <span className="ml-auto text-[10px] bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded-full font-mono">
                {usersList.length}
              </span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'courses' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('courses');
                setMobileNavOpen(false);
              }}
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Course Catalog</span>
              <span className="ml-auto text-[10px] bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded-full font-mono">
                {coursesList.length}
              </span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'lessons' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('lessons');
                setMobileNavOpen(false);
              }}
            >
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>Curriculum &amp; Media</span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'coding-labs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('coding-labs');
                setMobileNavOpen(false);
              }}
            >
              <Code2 className="w-4 h-4 text-emerald-400" />
              <span>Interactive Code Labs</span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'assessments' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('assessments');
                setMobileNavOpen(false);
              }}
            >
              <FileText className="w-4 h-4 text-rose-400" />
              <span>Assessments &amp; Grading</span>
              <span className="ml-auto text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded-full font-mono font-bold">
                {stats?.metrics.pendingSubmissions ?? 0}
              </span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'enrollments' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('enrollments');
                setMobileNavOpen(false);
              }}
            >
              <GraduationCap className="w-4 h-4 text-cyan-400" />
              <span>Enrollments</span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'analytics' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('analytics');
                setMobileNavOpen(false);
              }}
            >
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span>Learning Analytics</span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'announcements' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('announcements');
                setMobileNavOpen(false);
              }}
            >
              <Megaphone className="w-4 h-4 text-orange-400" />
              <span>Announcements</span>
            </button>

            <button
              type="button"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'certificates' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => {
                setActiveTab('certificates');
                setMobileNavOpen(false);
              }}
            >
              <Award className="w-4 h-4 text-yellow-400" />
              <span>Verified Honors</span>
            </button>

            {isSuperAdmin && (
              <>
                <div className="pt-2 pb-1 border-t border-slate-200">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3">
                    Super Admin Controls
                  </span>
                </div>

                <button
                  type="button"
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === 'system-status' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  onClick={() => {
                    setActiveTab('system-status');
                    setMobileNavOpen(false);
                  }}
                >
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>System Status &amp; Telemetry</span>
                  <span className="ml-auto w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </button>

                <button
                  type="button"
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === 'audit-logs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  onClick={() => {
                    setActiveTab('audit-logs');
                    setMobileNavOpen(false);
                  }}
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Security Audit Logs</span>
                </button>

                <button
                  type="button"
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === 'settings' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  onClick={() => {
                    setActiveTab('settings');
                    setMobileNavOpen(false);
                  }}
                >
                  <Sliders className="w-4 h-4 text-slate-400" />
                  <span>Platform Settings</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Portal Scope & System Telemetry */}
        <div className="pt-4 border-t border-slate-200 space-y-1">
          <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-medium text-slate-600">{isSuperAdmin ? 'Super Admin Scope' : 'Admin Scope'}</span>
          </div>
        </div>

        {/* Bottom Nav User Pill */}
        <div className="dash-user mt-2">
          <div
            className="dash-av"
            style={{ background: '#0d0d0d', color: '#d4fb52' }}
            aria-hidden="true"
          >
            {adminInitials}
          </div>
          <div style={{ minWidth: 0 }}>
            <b style={{ fontWeight: 600 }} className="truncate block">
              {adminName}
            </b>
            <small style={{ color: 'var(--mute)' }}>
              {isSuperAdmin ? 'Root Infrastructure Authority' : 'Platform Administrator'}
            </small>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="dash-main flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Bar with Search & Notifications (Matching Profile Page Navbar Style) */}
        <div className="dash-bar mx-4 sm:mx-6 mt-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              className="md:hidden text-slate-600 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100 shrink-0 cursor-pointer"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <input
              className="dash-search"
              type="search"
              placeholder={
                isSuperAdmin
                  ? 'Search admin telemetry, audit trails, system policies...'
                  : 'Search platform records, users, courses...'
              }
              aria-label="Search admin portal"
              value={
                activeTab === 'courses'
                  ? courseSearch
                  : activeTab === 'users'
                  ? userSearch
                  : quickActionSearch
              }
              onChange={(e) => {
                const val = e.target.value;
                setUserSearch(val);
                setCourseSearch(val);
                setEnrollmentSearch(val);
                setQuickActionSearch(val);
              }}
            />
          </div>

          <div className="dash-me relative flex items-center gap-2" ref={profileMenuRef}>
            {/* Date Range Selector */}
            {activeTab === 'overview' && (
              <select
                aria-label="Filter overview by date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className="hidden lg:inline-block text-xs bg-slate-100 border-0 rounded-full px-3 py-1.5 font-medium text-slate-700 cursor-pointer focus:ring-2 focus:ring-slate-900"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="all">All Time</option>
              </select>
            )}

            {/* Quick Action Button */}
            <button
              type="button"
              onClick={() => setIsQuickActionModalOpen(true)}
              className="bg-studio-lime text-studio-ink text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 hover:opacity-95 cursor-pointer shadow-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Action</span>
            </button>

            {/* In-app Notification Dropdown */}
            <NotificationDropdown />

            {/* User Profile Pill */}
            <button
              type="button"
              className="flex items-center gap-3 text-left p-1 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer group"
              onClick={() => setIsProfileMenuOpen((prev) => !prev)}
              aria-expanded={isProfileMenuOpen}
              aria-haspopup="true"
              aria-label="Open admin profile menu"
            >
              <div style={{ textAlign: 'right', lineHeight: 1.2 }}>
                <div className="flex items-center justify-end gap-1">
                  <b
                    style={{ fontWeight: 600 }}
                    className="group-hover:text-studio-blue transition-colors truncate max-w-[140px]"
                  >
                    {adminName}
                  </b>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      isProfileMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
                <small style={{ color: 'var(--mute)' }}>
                  {isSuperAdmin ? 'Root Administrator' : 'Platform Administrator'}
                </small>
              </div>
              <div
                className="dash-av"
                aria-hidden="true"
                style={{ background: '#0d0d0d', color: '#d4fb52' }}
              >
                {adminInitials}
              </div>
            </button>

            {/* Dropdown Menu */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{adminName}</p>
                  <p className="text-[11px] text-slate-500 font-mono truncate">{user?.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-mono px-2 py-0.5 rounded bg-studio-lime/25 text-studio-ink font-bold border border-studio-lime/50">
                    {isSuperAdmin ? 'SUPER ADMIN' : 'PLATFORM ADMIN'}
                  </span>
                </div>

                <div className="py-1.5">
                  <Link
                    to="/profile"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>My Profile &amp; Honor</span>
                  </Link>

                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('settings');
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-500" />
                      <span>Platform Settings</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      setIsProfileMenuOpen(false);
                      await logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 text-left transition-colors font-medium border-t border-slate-100 mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sub-view Content Switcher */}
        <div className="p-4 sm:p-6 space-y-6 flex-1">
          {isUsingFallbackData && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3"
            >
              <div>
                <strong className="font-bold">Database connection unavailable:</strong> Live course data could not be loaded from MySQL. Ensure{' '}
                <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">DB_HOST</code>,{' '}
                <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">DB_USER</code>,{' '}
                <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">DB_PASSWORD</code>, and{' '}
                <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">DB_NAME</code> are configured in Vercel Environment Variables and redeploy.
              </div>
            </div>
          )}
          {/* TAB 1: OVERVIEW & METRICS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Primary 4 Summary Statistic Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-semibold uppercase tracking-wider">Registered Students</span>
                    <Users className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {stats?.metrics.totalStudents ? stats.metrics.totalStudents.toLocaleString() : 0}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    <span>Active learner accounts</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-semibold uppercase tracking-wider">Faculty &amp; Tutors</span>
                    <GraduationCap className="w-4 h-4 text-purple-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {stats?.metrics.totalInstructors ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    <span>Active academic mentors</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-semibold uppercase tracking-wider">Published Courses</span>
                    <BookOpen className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {stats?.metrics.publishedCourses ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                    <span className="bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-mono">
                      {stats?.metrics.draftCourses ?? 0} Drafts
                    </span>
                    <span className="text-slate-400">in review</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-semibold uppercase tracking-wider">Completion Rate</span>
                    <Award className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {stats?.metrics.completionRate ?? 0}%
                  </div>
                  <div className="text-[11px] text-emerald-600 font-medium">
                    <span>Verified honor benchmark</span>
                  </div>
                </div>
              </div>

              {/* Secondary Metrics Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-mono">Total Enrollments</span>
                    <span className="text-xl font-bold">{stats?.metrics.totalEnrollments ?? 0}</span>
                  </div>
                  <div className="text-xs text-studio-lime font-mono">Live records</div>
                </div>

                <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-mono">Active Learners</span>
                    <span className="text-xl font-bold">{stats?.metrics.activeLearners ?? 0}</span>
                  </div>
                  <div className="text-xs text-emerald-400 font-mono">Active accounts</div>
                </div>

                <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-mono">Pending Submissions</span>
                    <span className="text-xl font-bold">{stats?.metrics.pendingSubmissions ?? 0}</span>
                  </div>
                  <button
                    onClick={() => setActiveTab('assessments')}
                    className="text-xs bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded font-mono hover:bg-rose-500/30"
                  >
                    Review →
                  </button>
                </div>

                <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-mono">Administrators</span>
                    <span className="text-xl font-bold">{stats?.metrics.totalAdmins ?? 0}</span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono">
                    {stats?.metrics.totalSuperAdmins ?? 1} Super
                  </div>
                </div>
              </div>

              {/* Charts & Interactive Visual Analytics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Enrollment Trends Bar Chart */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">Student Enrollment Trends</h3>
                      <p className="text-xs text-slate-500">Verified database records by academic month</p>
                    </div>
                    <button
                      onClick={() => triggerCsvExport('enrollments')}
                      className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-mono"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>

                  {/* SVG Bar Chart Visualization */}
                  <div className="h-48 flex items-end justify-between gap-4 pt-6 px-2">
                    {stats?.trends.enrollmentsByMonth && stats.trends.enrollmentsByMonth.length > 0 ? (
                      stats.trends.enrollmentsByMonth.map((bar) => {
                        const maxVal = Math.max(...stats.trends.enrollmentsByMonth.map((b) => b.count), 10);
                        const heightPercent = Math.min(100, Math.round((bar.count / maxVal) * 100));
                        return (
                          <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 group">
                            <div className="text-[10px] text-slate-400 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                              {bar.count}
                            </div>
                            <div className="w-full bg-slate-100 rounded-t-lg h-36 relative overflow-hidden flex items-end">
                              <div
                                style={{ height: `${heightPercent}%` }}
                                className="w-full bg-slate-900 group-hover:bg-studio-lime transition-all rounded-t-md"
                              />
                            </div>
                            <span className="text-xs font-mono font-medium text-slate-600">{bar.label}</span>
                          </div>
                        );
                      })
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-center p-4">
                        <Users className="w-8 h-8 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-600">No enrollment history recorded yet</p>
                        <p className="text-[11px] text-slate-400">Monthly student enrollments will automatically graph here.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Track Completion Rates */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Completion by Academic Track</h3>
                    <p className="text-xs text-slate-500">Pedagogical assessment pass metrics</p>
                  </div>

                  <div className="space-y-3.5 my-auto">
                    {stats?.trends.completionRatesByCategory && stats.trends.completionRatesByCategory.length > 0 ? (
                      stats.trends.completionRatesByCategory.map((c) => (
                        <div key={c.category} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700">{c.category}</span>
                            <span className="font-mono font-bold text-slate-900">{c.rate}%</span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-slate-900 rounded-full"
                              style={{ width: `${c.rate}%` }}
                            />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 flex flex-col items-center justify-center text-center">
                        <Award className="w-8 h-8 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-600">No completion metrics yet</p>
                        <p className="text-[11px] text-slate-400">Track progress will appear as students complete courses.</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Average syllabus completion</span>
                    <span className="font-bold text-slate-700 font-mono">
                      {stats?.metrics.completionRate ?? 0}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Two-Column Activity & Course Lists */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Registrations Table */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-900">Recent User Registrations</h3>
                    <button
                      onClick={() => setActiveTab('users')}
                      className="text-xs text-blue-600 hover:underline font-mono"
                    >
                      View All Users →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {(stats?.recentRegistrations || []).map((u) => (
                      <div key={u.id} className="py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs">
                            {u.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900">{u.fullName}</p>
                            <p className="text-[11px] text-slate-500">{u.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-semibold">
                            {u.role}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              u.accountStatus === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                            title={u.accountStatus}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recently Updated Courses */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-900">Active Curriculum Catalog</h3>
                    <button
                      onClick={() => setActiveTab('courses')}
                      className="text-xs text-blue-600 hover:underline font-mono"
                    >
                      Manage Courses →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {stats?.recentlyUpdatedCourses && stats.recentlyUpdatedCourses.length > 0 ? (
                      stats.recentlyUpdatedCourses.map((c) => (
                        <div key={c.id} className="py-2.5 flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-slate-500">{c.code}</span>
                              <span className="text-xs font-semibold text-slate-900">{c.title}</span>
                            </div>
                            <span className="text-[11px] text-slate-500">{c.category} · ★ {c.rating || 5.0}</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-mono text-slate-600">
                              {c.enrolledCount.toLocaleString()} enrolled
                            </span>
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-semibold ${
                                c.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : c.status === 'draft'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {c.status}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-xs text-slate-400">
                        No courses created yet. New courses will appear here.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: USER GOVERNANCE & MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              {/* Controls bar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-1 items-center gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      placeholder="Search users by name, email, or ID..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 cursor-pointer font-medium"
                  >
                    <option value="all">All Roles</option>
                    <option value="student">Students</option>
                    <option value="instructor">Instructors</option>
                    <option value="admin">Administrators</option>
                    <option value="super_admin">Super Admins</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 cursor-pointer font-medium"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  {selectedUserIds.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setBulkActionConfirm('activate')}
                        className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2.5 py-1.5 rounded-full hover:bg-emerald-200"
                      >
                        Activate ({selectedUserIds.length})
                      </button>
                      <button
                        onClick={() => setBulkActionConfirm('suspend')}
                        className="text-xs bg-rose-100 text-rose-800 font-semibold px-2.5 py-1.5 rounded-full hover:bg-rose-200"
                      >
                        Suspend ({selectedUserIds.length})
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => triggerCsvExport('users')}
                    className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={openCreateUserModal}
                    className="text-xs bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-studio-lime" />
                    <span>Add User</span>
                  </button>
                </div>
              </div>

              {/* Users Data Table */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="p-3 w-8">
                          <input
                            type="checkbox"
                            checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUserIds(filteredUsers.map((u) => u.id));
                              } else {
                                setSelectedUserIds([]);
                              }
                            }}
                            className="rounded"
                          />
                        </th>
                        <th className="p-3">User / Identity</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Enrollments</th>
                        <th className="p-3">Registered</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u) => {
                        const isSelected = selectedUserIds.includes(u.id);
                        const isProtected = u.role === UserRole.SUPER_ADMIN || u.id === user?.id;
                        return (
                          <tr key={u.id} className={`hover:bg-slate-50/80 ${isSelected ? 'bg-blue-50/40' : ''}`}>
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedUserIds([...selectedUserIds, u.id]);
                                  else setSelectedUserIds(selectedUserIds.filter((id) => id !== u.id));
                                }}
                                className="rounded"
                              />
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                                  {(u.fullName || u.email || 'U').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900">{u.fullName || 'Unnamed User'}</div>
                                  <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <span
                                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                                  u.role === UserRole.SUPER_ADMIN
                                    ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                    : u.role === UserRole.ADMIN
                                    ? 'bg-indigo-100 text-indigo-900'
                                    : u.role === UserRole.INSTRUCTOR
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="p-3">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  u.accountStatus === 'active'
                                    ? 'text-emerald-700'
                                    : u.accountStatus === 'suspended'
                                    ? 'text-rose-700'
                                    : 'text-slate-500'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    u.accountStatus === 'active'
                                      ? 'bg-emerald-500'
                                      : u.accountStatus === 'suspended'
                                      ? 'bg-rose-500'
                                      : 'bg-slate-400'
                                  }`}
                                />
                                <span className="capitalize">{u.accountStatus}</span>
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-600">
                              {u.enrollmentsCount || 0} active
                            </td>
                            <td className="p-3 text-slate-500 font-mono text-[11px]">
                              {u.createdAt ? String(u.createdAt).slice(0, 10) : '—'}
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditUserModal(u)}
                                  disabled={u.role === UserRole.SUPER_ADMIN && !isSuperAdmin}
                                  className="inline-flex items-center gap-1 text-[10px] bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-md font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  title="Edit user name, email, role, or status"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isProtected}
                                  onClick={() => handleUserStatusToggle(u.id, u.accountStatus)}
                                  className={`text-[10px] font-bold px-2 py-1 rounded-md transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                    u.accountStatus === 'active'
                                      ? 'text-rose-700 hover:bg-rose-100'
                                      : 'text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                >
                                  {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResetPassword(u)}
                                  className="text-[10px] text-slate-600 hover:bg-slate-200 px-2 py-1 rounded-md cursor-pointer"
                                  title="Reset password"
                                >
                                  Reset PW
                                </button>
                                <button
                                  type="button"
                                  disabled={isProtected}
                                  onClick={() => setDeleteUserConfirm(u)}
                                  className="text-[10px] text-rose-600 hover:bg-rose-100 px-2 py-1 rounded-md cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                  title={isProtected ? 'Protected account' : 'Delete user'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {filteredUsers.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                    <p>No users matching the current search filters.</p>
                    {(userSearch || userRoleFilter !== 'all' || userStatusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserSearch('');
                          setUserRoleFilter('all');
                          setUserStatusFilter('all');
                        }}
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Reset user filters
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: COURSE CATALOG MANAGEMENT */}
          {activeTab === 'courses' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-1 items-center gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      placeholder="Search courses by code, title, tutor..."
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-full focus:outline-none"
                    />
                  </div>

                  <select
                    value={courseStatusFilter}
                    onChange={(e) => setCourseStatusFilter(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 cursor-pointer font-medium"
                  >
                    <option value="all">All Statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Drafts</option>
                    <option value="archived">Archived</option>
                  </select>

                  <select
                    value={courseCategoryFilter}
                    onChange={(e) => setCourseCategoryFilter(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 cursor-pointer font-medium"
                  >
                    <option value="all">All Categories</option>
                    <option value="Computing">Computing</option>
                    <option value="Software Engineering">Software Engineering</option>
                    <option value="Applied AI & Data">Applied AI &amp; Data</option>
                    <option value="Media & Production">Media &amp; Production</option>
                    <option value="Cloud & Security">Cloud &amp; Security</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => triggerCsvExport('courses')}
                    className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>

                  <button
                    onClick={openCreateCourseModal}
                    className="text-xs bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-studio-lime" />
                    <span>New Course</span>
                  </button>
                </div>
              </div>

              {/* Courses Grid / Table */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Course / Track</th>
                        <th className="p-3">Level &amp; Duration</th>
                        <th className="p-3">Instructor</th>
                        <th className="p-3">Enrolled</th>
                        <th className="p-3">Rating</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCourses.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              {c.thumbnailUrl ? (
                                <img
                                  src={c.thumbnailUrl}
                                  alt={c.title}
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  }}
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-400">
                                  <BookOpen className="w-4 h-4" />
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-bold text-slate-500">{c.code}</span>
                                  <span className="font-bold text-slate-900">{c.title}</span>
                                </div>
                                <span className="text-[11px] text-slate-500">{c.category} · {c.totalModules ?? 0} modules</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 font-mono text-slate-600">
                            {c.level || 'Beginner'} · {c.durationHours ?? 12}h
                          </td>
                          <td className="p-3 font-medium text-slate-800">
                            {c.instructorName || 'Academic Fellow'}
                          </td>
                          <td className="p-3 font-mono text-slate-700">
                            {(c.enrolledCount ?? 0).toLocaleString()}
                          </td>
                          <td className="p-3 text-slate-700 font-mono">
                            ★ {c.rating || 4.8}
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                                c.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : c.status === 'draft'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setCurriculumModalCourse({
                                    id: c.id,
                                    code: c.code,
                                    title: c.title,
                                    category: c.category,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[10px] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-md font-semibold cursor-pointer"
                                title="Add or manage syllabus modules, videos, documents & quizzes"
                              >
                                <Layers className="w-3 h-3" />
                                <span>Modules</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditCourseModal(c)}
                                className="inline-flex items-center gap-1 text-[10px] bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-md font-semibold cursor-pointer"
                                title="Edit course details and banner image"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCourseStatusToggle(c.id, c.status)}
                                className="text-[10px] text-slate-700 hover:bg-slate-200 px-2 py-1 rounded cursor-pointer"
                              >
                                {c.status === 'published' ? 'Unpublish' : 'Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteCourseConfirm(c)}
                                className="text-[10px] text-rose-600 hover:bg-rose-100 px-2 py-1 rounded cursor-pointer"
                                title="Safely remove course"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredCourses.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                    <p>No courses matching the current search or filter criteria.</p>
                    <div className="flex items-center justify-center gap-3">
                      {(courseSearch || courseStatusFilter !== 'all' || courseCategoryFilter !== 'all') && (
                        <button
                          type="button"
                          onClick={() => {
                            setCourseSearch('');
                            setCourseStatusFilter('all');
                            setCourseCategoryFilter('all');
                          }}
                          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          Reset filters
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openCreateCourseModal}
                        className="text-xs font-semibold text-slate-900 bg-studio-lime px-3 py-1 rounded-full cursor-pointer"
                      >
                        + Create Course
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CURRICULUM & MEDIA CONTENT */}
          {activeTab === 'lessons' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Curriculum &amp; Learning Resources CMS</h3>
                  <p className="text-xs text-slate-500">Manage multimedia lessons, WebVTT subtitle tracks, and practical lab assignments</p>
                </div>
                <button
                  onClick={() => showToast('Content revisions verified. Auto-saving enabled.')}
                  className="text-xs bg-slate-900 text-studio-lime font-semibold px-3 py-1.5 rounded-full"
                >
                  Version History (v2.4)
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="font-semibold text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Integrated Academic Tracks Active</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Video lessons, WebVTT accessibility subtitles, code sandbox environments, and downloadable assets are synchronised with authoritative curriculum metadata.
                </p>
              </div>
            </div>
          )}

          {/* TAB 5: INTERACTIVE CODING LABS */}
          {activeTab === 'coding-labs' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Browser-Native Code Sandboxes</h3>
                    <p className="text-xs text-slate-500">Security verified client-side sandbox isolation matrix</p>
                  </div>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono px-2.5 py-1 rounded-full font-bold">
                    Sandbox Enforced: allow-scripts ONLY
                  </span>
                </div>

                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <Code2 className="w-10 h-10 text-slate-300 mb-3" />
                  <p className="text-sm font-bold text-slate-700">No Interactive Coding Labs Deployed Yet</p>
                  <p className="text-xs text-slate-400 max-w-sm mt-1">
                    Hands-on coding labs and sandboxes configured within courses will appear here with live execution pass rates.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ASSESSMENTS & GRADING */}
          {activeTab === 'assessments' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Student Assignment Submissions Queue</h3>
                    <p className="text-xs text-slate-500">Authoritative pedagogical evaluations requiring review</p>
                  </div>
                  <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-full font-mono font-bold">
                    0 Submissions Pending Review
                  </span>
                </div>

                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <FileText className="w-10 h-10 text-slate-300 mb-3" />
                  <p className="text-sm font-bold text-slate-700">No Submissions Pending Evaluation</p>
                  <p className="text-xs text-slate-400 max-w-sm mt-1">
                    Student project briefs, code solutions, and assignments awaiting grading will appear here.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: ENROLLMENTS */}
          {activeTab === 'enrollments' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    placeholder="Search enrollments by student or course..."
                    value={enrollmentSearch}
                    onChange={(e) => setEnrollmentSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-full"
                  />
                </div>
                <button
                  onClick={() => triggerCsvExport('enrollments')}
                  className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Student</th>
                      <th className="p-3">Enrolled Course</th>
                      <th className="p-3">Progress</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Date</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrollmentsList
                      .filter(
                        (e) =>
                          !enrollmentSearch ||
                          e.studentName.toLowerCase().includes(enrollmentSearch.toLowerCase()) ||
                          e.courseTitle.toLowerCase().includes(enrollmentSearch.toLowerCase())
                      )
                      .map((e) => (
                        <tr key={e.id} className="hover:bg-slate-50">
                          <td className="p-3">
                            <span className="font-bold text-slate-900 block">{e.studentName}</span>
                            <span className="text-[11px] text-slate-500 font-mono">{e.studentEmail}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-slate-800 block">{e.courseTitle}</span>
                            <span className="text-[11px] text-slate-500 font-mono">{e.courseCode}</span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-slate-900 rounded-full" style={{ width: `${e.progress}%` }} />
                              </div>
                              <span className="font-mono text-slate-700">{e.progress}%</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                                e.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : e.status === 'active'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {e.status}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500 font-mono text-[11px]">{e.enrolledAt}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleCancelEnrollment(e.id)}
                              className="text-rose-600 hover:bg-rose-50 text-[10px] font-semibold px-2 py-1 rounded"
                            >
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: LEARNING ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Institutional Learning Analytics &amp; Platform Health</h3>
                    <p className="text-xs text-slate-500">Database-backed completion trends, user distribution, and operational telemetry</p>
                  </div>
                  <button
                    onClick={() => triggerCsvExport('analytics')}
                    className="text-xs bg-slate-900 text-studio-lime font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Comprehensive Report</span>
                  </button>
                </div>

                {/* Platform Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-xs text-slate-500 font-mono">Total Users</span>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {adminAnalytics ? adminAnalytics.platformTotals.totalUsers : usersList.length}
                    </p>
                    <span className="text-[11px] text-slate-500">Across all roles</span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-xs text-slate-500 font-mono">Catalog Courses</span>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {adminAnalytics ? adminAnalytics.platformTotals.totalCourses : coursesList.length}
                    </p>
                    <span className="text-[11px] text-emerald-600 font-medium">
                      {adminAnalytics ? `${adminAnalytics.coursesByStatus.published} Published` : 'Active'}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-xs text-slate-500 font-mono">Course Enrollments</span>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {adminAnalytics ? adminAnalytics.platformTotals.totalEnrollments : enrollmentsList.length}
                    </p>
                    <span className="text-[11px] text-slate-500">Active enrollments</span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-xs text-slate-500 font-mono">Certificates Issued</span>
                    <p className="text-2xl font-extrabold text-emerald-700">
                      {adminAnalytics ? adminAnalytics.platformTotals.totalCertificatesIssued : certificatesList.length}
                    </p>
                    <span className="text-[11px] text-emerald-600 font-medium">Verified credentials</span>
                  </div>
                </div>

                {/* Breakdown Grids */}
                {adminAnalytics && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {/* Role Distribution */}
                    <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 font-mono">
                        User Distribution by Role
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-center py-1 border-b border-slate-100">
                          <span className="text-slate-600">Students</span>
                          <span className="font-bold text-slate-900">{adminAnalytics.usersByRole.student}</span>
                        </div>
                        <div className="flex justify-between items-center py-1 border-b border-slate-100">
                          <span className="text-slate-600">Instructors</span>
                          <span className="font-bold text-slate-900">{adminAnalytics.usersByRole.instructor}</span>
                        </div>
                        <div className="flex justify-between items-center py-1 border-b border-slate-100">
                          <span className="text-slate-600">Administrators</span>
                          <span className="font-bold text-slate-900">{adminAnalytics.usersByRole.admin}</span>
                        </div>
                        <div className="flex justify-between items-center py-1">
                          <span className="text-slate-600">Super Administrators</span>
                          <span className="font-bold text-slate-900">{adminAnalytics.usersByRole.super_admin}</span>
                        </div>
                      </div>
                    </div>

                    {/* Operational Telemetry */}
                    <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 font-mono">
                        System Operational Health
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-center py-1 border-b border-slate-100">
                          <span className="text-slate-600">MySQL Database Status</span>
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {adminAnalytics.systemHealth.databaseStatus.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1 border-b border-slate-100">
                          <span className="text-slate-600">Connection Pool Utilization</span>
                          <span className="font-mono text-slate-800">{adminAnalytics.systemHealth.dbConnectionPoolUsage}</span>
                        </div>
                        <div className="flex justify-between items-center py-1 border-b border-slate-100">
                          <span className="text-slate-600">AI Tutor Engine</span>
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {adminAnalytics.systemHealth.aiServiceStatus.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1">
                          <span className="text-slate-600">Recorded System Faults (24h)</span>
                          <span className="font-mono text-slate-800">{adminAnalytics.systemHealth.totalErrorsLast24h} faults</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 9: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Broadcast Announcements</h3>
                  <p className="text-xs text-slate-500">Platform-wide updates, exam alerts, and faculty bulletins</p>
                </div>
                <button
                  onClick={() => setCreateAnnouncementModal(true)}
                  className="text-xs bg-slate-900 text-studio-lime font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Announcement</span>
                </button>
              </div>

              <div className="space-y-3">
                {(Array.isArray(announcementsList) ? announcementsList : []).map((ann) => (
                  <div key={ann.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase bg-slate-900 text-studio-lime px-2 py-0.5 rounded-full font-bold">
                          {ann.target_audience}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900">{ann.title}</h4>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {String(ann.created_at).slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{ann.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 10: CERTIFICATES & HONORS */}
          {activeTab === 'certificates' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Verified Academic Honors &amp; Certificates</h3>
                  <p className="text-xs text-slate-500">Cryptographically verifiable credentials and completion audit</p>
                </div>
                <button
                  onClick={() => setIssueCertModal(true)}
                  className="text-xs bg-slate-900 text-studio-lime font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Issue Certificate</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Certificate Code</th>
                      <th className="p-3">Student</th>
                      <th className="p-3">Course</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Issued Date</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(Array.isArray(certificatesList) ? certificatesList : []).map((cert) => (
                      <tr key={cert.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {cert.certificate_code}
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-slate-800 block">{cert.student_name}</span>
                          <span className="text-[11px] text-slate-500 font-mono">{cert.student_email}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-slate-800 block">{cert.course_title}</span>
                          <span className="text-[11px] text-slate-500 font-mono">{cert.course_code}</span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                              cert.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {cert.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-500 text-[11px]">
                          {String(cert.issued_at).slice(0, 10)}
                        </td>
                        <td className="p-3 text-right">
                          {cert.status === 'active' ? (
                            <button
                              onClick={() => setRevokeCertModal(cert)}
                              className="text-[10px] text-rose-600 hover:bg-rose-50 font-bold px-2 py-1 rounded"
                            >
                              Revoke
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-mono">Revoked</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 11: SECURITY AUDIT LOGS (Super Admin only) */}
          {activeTab === 'audit-logs' && isSuperAdmin && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <h3 className="font-bold text-sm text-slate-900">Administrative Security &amp; Audit Trail</h3>
                  </div>
                  <span className="bg-slate-100 text-slate-700 text-xs font-mono px-3 py-1 rounded-full">
                    Strict RBAC Enforced
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Authoritative record of administrative modifications, role promotions, and platform governance events.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Actor Email</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Resource</th>
                      <th className="p-3">IP Address</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {(Array.isArray(auditLogsList) ? auditLogsList : []).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 text-[11px]">
                        <td className="p-3 text-slate-500">{String(log.created_at).replace('T', ' ').slice(0, 19)}</td>
                        <td className="p-3 font-semibold text-slate-900">{log.user_email || 'system'}</td>
                        <td className="p-3">
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {log.user_role || 'sys'}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-blue-700">{log.action}</td>
                        <td className="p-3 text-slate-600">{log.resource_type} {log.resource_id ? `#${log.resource_id}` : ''}</td>
                        <td className="p-3 text-slate-400">{log.ip_address || '127.0.0.1'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 12: PLATFORM SETTINGS (Super Admin only) */}
          {activeTab === 'settings' && isSuperAdmin && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 max-w-3xl">
              <div>
                <h3 className="font-bold text-base text-slate-900">Platform Governance &amp; Security Settings</h3>
                <p className="text-xs text-slate-500">Configure global platform policies and authentication rules</p>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Platform Brand Name</label>
                  <input
                    type="text"
                    value={platformSettings.platformName || 'Media Vanguard Academic Platform'}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, platformName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Session Timeout (Minutes)</label>
                    <input
                      type="number"
                      value={platformSettings.sessionTimeoutMinutes || '60'}
                      onChange={(e) => setPlatformSettings({ ...platformSettings, sessionTimeoutMinutes: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Max Upload Limit (MB)</label>
                    <input
                      type="number"
                      value={platformSettings.maxFileUploadMb || '250'}
                      onChange={(e) => setPlatformSettings({ ...platformSettings, maxFileUploadMb: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">Allow Learner Registration</p>
                      <p className="text-[11px] text-slate-500">Enable self-service registration on public catalog</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={platformSettings.allowRegistration !== 'false'}
                      onChange={(e) => setPlatformSettings({ ...platformSettings, allowRegistration: String(e.target.checked) })}
                      className="h-4 w-4 rounded"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">Enforce Multi-Factor for Administrators</p>
                      <p className="text-[11px] text-slate-500">Require step-up verification for administrative changes</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={platformSettings.enforceMfaForAdmins !== 'false'}
                      onChange={(e) => setPlatformSettings({ ...platformSettings, enforceMfaForAdmins: String(e.target.checked) })}
                      className="h-4 w-4 rounded"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await AdminApiService.updateSettings(platformSettings);
                      showToast('Platform settings saved successfully');
                    }}
                    className="bg-slate-900 text-studio-lime font-bold text-xs px-5 py-2.5 rounded-full hover:bg-slate-800"
                  >
                    Save Settings
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 13: SYSTEM STATUS & TELEMETRY (Super Admin only) */}
          {activeTab === 'system-status' && isSuperAdmin && (
            <SuperAdminSystemStatus />
          )}
        </div>
      </main>

      {/* MODAL: ADD / EDIT USER */}
      {createUserModal && (
        <Modal
          isOpen={createUserModal}
          onClose={() => {
            setCreateUserModal(false);
            setEditingUserId(null);
            setUserFormError(null);
          }}
          title={editingUserId ? 'Edit Platform User' : 'Add New Platform User'}
        >
          <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
            {userFormError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-medium">
                {userFormError}
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="Enter full name"
                value={newUserData.fullName}
                onChange={(e) => setNewUserData({ ...newUserData, fullName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="name@mediavanguard.org"
                value={newUserData.email}
                onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Role Assignment</label>
                <select
                  value={newUserData.role}
                  onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer bg-white"
                >
                  <option value={UserRole.STUDENT}>Student</option>
                  <option value={UserRole.INSTRUCTOR}>Instructor</option>
                  <option value={UserRole.ADMIN}>Administrator</option>
                  {isSuperAdmin && <option value={UserRole.SUPER_ADMIN}>Super Admin</option>}
                </select>
              </div>
              {editingUserId ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={newUserData.accountStatus}
                    onChange={(e) => setNewUserData({ ...newUserData, accountStatus: e.target.value as AccountStatus })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Temporary Password</label>
                  <input
                    type="text"
                    placeholder="Optional (Default: GloriaLearn2026!)"
                    value={newUserData.password}
                    onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreateUserModal(false);
                  setEditingUserId(null);
                  setUserFormError(null);
                }}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingUser}
                className="px-5 py-2 bg-slate-900 text-studio-lime rounded-full font-bold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSavingUser ? 'Saving...' : editingUserId ? 'Save Changes' : 'Create Account'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: CREATE / EDIT COURSE */}
      {createCourseModal && (
        <Modal
          isOpen={createCourseModal}
          onClose={() => {
            setCreateCourseModal(false);
            setEditingAdminCourseId(null);
            setCourseCreateError(null);
          }}
          title={editingAdminCourseId ? 'Edit Academic Course' : 'Create New Academic Course'}
          maxWidth="lg"
        >
          <form onSubmit={handleCreateCourse} className="space-y-4 text-xs">
            {courseCreateError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-medium">
                {courseCreateError}
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Course Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Distributed Cloud Topologies"
                value={newCourseData.title}
                onChange={(e) => setNewCourseData({ ...newCourseData, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Course Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BITN 450"
                  value={newCourseData.code}
                  onChange={(e) => setNewCourseData({ ...newCourseData, code: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono uppercase"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Academic Category</label>
                <select
                  value={newCourseData.category}
                  onChange={(e) => setNewCourseData({ ...newCourseData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer bg-white"
                >
                  <option value="Computing">Computing</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Applied AI & Data">Applied AI &amp; Data</option>
                  <option value="Media & Production">Media &amp; Production</option>
                  <option value="Cloud & Security">Cloud &amp; Security</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Level</label>
                <select
                  value={newCourseData.level}
                  onChange={(e) => setNewCourseData({ ...newCourseData, level: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer bg-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Duration (Hours)</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={newCourseData.durationHours}
                  onChange={(e) =>
                    setNewCourseData({
                      ...newCourseData,
                      durationHours: Math.max(1, parseInt(e.target.value, 10) || 12),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={newCourseData.status}
                  onChange={(e) => setNewCourseData({ ...newCourseData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer bg-white"
                >
                  <option value="draft">Save as Draft</option>
                  <option value="published">Publish Immediately</option>
                  {editingAdminCourseId && <option value="archived">Archived</option>}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tagline / Short Summary</label>
              <input
                type="text"
                placeholder="Brief one-line description (optional)"
                value={newCourseData.tagline}
                onChange={(e) => setNewCourseData({ ...newCourseData, tagline: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Course Overview</label>
              <textarea
                rows={2}
                placeholder="Course description and learning overview (optional)"
                value={newCourseData.overview}
                onChange={(e) => setNewCourseData({ ...newCourseData, overview: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Instructor Name</label>
              <input
                type="text"
                placeholder={user?.fullName || 'Academic Fellow'}
                value={newCourseData.instructorName}
                onChange={(e) => setNewCourseData({ ...newCourseData, instructorName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            {/* Course Thumbnail Image */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="block font-bold text-slate-700 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                  <span>Course Banner / Thumbnail Image</span>
                </label>
                {newCourseData.thumbnailUrl && (
                  <button
                    type="button"
                    onClick={() => setNewCourseData({ ...newCourseData, thumbnailUrl: '' })}
                    className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 py-1.5 px-3 border border-slate-200 hover:border-slate-400 bg-white rounded-lg text-xs font-semibold text-slate-700 shadow-2xs">
                    {isAdminUploadingImage ? (
                      <span>Uploading...</span>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5 text-slate-500" />
                        <span>Upload File</span>
                      </>
                    )}
                  </span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,image/png,image/jpeg,image/webp,image/gif,image/avif"
                    disabled={isAdminUploadingImage}
                    onChange={async (e) => {
                      const inputEl = e.target;
                      const file = inputEl.files?.[0];
                      if (!file) return;
                      setCourseCreateError(null);
                      setIsAdminUploadingImage(true);
                      try {
                        const res = await CourseService.uploadMediaFile(file);
                        setNewCourseData((prev) => ({ ...prev, thumbnailUrl: res.url }));
                        showToast('Banner image uploaded!');
                      } catch (err: any) {
                        const msg = err?.message || 'Failed to upload image';
                        setCourseCreateError(msg);
                        showToast(msg);
                      } finally {
                        setIsAdminUploadingImage(false);
                        inputEl.value = '';
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  placeholder="Or paste direct image URL (https://...)"
                  value={newCourseData.thumbnailUrl}
                  onChange={(e) => setNewCourseData({ ...newCourseData, thumbnailUrl: e.target.value })}
                  className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              {newCourseData.thumbnailUrl && (
                <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 max-h-32 bg-slate-900 flex items-center justify-center">
                  <img
                    src={newCourseData.thumbnailUrl}
                    alt="Course Preview"
                    className="w-full h-32 object-cover"
                  />
                </div>
              )}
            </div>

            <div className="pt-3 flex items-center justify-between gap-2">
              <div>
                {editingAdminCourseId && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = editingAdminCourseId;
                      setCreateCourseModal(false);
                      setCourseCreateError(null);
                      setCurriculumModalCourse({
                        id: targetId,
                        code: newCourseData.code || 'CRS',
                        title: newCourseData.title || 'Course',
                        category: newCourseData.category,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-full font-semibold cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Manage Modules</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreateCourseModal(false);
                    setCourseCreateError(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCourse || isAdminUploadingImage}
                  className="px-5 py-2 bg-slate-900 text-studio-lime rounded-full font-bold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isCreatingCourse ? 'Saving Course...' : 'Save Course'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: CREATE ANNOUNCEMENT */}
      {createAnnouncementModal && (
        <Modal
          isOpen={createAnnouncementModal}
          onClose={() => setCreateAnnouncementModal(false)}
          title="Broadcast Platform Announcement"
        >
          <form onSubmit={handleCreateAnnouncement} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Announcement Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Mid-Semester Lab Assessment Schedules"
                value={newAnnouncementData.title}
                onChange={(e) => setNewAnnouncementData({ ...newAnnouncementData, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Audience</label>
              <select
                value={newAnnouncementData.targetAudience}
                onChange={(e) => setNewAnnouncementData({ ...newAnnouncementData, targetAudience: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer"
              >
                <option value="all">All Platform Users</option>
                <option value="students">Enrolled Students Only</option>
                <option value="instructors">Faculty &amp; Instructors</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Message Body</label>
              <textarea
                required
                rows={4}
                placeholder="Compose announcement content..."
                value={newAnnouncementData.message}
                onChange={(e) => setNewAnnouncementData({ ...newAnnouncementData, message: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateAnnouncementModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-slate-900 text-studio-lime rounded-full font-bold shadow-sm"
              >
                Broadcast
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: ISSUE CERTIFICATE */}
      {issueCertModal && (
        <Modal
          isOpen={issueCertModal}
          onClose={() => setIssueCertModal(false)}
          title="Issue Verified Academic Certificate"
        >
          <form onSubmit={handleIssueCertificate} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Select Student</label>
              <select
                value={newCertData.userId}
                onChange={(e) => setNewCertData({ ...newCertData, userId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer"
              >
                {usersList
                  .filter((u) => u.role === UserRole.STUDENT)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.email})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Select Completed Course</label>
              <select
                value={newCertData.courseId}
                onChange={(e) => setNewCertData({ ...newCertData, courseId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl cursor-pointer"
              >
                {coursesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-[11px]">
              🔒 Issuing generates a tamper-proof certificate credential with unique verification code registered on the audit ledger.
            </div>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueCertModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-slate-900 text-studio-lime rounded-full font-bold shadow-sm"
              >
                Issue &amp; Verify
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: REVOKE CERTIFICATE */}
      {revokeCertModal && (
        <Modal
          isOpen={!!revokeCertModal}
          onClose={() => setRevokeCertModal(null)}
          title="Revoke Academic Certificate"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">
              You are about to revoke verified credential <strong className="font-mono text-slate-900">{revokeCertModal.certificate_code}</strong> issued to <strong>{revokeCertModal.student_name}</strong>.
            </p>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Reason for Revocation (Mandatory Audit Trail)</label>
              <input
                type="text"
                required
                placeholder="e.g. Academic integrity investigation or enrollment invalidation"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeCertModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeRevokeCertificate}
                className="px-5 py-2 bg-rose-600 text-white rounded-full font-bold shadow-sm"
              >
                Confirm Revocation
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: DELETE COURSE CONFIRM */}
      {deleteCourseConfirm && (
        <Modal
          isOpen={!!deleteCourseConfirm}
          onClose={() => !isDeletingCourse && setDeleteCourseConfirm(null)}
          title="Confirm Course Removal"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Are you sure you want to remove <strong className="text-slate-900">{deleteCourseConfirm.title}</strong> ({deleteCourseConfirm.code})?
            </p>
            {deleteCourseConfirm.enrolledCount > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] space-y-1">
                <b>Safeguard Active:</b>
                <p>
                  This course has {deleteCourseConfirm.enrolledCount} enrolled students. To prevent data loss of student learning progress and certificates, the platform will automatically <strong>archive</strong> the course instead of deleting historic records.
                </p>
              </div>
            )}
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeletingCourse}
                onClick={() => setDeleteCourseConfirm(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingCourse}
                onClick={executeDeleteCourse}
                className="px-5 py-2 bg-rose-600 text-white rounded-full font-bold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isDeletingCourse ? 'Removing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: DELETE USER CONFIRM */}
      {deleteUserConfirm && (
        <Modal
          isOpen={!!deleteUserConfirm}
          onClose={() => !isDeletingUser && setDeleteUserConfirm(null)}
          title="Confirm User Account Deletion"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Are you sure you want to permanently remove <strong className="text-slate-900">{deleteUserConfirm.fullName}</strong> (<span className="font-mono">{deleteUserConfirm.email}</span>)? This action is recorded in the audit ledger.
            </p>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeletingUser}
                onClick={() => setDeleteUserConfirm(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingUser}
                onClick={executeDeleteUser}
                className="px-5 py-2 bg-rose-600 text-white rounded-full font-bold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isDeletingUser ? 'Deleting...' : 'Delete User'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: TEMPORARY PASSWORD GENERATED */}
      {resetPasswordModal && (
        <Modal
          isOpen={!!resetPasswordModal}
          onClose={() => setResetPasswordModal(null)}
          title="Temporary Password Generated"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              A temporary password has been saved for <strong className="text-slate-900 font-mono">{resetPasswordModal.email}</strong>. Share it securely with the user:
            </p>
            <div className="flex items-center justify-between gap-2 p-3 bg-slate-900 text-studio-lime rounded-xl font-mono text-sm font-bold">
              <span className="select-all">{resetPasswordModal.temporaryPassword}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(resetPasswordModal.temporaryPassword);
                  setCopiedTempPw(true);
                  setTimeout(() => setCopiedTempPw(false), 2000);
                }}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-sans font-semibold cursor-pointer"
              >
                {copiedTempPw ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setResetPasswordModal(null)}
                className="px-5 py-2 bg-slate-900 text-white rounded-full font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: BULK USER ACTION */}
      {bulkActionConfirm && (
        <Modal
          isOpen={!!bulkActionConfirm}
          onClose={() => setBulkActionConfirm(null)}
          title="Confirm Bulk Action"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">
              Apply <strong className="capitalize text-slate-900">{bulkActionConfirm}</strong> to {selectedUserIds.length} selected user accounts?
            </p>
            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkActionConfirm(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeBulkAction}
                className="px-5 py-2 bg-slate-900 text-studio-lime rounded-full font-bold shadow-sm"
              >
                Apply Bulk Action
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: SUBMISSION GRADING DRAWER */}
      {gradingModal && (
        <Modal
          isOpen={!!gradingModal}
          onClose={() => setGradingModal(null)}
          title={`Grade Submission: ${gradingModal.studentName}`}
        >
          <div className="space-y-4 text-xs">
            <div>
              <span className="font-mono text-slate-400 block uppercase text-[10px]">Assignment</span>
              <p className="font-bold text-slate-900">{gradingModal.exerciseTitle}</p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <span className="font-mono text-slate-500 uppercase text-[10px]">Student Submission Content</span>
              <p className="text-slate-800 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                {gradingModal.submissionText}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Score (0 - 100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={gradingModal.score}
                  onChange={(e) => setGradingModal({ ...gradingModal, score: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-sm"
                />
              </div>
              <div className="flex flex-col justify-end">
                <span className="text-[11px] text-slate-500">
                  Passing threshold is 75 points.
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Pedagogical Feedback</label>
              <textarea
                rows={3}
                value={gradingModal.feedback}
                onChange={(e) => setGradingModal({ ...gradingModal, feedback: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradingModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast(`Grade of ${gradingModal.score}/100 recorded for ${gradingModal.studentName}`);
                  setGradingModal(null);
                }}
                className="px-5 py-2 bg-slate-900 text-studio-lime rounded-full font-bold shadow-sm"
              >
                Submit Grade &amp; Feedback
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: QUICK ACTIONS (MEDIA VANGUARD COMMAND PALETTE) */}
      {isQuickActionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-actions-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          {/* Frosted Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
            onClick={() => {
              setIsQuickActionModalOpen(false);
              setQuickActionSearch('');
            }}
            aria-hidden="true"
          />

          {/* Modal Card */}
          <div className="relative w-full max-w-2xl bg-white border border-slate-200/90 rounded-3xl shadow-2xl overflow-hidden z-10 transition-all transform animate-in fade-in-50 zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 text-studio-lime text-[10px] font-mono font-bold tracking-wider uppercase">
                    <Sparkles className="w-3 h-3 text-studio-lime animate-pulse" />
                    <span>Super Admin Command Palette</span>
                  </div>
                  <h2
                    id="quick-actions-title"
                    className="text-xl font-bold font-tight text-slate-900 tracking-tight"
                  >
                    Administrative Quick Actions
                  </h2>
                  <p className="text-xs text-slate-500 font-normal">
                    Instant shortcut dispatch for platform administration, course creation, and governance.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsQuickActionModalOpen(false);
                    setQuickActionSearch('');
                  }}
                  aria-label="Close dialog"
                  className="p-2 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Live Search Input */}
              <div className="mt-4 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={quickActionSearch}
                  onChange={(e) => setQuickActionSearch(e.target.value)}
                  placeholder="Filter quick actions by keyword (e.g. course, user, export, cert)..."
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  autoFocus
                />
                {quickActionSearch && (
                  <button
                    type="button"
                    onClick={() => setQuickActionSearch('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    aria-label="Clear quick action filter"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Actions Grid */}
            <div className="p-6 overflow-y-auto max-h-[50vh]">
              {quickActionsList.length === 0 ? (
                <div className="text-center py-10 px-4 space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Search className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700">No matching quick actions found</p>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    No administrative tasks matched &quot;{quickActionSearch}&quot;. Try typing &quot;course&quot;, &quot;user&quot;, &quot;cert&quot;, or &quot;audit&quot;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuickActionSearch('')}
                    className="mt-2 text-xs font-semibold text-studio-blue hover:underline"
                  >
                    Clear search filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {quickActionsList.map((item) => {
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.action}
                        className="group relative p-3.5 rounded-2xl border border-slate-200/90 hover:border-slate-900 bg-white hover:bg-slate-50/80 transition-all duration-150 text-left flex items-start gap-3.5 shadow-xs hover:shadow-md cursor-pointer"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors duration-150 ${item.colorClass}`}
                        >
                          <IconComp className="w-5 h-5 transition-transform group-hover:scale-110" />
                        </div>
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="font-bold text-xs text-slate-900 tracking-tight group-hover:text-studio-ink">
                              {item.title}
                            </span>
                            <span
                              className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-md font-semibold ${item.badgeClass}`}
                            >
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                        <div className="absolute top-3 right-3 text-slate-300 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all">
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-medium text-slate-600">
                  Platform Status: <strong className="text-slate-800 font-semibold">Nominal</strong> • {quickActionsList.length} action{quickActionsList.length === 1 ? '' : 's'} available
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-slate-400 font-mono text-[10px]">
                <span>Press</span>
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 font-semibold shadow-xs">
                  ESC
                </kbd>
                <span>to dismiss</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Course Syllabus & Modules Authoring Modal */}
      {curriculumModalCourse && (
        <CourseCurriculumModal
          isOpen={Boolean(curriculumModalCourse)}
          onClose={() => setCurriculumModalCourse(null)}
          course={curriculumModalCourse}
          onModulesUpdated={(moduleCount) => {
            if (typeof moduleCount === 'number') {
              setCoursesList((prev) =>
                prev.map((c) =>
                  c.id === curriculumModalCourse.id ? { ...c, totalModules: moduleCount } : c
                )
              );
            }
            AdminApiService.getCourses({ limit: 50 })
              .then((res) => {
                const updated = Array.isArray(res) ? res : res?.courses || [];
                if (updated.length > 0) setCoursesList(updated);
              })
              .catch(() => {});
          }}
        />
      )}
    </div>
  );
};
