import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Plus,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Menu,
  X,
  User,
  GraduationCap,
  Megaphone,
  Sliders,
  Activity,
} from 'lucide-react';
import { UserRole } from '@elearning/shared';
import { useAuth } from '../../context/AuthContext';
import { NotificationDropdown } from '../notifications/NotificationDropdown';

export type AdminTab =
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

interface AdminPortalShellProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  isLoading?: boolean;
  toastMessage?: string | null;
  usersCount?: number;
  coursesCount?: number;
  pendingSubmissionsCount?: number;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  headerRightExtra?: React.ReactNode;
  onOpenQuickActions?: () => void;
  children: React.ReactNode;
}

export const AdminPortalShell: React.FC<AdminPortalShellProps> = ({
  activeTab,
  onSelectTab,
  isLoading = false,
  toastMessage,
  usersCount,
  coursesCount,
  pendingSubmissionsCount,
  searchValue = '',
  onSearchChange,
  searchPlaceholder,
  headerRightExtra,
  onOpenQuickActions,
  children,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN || user?.email === 'dwamena@admin.com';

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const adminName = user?.fullName || 'Super Admin';
  const adminInitials = adminName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'slate' | 'rose';
    superAdminOnly?: boolean;
    pulseDot?: boolean;
  }> = [
    { id: 'overview', label: 'Overview & Metrics', icon: <BarChart3 className="w-4 h-4 text-studio-lime" /> },
    { id: 'users', label: 'User Governance', icon: <Users className="w-4 h-4 text-sky-400" />, badge: usersCount, badgeTone: 'slate' },
    { id: 'courses', label: 'Course Catalog', icon: <BookOpen className="w-4 h-4 text-amber-400" />, badge: coursesCount, badgeTone: 'slate' },
    { id: 'lessons', label: 'Curriculum & Media', icon: <Layers className="w-4 h-4 text-indigo-400" /> },
    { id: 'coding-labs', label: 'Interactive Code Labs', icon: <Code2 className="w-4 h-4 text-emerald-400" /> },
    { id: 'assessments', label: 'Assessments & Grading', icon: <FileText className="w-4 h-4 text-rose-400" />, badge: pendingSubmissionsCount, badgeTone: 'rose' },
    { id: 'enrollments', label: 'Enrollments', icon: <GraduationCap className="w-4 h-4 text-cyan-400" /> },
    { id: 'analytics', label: 'Learning Analytics', icon: <BarChart3 className="w-4 h-4 text-purple-400" /> },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone className="w-4 h-4 text-orange-400" /> },
    { id: 'certificates', label: 'Verified Honors', icon: <Award className="w-4 h-4 text-yellow-400" /> },
    { id: 'system-status', label: 'System Status & Telemetry', icon: <Activity className="w-4 h-4 text-emerald-400" />, superAdminOnly: true, pulseDot: true },
    { id: 'audit-logs', label: 'Security Audit Logs', icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />, superAdminOnly: true },
    { id: 'settings', label: 'Platform Settings', icon: <Sliders className="w-4 h-4 text-slate-400" />, superAdminOnly: true },
  ];

  const mainItems = navItems.filter((item) => !item.superAdminOnly);
  const superAdminItems = navItems.filter((item) => item.superAdminOnly);

  const handleSelect = (tab: AdminTab) => {
    onSelectTab(tab);
    setMobileNavOpen(false);
  };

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
          <div className="flex items-center justify-between">
            <Link to="/" className="dash-logo flex items-center gap-2">
              <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
                <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
              </svg>
              <span className="font-extrabold tracking-tight">VANGUARD STUDIO</span>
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

          <div className="space-y-1 pt-2">
            {mainItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
                onClick={() => handleSelect(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                      item.badgeTone === 'rose'
                        ? 'bg-rose-100 text-rose-700 font-bold'
                        : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}

            {isSuperAdmin && (
              <>
                <div className="pt-2 pb-1 border-t border-slate-200">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3">
                    Super Admin Controls
                  </span>
                </div>

                {superAdminItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                    onClick={() => handleSelect(item.id)}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.pulseDot && <span className="ml-auto w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-1">
          <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-medium text-slate-600">{isSuperAdmin ? 'Super Admin Scope' : 'Admin Scope'}</span>
          </div>
        </div>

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
                searchPlaceholder ||
                (isSuperAdmin
                  ? 'Search admin telemetry, audit trails, system policies...'
                  : 'Search platform records, users, courses...')
              }
              aria-label="Search admin portal"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </div>

          <div className="dash-me relative flex items-center gap-2" ref={profileMenuRef}>
            {headerRightExtra}

            {onOpenQuickActions && (
              <button
                type="button"
                onClick={onOpenQuickActions}
                className="bg-studio-lime text-studio-ink text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 hover:opacity-95 cursor-pointer shadow-xs shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Action</span>
              </button>
            )}

            <NotificationDropdown />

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
                        handleSelect('settings');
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

        <div className="p-4 sm:p-6 space-y-6 flex-1">{children}</div>
      </main>
    </div>
  );
};

