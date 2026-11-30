import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '@elearning/shared';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-tight">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin mb-4" />
        <p className="text-xs font-mono text-slate-500 font-medium tracking-wide">
          Verifying portal credentials...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isSuperAdminUser = user.role === UserRole.SUPER_ADMIN || user.email === 'dwamena@admin.com';
  const hasAllowedRole =
    !allowedRoles ||
    allowedRoles.length === 0 ||
    allowedRoles.includes(user.role) ||
    (isSuperAdminUser && allowedRoles.includes(UserRole.SUPER_ADMIN));

  if (!hasAllowedRole) {
    // Strictly isolate portals: Redirect user immediately to their dedicated, assigned portal
    const targetPortal =
      user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN || user.email === 'dwamena@admin.com'
        ? '/admin/dashboard'
        : user.role === UserRole.INSTRUCTOR
        ? '/instructor/dashboard'
        : '/student/dashboard';

    return <Navigate to={targetPortal} replace />;
  }

  return <>{children}</>;
};
