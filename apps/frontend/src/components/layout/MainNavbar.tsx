import React, { useState, useContext, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, LayoutDashboard, User } from 'lucide-react';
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
  const navRef = useRef<HTMLElement>(null);
  const inStudentPortal = isStudentPortalContext(user?.role, location.pathname);
  const coursesPath = getCoursesCatalogPath(user?.role, location.pathname);
  const verifyPath = getVerifyCertificatePath(undefined, user?.role, location.pathname);
  const profilePath = getProfilePath(user?.role, location.pathname);
  const dashboardPath = inStudentPortal ? '/student/dashboard' : '/dashboard';

  const userInitials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  const isHomeActive = currentPath === '/';
  const isCoursesActive =
    currentPath.startsWith('/courses') || currentPath.startsWith('/student/courses');
  const isVerifyActive =
    currentPath.startsWith('/verify') || currentPath.startsWith('/student/verify');

  // Close mobile drawer on route change, Escape key, or outside click
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileMenuOpen]);

  return (
    <nav
      ref={navRef}
      className={`w-full flex items-center justify-between gap-2 sm:gap-3 relative z-30 ${className}`}
      aria-label="Main Navigation"
    >
      {/* Brand Logo & Name */}
      <Link to="/" className="studio-logo shrink-0" aria-label="Vanguard Studio home">
        <svg width="22" height="18" viewBox="0 0 22 18" fill="#fff" aria-hidden="true" className="shrink-0">
          <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
        </svg>
        <span className="flex flex-col items-start sm:flex-row sm:items-center sm:gap-1.5 leading-none">
          <span className="font-extrabold tracking-tight">VANGUARD</span>
          <span className="mono text-[8px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 rounded bg-white/20 mt-0.5 sm:mt-0">
            STUDIO
          </span>
        </span>
      </Link>

      {/* Desktop Navigation Links */}
      <div className="studio-links mono hidden lg:flex items-center gap-7 text-white">
        <Link
          to="/"
          className={`transition-opacity hover:opacity-75 ${
            isHomeActive ? 'underline underline-offset-8 font-bold' : ''
          }`}
        >
          Home
        </Link>
        <Link
          to={coursesPath}
          className={`transition-opacity hover:opacity-75 ${
            isCoursesActive ? 'underline underline-offset-8 font-bold text-studio-lime' : ''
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
            isVerifyActive ? 'underline underline-offset-8 font-bold text-studio-lime' : ''
          }`}
        >
          Verify
        </Link>
      </div>

      {/* Auth Actions / User Section */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {isAuthenticated && user ? (
          <>
            {/* Interactive Notifications Bell */}
            <NotificationDropdown
              buttonClassName="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              iconClassName="w-4 h-4 text-white"
              badgeClassName="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-studio-lime ring-2 ring-studio-ink"
            />

            {/* Username & Profile link (compact avatar on mobile, full name on sm+) */}
            <Link
              to={profilePath}
              className="flex items-center space-x-2 p-1 sm:py-1 sm:px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-colors"
              title="View your profile"
              aria-label="View your profile"
            >
              <div className="w-6 h-6 rounded-lg bg-violet-600 text-[11px] font-bold flex items-center justify-center text-white">
                {userInitials}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-white truncate max-w-[140px]">
                {user.fullName}
              </span>
            </Link>

            {/* Dashboard Shortcut (Desktop/Tablet) */}
            <Link
              to={dashboardPath}
              className="studio-btn dark hidden lg:inline-flex text-xs py-1.5 px-3"
            >
              Dashboard
            </Link>

            {/* Logout Button (Desktop/Tablet; mobile uses drawer) */}
            <button
              type="button"
              onClick={() => logout()}
              className="studio-btn dark hidden sm:inline-flex text-xs py-1.5 px-3 items-center space-x-1.5 text-rose-300 hover:text-white"
              title="Log out of your account"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link to="/login" className="studio-btn dark text-[11px] sm:text-xs py-2 px-3 sm:px-3.5">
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
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          className="lg:hidden p-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/10 text-white transition-colors cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div
          className="absolute top-[calc(100%+10px)] left-0 right-0 z-50 bg-[#0b1120]/95 backdrop-blur-xl border border-white/15 rounded-2xl p-4 shadow-2xl lg:hidden text-white space-y-3 max-h-[82vh] overflow-y-auto"
          role="dialog"
          aria-label="Mobile navigation drawer"
        >
          {isAuthenticated && user && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-violet-600 text-xs font-bold flex items-center justify-center text-white shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{user.fullName}</p>
                  <p className="text-[10px] font-mono text-slate-400 truncate uppercase">{user.role}</p>
                </div>
              </div>
              <Link
                to={dashboardPath}
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-studio-lime text-studio-ink text-[11px] font-bold shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Portal</span>
              </Link>
            </div>
          )}

          <div className="space-y-1 font-mono text-xs uppercase tracking-wider">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block py-2.5 px-3 rounded-xl transition-colors ${
                isHomeActive ? 'bg-white/15 text-studio-lime font-bold' : 'hover:bg-white/10 text-slate-200'
              }`}
            >
              Home
            </Link>
            <Link
              to={coursesPath}
              onClick={() => setMobileMenuOpen(false)}
              className={`block py-2.5 px-3 rounded-xl transition-colors ${
                isCoursesActive ? 'bg-white/15 text-studio-lime font-bold' : 'hover:bg-white/10 text-slate-200'
              }`}
            >
              Curriculum
            </Link>
            <a
              href="/#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-xl hover:bg-white/10 text-slate-200 transition-colors"
            >
              About us
            </a>
            <a
              href="/#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-xl hover:bg-white/10 text-slate-200 transition-colors"
            >
              Studio Labs
            </a>
            <Link
              to={verifyPath}
              onClick={() => setMobileMenuOpen(false)}
              className={`block py-2.5 px-3 rounded-xl transition-colors ${
                isVerifyActive ? 'bg-white/15 text-studio-lime font-bold' : 'hover:bg-white/10 text-slate-200'
              }`}
            >
              Verify Credentials
            </Link>
          </div>

          {isAuthenticated && user ? (
            <div className="pt-2.5 border-t border-white/10 flex items-center gap-2">
              <Link
                to={profilePath}
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
              >
                <User className="w-3.5 h-3.5" />
                <span>My Profile</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          ) : (
            <div className="pt-2.5 border-t border-white/10 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-studio-lime text-studio-ink text-xs font-bold"
              >
                Get Started ↗
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

