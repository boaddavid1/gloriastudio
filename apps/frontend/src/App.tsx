import React, { useState, Component, ErrorInfo, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { UserRole } from '@elearning/shared';
import { PublicLayout } from './components/layout/PublicLayout';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { CourseModulesPage } from './pages/CourseModulesPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { InstructorDashboardPage } from './pages/instructor/InstructorDashboardPage';
import { InstructorMediaStudioPage } from './pages/instructor/InstructorMediaStudioPage';
import { ProfilePage } from './pages/ProfilePage';
import { LessonLearningPage } from './pages/lesson/LessonLearningPage';
import { PlaygroundPage } from './pages/playground/PlaygroundPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { HealthPage } from './pages/HealthPage';
import { CertificateVerifyPage } from './pages/CertificateVerifyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StudioScreenLoader } from './components/ui/StudioLoaders';
import { NotificationProvider } from './context/NotificationContext';
import { NotificationToasts } from './components/notifications/NotificationToasts';
import { NotificationsPage } from './pages/NotificationsPage';

const RoleBasedDashboardRedirect: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <StudioScreenLoader
        title="Vanguard Studio"
        subtitle="Resolving your studio workspace..."
        messages={[
          'Resolving workspace credentials',
          'Connecting to secure studio nodes',
          'Syncing active curriculum sandboxes',
          'Almost ready',
        ]}
      />
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (user.role === UserRole.INSTRUCTOR) {
    return <Navigate to="/instructor/dashboard" replace />;
  }

  return <Navigate to="/student/dashboard" replace />;
};

const StudentPrefixedRoute: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (!isLoading && isAuthenticated && user?.role === UserRole.STUDENT && !location.pathname.startsWith('/student')) {
    return <Navigate to={`/student${location.pathname}${location.search}${location.hash}`} replace />;
  }

  return <>{children}</>;
};

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected workspace error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Vanguard Studio UI error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-tight">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
            <h1 className="text-lg font-extrabold text-slate-900">Workspace Recovery</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Something interrupted rendering this view ({this.state.errorMessage}).
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-full bg-[#0d0d0d] text-[#d4fb52] text-xs font-bold hover:bg-black transition-colors cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href={typeof window !== 'undefined' && window.location.pathname.startsWith('/student') ? '/student/courses' : '/courses'}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                Back to Courses
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const [showFirstVisitLoader, setShowFirstVisitLoader] = useState<boolean>(() => {
    if (typeof window === 'undefined' || process.env.NODE_ENV === 'test') {
      return false;
    }
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has('loader')) return true;
      return !sessionStorage.getItem('gloria_first_visit_seen');
    } catch {
      return false;
    }
  });

  const handleFirstVisitComplete = () => {
    try {
      sessionStorage.setItem('gloria_first_visit_seen', 'true');
    } catch {
      // ignore
    }
    setShowFirstVisitLoader(false);
  };

  return (
    <BrowserRouter>
      {showFirstVisitLoader && (
        <StudioScreenLoader
          isOpen={showFirstVisitLoader}
          durationMs={2800}
          onComplete={handleFirstVisitComplete}
          showDismiss={true}
        />
      )}
      <AuthProvider>
        <NotificationProvider>
          <NotificationToasts />
          <AppErrorBoundary>
          <Routes>
          {/* Public Routes with Shared Layout */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <HomePage />
              </PublicLayout>
            }
          />
          <Route
            path="/courses"
            element={
              <StudentPrefixedRoute>
                <PublicLayout>
                  <CoursesPage />
                </PublicLayout>
              </StudentPrefixedRoute>
            }
          />
          <Route
            path="/courses/:id"
            element={
              <StudentPrefixedRoute>
                <PublicLayout>
                  <CourseDetailPage />
                </PublicLayout>
              </StudentPrefixedRoute>
            }
          />
          <Route
            path="/login"
            element={
              <PublicLayout>
                <LoginPage />
              </PublicLayout>
            }
          />
          <Route
            path="/register"
            element={
              <PublicLayout>
                <RegisterPage />
              </PublicLayout>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicLayout>
                <ForgotPasswordPage />
              </PublicLayout>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicLayout>
                <ResetPasswordPage />
              </PublicLayout>
            }
          />
          {/* System Status Route - Restricted Strictly to Superadmin */}
          <Route
            path="/health"
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                <Navigate to="/admin/dashboard?tab=system-status" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/system-status"
            element={
              <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                <Navigate to="/admin/dashboard?tab=system-status" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/verify"
            element={
              <StudentPrefixedRoute>
                <CertificateVerifyPage />
              </StudentPrefixedRoute>
            }
          />
          <Route
            path="/verify/:code"
            element={
              <StudentPrefixedRoute>
                <CertificateVerifyPage />
              </StudentPrefixedRoute>
            }
          />
          <Route
            path="/playground"
            element={
              <StudentPrefixedRoute>
                <PublicLayout>
                  <PlaygroundPage />
                </PublicLayout>
              </StudentPrefixedRoute>
            }
          />

          {/* Unified /dashboard, /portal, and /instructor Route Aliases */}
          <Route path="/dashboard" element={<RoleBasedDashboardRedirect />} />
          <Route path="/portal" element={<RoleBasedDashboardRedirect />} />
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <Navigate to="/student/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor"
            element={
              <ProtectedRoute allowedRoles={[UserRole.INSTRUCTOR]}>
                <Navigate to="/instructor/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <Navigate to="/admin/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/:courseId/modules"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <CourseModulesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/courses/:courseId/modules"
            element={
              <ProtectedRoute allowedRoles={[UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <CourseModulesPage />
              </ProtectedRoute>
            }
          />

          {/* Learning Workspace Routes (Accessible to active learners and faculty) */}
          <Route
            path="/lesson/:lessonId"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <StudentPrefixedRoute>
                  <LessonLearningPage />
                </StudentPrefixedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/courses/:courseId/learn/:lessonId"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <StudentPrefixedRoute>
                  <LessonLearningPage />
                </StudentPrefixedRoute>
              </ProtectedRoute>
            }
          />

          {/* Protected Student Portal Routes - All student navigation scoped under /student/ */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/courses"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <CoursesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/courses/:id"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <CourseDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/courses/:courseId/learn/:lessonId"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <LessonLearningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/lesson/:lessonId"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <LessonLearningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/playground"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <PlaygroundPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/notifications"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/verify"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <CertificateVerifyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/verify/:code"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <CertificateVerifyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/dashboard"
            element={
              <ProtectedRoute allowedRoles={[UserRole.INSTRUCTOR]}>
                <InstructorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/courses/:courseId/modules"
            element={
              <ProtectedRoute allowedRoles={[UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <CourseModulesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/media-studio"
            element={
              <ProtectedRoute allowedRoles={[UserRole.INSTRUCTOR]}>
                <InstructorMediaStudioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <StudentPrefixedRoute>
                  <NotificationsPage />
                </StudentPrefixedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <StudentPrefixedRoute>
                  <ProfilePage />
                </StudentPrefixedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* 404 Fallback */}
          <Route
            path="*"
            element={
              <PublicLayout>
                <NotFoundPage />
              </PublicLayout>
            }
          />
        </Routes>
        </AppErrorBoundary>
      </NotificationProvider>
    </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
