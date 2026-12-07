import React, { useState, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { NotificationDropdown } from '../notifications/NotificationDropdown';
import {
  getCoursesCatalogPath,
  getProfilePath,
  getVerifyCertificatePath,
  isStudentPortalContext,
} from '../../utils/portalPaths';

export interface MainNavbarProps {
  className?: string;
  activePath?: string;
}

export const MainNavbar: React.FC<MainNavbarProps> = ({ className = '', activePath }) => {
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const isAuthenticated = !!auth?.isAuthenticated;
  const logout = auth?.logout || (async () => {});
  const location = useLocation();
  const currentPath = activePath || location.pathname;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const inStudentPortal = isStudentPortalContext(user?.role, location.pathname);
  const coursesPath = getCoursesCatalogPath(user?.role, location.pathname);
  const verifyPath = getVerifyCertificatePath(undefined, user?.role, location.pathname);
  const profilePath = getProfilePath(user?.role, location.pathname);
  const dashboardPath = inStudentPortal ? '/student/dashboard' : '/dashboard';

  return (
    <nav className={`w-full flex items-center justify-between gap-3 relative z-30 ${className}`} aria-label="Main Navigation">
      {/* Brand Logo & Name */}
      <Link to="/" className="studio-logo" aria-label="Vanguard Studio home">
        <svg width="22" height="18" viewBox="0 0 22 18" fill="#fff" aria-hidden="true">
          <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
        </svg>
        <span className="font-extrabold tracking-tight">VANGUARD</span>
        <span className="mono text-[10px] px-1.5 py-0.5 rounded bg-white/20 ml-1">STUDIO</span>
      </Link>

      {/* Navigation Links */}
      <div className="studio-links mono hidden lg:flex items-center gap-7 text-white">
        <Link
          to="/"
          className={`transition-opacity hover:opacity-75 ${
            currentPath === '/' ? 'underline underline-offset-8 font-bold' : ''
          }`}
        >
          Home
        </Link>
        <Link
          to={coursesPath}
          className={`transition-opacity hover:opacity-75 ${
            currentPath.startsWith('/courses') || currentPath.startsWith('/student/courses')
              ? 'underline underline-offset-8 font-bold text-studio-lime'
              : ''
          }`}
        >
          Curriculum
        </Link>
        <a href="/#about" className="transition-opacity hover:opacity-75">
          About us
        </a>
        <a href="/#capabilities" className="transition-opacity hover:opacity-75">
          Studio Labs
        </a>
        <Link
          to={verifyPath}
          className={`transition-opacity hover:opacity-75 ${
            currentPath.startsWith('/verify') || currentPath.startsWith('/student/verify')
              ? 'underline underline-offset-8 font-bold text-studio-lime'
              : ''
          }`}
        >
          Verify
        </Link>
      </div>

      {/* Auth Actions / User Section */}
      <div className="flex items-center gap-2 sm:gap-3">
        {isAuthenticated && user ? (
          <>
            {/* Interactive Notifications Bell */}
            <NotificationDropdown
              buttonClassName="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              iconClassName="w-4 h-4 text-white"
              badgeClassName="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-studio-lime ring-2 ring-studio-ink"
            />

            {/* Username & Profile link */}
            <Link
              to={profilePath}
              className="flex items-center space-x-2 py-1 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-colors"
              title="View your profile"
            >
              <div className="w-6 h-6 rounded-lg bg-violet-600 text-[11px] font-bold flex items-center justify-center text-white">
                {user.fullName
                  ? user.fullName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2)
                  : 'U'}
              </div>
              <span className="text-xs font-semibold text-white truncate max-w-[120px] sm:max-w-[160px]">
                {user.fullName}
              </span>
            </Link>

            {/* Dashboard Shortcut */}
            <Link
              to={dashboardPath}
              className="studio-btn dark hidden md:inline-flex text-xs py-1.5 px-3"
            >
              Dashboard
            </Link>

            {/* Logout Button */}
            <button
              type="button"
              onClick={() => logout()}
              className="studio-btn dark text-xs py-1.5 px-3 flex items-center space-x-1.5 text-rose-300 hover:text-white"
              title="Log out of your account"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="studio-btn dark text-xs py-2 px-3.5">
              Sign in
            </Link>
            <Link to="/register" className="studio-btn buy text-xs py-2 px-3.5 hidden sm:inline-flex">
              Get started <span className="arr">↗</span>
            </Link>
          </div>
        )}

        {/* Mobile menu toggle button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="absolute top-16 left-0 right-0 z-50 bg-slate-900/95 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl lg:hidden text-white space-y-3 font-mono text-xs uppercase tracking-wider">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 px-3 rounded-lg hover:bg-white/10"
          >
            Home
          </Link>
          <Link
            to={coursesPath}
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 px-3 rounded-lg hover:bg-white/10 text-studio-lime font-bold"
          >
            Curriculum
          </Link>
          <a
            href="/#about"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 px-3 rounded-lg hover:bg-white/10"
          >
            About us
          </a>
          <a
            href="/#capabilities"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 px-3 rounded-lg hover:bg-white/10"
          >
            Studio Labs
          </a>
          <Link
            to={verifyPath}
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 px-3 rounded-lg hover:bg-white/10"
          >
            Verify
          </Link>

          {!isAuthenticated && (
            <div className="pt-2 border-t border-white/10 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-lg bg-studio-lime text-studio-ink font-bold"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

