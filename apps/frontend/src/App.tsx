import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
        title="Media Vanguard"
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

  if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN || user.email === 'dwamena@admin.com') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (user.role === UserRole.INSTRUCTOR) {
    return <Navigate to="/instructor/dashboard" replace />;
  }

  return <Navigate to="/student/dashboard" replace />;
};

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
              <PublicLayout>
                <CoursesPage />
              </PublicLayout>
            }
          />
          <Route
            path="/courses/:id"
            element={
              <PublicLayout>
                <CourseDetailPage />
              </PublicLayout>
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
          <Route path="/verify" element={<CertificateVerifyPage />} />
          <Route path="/verify/:code" element={<CertificateVerifyPage />} />
          <Route
            path="/playground"
            element={
              <PublicLayout>
                <PlaygroundPage />
              </PublicLayout>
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
                <LessonLearningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/courses/:courseId/learn/:lessonId"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
                <LessonLearningPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Dashboard Routes - Strictly partitioned by assigned role */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <StudentDashboardPage />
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
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]}>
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
      </NotificationProvider>
    </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
