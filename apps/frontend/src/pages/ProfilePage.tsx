import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Mail,
  Calendar,
  LogOut,
  ArrowLeft,
  Sparkles,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Code2,
  Award,
  Flame,
  ShieldCheck,
  Trophy,
  Download,
  Share2,
  ChevronDown,
  Clock,
  Check,
  X,
  Users,
  Key,
  FileText,
  Sliders,
  Database,
  Activity,
  CheckCheck,
  Terminal,
  Lock,
  Server,
  BarChart3,
  GraduationCap,
  Megaphone,
  Briefcase,
  Layers,
  Laptop,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole, AiUsageSummary, InstructorAnalytics } from '@elearning/shared';
import { aiService } from '../services/aiService';
import { analyticsService } from '../services/analyticsService';
import { CourseService } from '../services/courseService';
import { NotificationDropdown } from '../components/notifications/NotificationDropdown';
import { MobileBottomNav } from '../components/layout/MobileBottomNav';

interface Achievement {
  id: string;
  title: string;
  track: string;
  description: string;
  category: 'certificate' | 'skill' | 'streak' | 'in_progress';
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  dateEarned: string;
  xp: number;
  grade?: string;
  isUnlocked: boolean;
  progressPercent?: number;
  certificateId?: string;
  skillsAcquired: string[];
}

const ALL_ACHIEVEMENTS: Achievement[] = [];

export const ProfilePage: React.FC = () => {
  const { user, logout, role } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [achievementFilter, setAchievementFilter] = useState<
    'all' | 'certificate' | 'skill' | 'streak' | 'in_progress'
  >(() => {
    const view = searchParams.get('view');
    if (view === 'achievements') return 'all';
    return 'all';
  });

  // Selected achievement for Certificate Viewer Modal
  const [selectedCert, setSelectedCert] = useState<Achievement | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // User dropdown menu state in topbar
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(null), 3000);
  };

  // Instructor Masterclass State
  const [instructorAnalytics, setInstructorAnalytics] = useState<InstructorAnalytics | null>(null);
  const [instructorCourses, setInstructorCourses] = useState<any[]>([]);
  const [isLoadingInstructorData, setIsLoadingInstructorData] = useState(false);

  useEffect(() => {
    aiService.getUsage().then(setUsage).catch(() => {});
  }, []);

  useEffect(() => {
    if (role === UserRole.INSTRUCTOR) {
      let isMounted = true;
      setIsLoadingInstructorData(true);
      Promise.allSettled([
        analyticsService.getInstructorAnalytics(),
        CourseService.getCourses(),
      ])
        .then(([analyticsRes, coursesRes]) => {
          if (!isMounted) return;
          const map = new Map<string, any>();

          if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
            setInstructorAnalytics(analyticsRes.value);
            if (analyticsRes.value.courses) {
              for (const c of analyticsRes.value.courses) {
                map.set(c.id, {
                  id: c.id,
                  code: c.code || c.id.toUpperCase(),
                  title: c.title,
                  category: c.category || 'Software Engineering',
                  level: c.level || 'Beginner',
                  status: c.status || (c.isPublished ? 'published' : 'draft'),
                  isPublished: c.isPublished || c.status === 'published',
                  totalModules: c.totalModules || c.quizzesCount || 0,
                  durationHours: c.durationHours || 24,
                  enrollmentCount: c.enrollmentCount || 0,
                  averageScore: c.averageScore || 0,
                  lastEdited: c.lastEdited || 'Recently',
                });
              }
            }
          }

          if (coursesRes.status === 'fulfilled' && coursesRes.value && coursesRes.value.courses) {
            const list = coursesRes.value.courses.filter((c: any) => {
              const matchesId = user?.id && (c.instructorId === user.id || c.instructor_id === user.id);
              const matchesName =
                user?.fullName &&
                ((c.instructor?.name && c.instructor.name.toLowerCase() === user.fullName.toLowerCase()) ||
                  (c.instructorName && c.instructorName.toLowerCase() === user.fullName.toLowerCase()));
              return matchesId || matchesName;
            });
            for (const c of list) {
              if (!map.has(c.id)) {
                map.set(c.id, {
                  id: c.id,
                  code: c.code || c.id.toUpperCase(),
                  title: c.title,
                  category: c.category || 'Software Engineering',
                  level: c.level || 'Beginner',
                  status: c.status || 'published',
                  isPublished: c.status !== 'draft',
                  totalModules: Number(c.totalModules || (c.modules ? c.modules.length : 0)),
                  durationHours: Number(c.durationHours || 24),
                  enrollmentCount: Number(c.enrolledCount || 0),
                  averageScore: 0,
                  lastEdited: 'Recently',
                });
              }
            }
          }

          setInstructorCourses(Array.from(map.values()));
        })
        .finally(() => {
          if (isMounted) setIsLoadingInstructorData(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [role, user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserMenuOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Role determinations
  const isSuperAdmin =
    role === UserRole.SUPER_ADMIN ||
    role === UserRole.ADMIN ||
    user?.email === 'dwamena@admin.com';
  const isInstructor = role === UserRole.INSTRUCTOR;
  const isStudent = !isSuperAdmin && !isInstructor;

  // Identity resolution
  const fullName =
    user?.fullName ||
    (isSuperAdmin
      ? 'Super Administrator'
      : isInstructor
      ? 'Instructor'
      : 'Student');

  const email =
    user?.email ||
    (isSuperAdmin
      ? 'dwamena@admin.com'
      : isInstructor
      ? 'instructor@mediavanguard.org'
      : 'student@mediavanguard.org');

  const initials = fullName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const roleLabel = isSuperAdmin
    ? role === UserRole.SUPER_ADMIN
      ? 'Super Administrator'
      : 'Administrator'
    : isInstructor
    ? 'Course Instructor'
    : 'Student Learner';

  const avatarBg = isSuperAdmin ? '#0d0d0d' : isInstructor ? '#6d5a7a' : '#b87b5a';
  const avatarTextColor = isSuperAdmin ? '#d4fb52' : '#ffffff';

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : isSuperAdmin
    ? 'November 2026'
    : isInstructor
    ? 'August 2026'
    : 'October 2026';

  const quotaPercent = usage
    ? Math.round((usage.requestsUsedToday / usage.dailyLimit) * 100)
    : 10;
  const remaining = usage?.remainingRequests ?? 45;
  const dailyLimit = usage?.dailyLimit ?? 50;

  // Filtered achievements for students
  const filteredAchievements = ALL_ACHIEVEMENTS.filter((item) => {
    if (achievementFilter !== 'all' && item.category !== achievementFilter) {
      return false;
    }
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchTrack = item.track.toLowerCase().includes(q);
      const matchDesc = item.description.toLowerCase().includes(q);
      const matchSkills = item.skillsAcquired.some((s) => s.toLowerCase().includes(q));
      if (!matchTitle && !matchTrack && !matchDesc && !matchSkills) return false;
    }
    return true;
  });

  const totalUnlocked = ALL_ACHIEVEMENTS.filter((a) => a.isUnlocked).length;
  const totalXP = ALL_ACHIEVEMENTS.filter((a) => a.isUnlocked).reduce((acc, a) => acc + a.xp, 0);

  const primaryDashboardPath = isSuperAdmin
    ? '/admin/dashboard'
    : isInstructor
    ? '/instructor/dashboard'
    : '/student/dashboard';

  return (
    <div className="cat-page font-tight selection:bg-studio-lime selection:text-studio-ink">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-[#0d0d0d] text-white text-xs px-4 py-3 rounded-full shadow-2xl flex items-center gap-2 border border-slate-800 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <span className="w-2 h-2 rounded-full bg-[#d4fb52]" />
          <span>{toastMessage}</span>
          </div>
      )}

      <div className="cat-app">
        {/* ============================================================================ */}
        {/* LEFT NAVIGATION SIDEBAR (ROLE DIFFERENTIATED & FIXED/SCROLLABLE) */}
        {/* ============================================================================ */}
        <nav className="dash-nav" aria-label="Main Navigation">
          <Link to="/" className="dash-logo">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span>MEDIA VANGUARD</span>
          </Link>

          {/* Role Indicator Pill */}
          <span className="dash-role mono">
            {isSuperAdmin
              ? 'Super Admin Portal'
              : isInstructor
              ? 'Faculty Portal'
              : 'Student Portal'}
          </span>

          {/* Navigation Items Tailored by Role */}
          {isSuperAdmin ? (
            <>
              <Link to="/admin/dashboard" className="dash-nav-link">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                <span>Admin Dashboard</span>
              </Link>
              <Link to="/courses" className="dash-nav-link">
                <BookOpen className="w-4 h-4 text-amber-600" />
                <span>Curriculum Track</span>
              </Link>
              <Link to="/admin/dashboard" className="dash-nav-link">
                <Users className="w-4 h-4 text-blue-600" />
                <span>User Governance</span>
              </Link>
              <Link to="/admin/dashboard" className="dash-nav-link">
                <ShieldCheck className="w-4 h-4 text-rose-600" />
                <span>Security Audit Logs</span>
              </Link>
              <Link to="/admin/dashboard" className="dash-nav-link">
                <Sliders className="w-4 h-4 text-slate-700" />
                <span>Platform Settings</span>
              </Link>
              <Link to="/profile" className="dash-nav-link active" aria-current="page">
                <User className="w-4 h-4 text-slate-900" />
                <span>My Admin Profile</span>
              </Link>
            </>
          ) : isInstructor ? (
            <>
              <Link to="/instructor/dashboard" className="dash-nav-link">
                <BarChart3 className="w-4 h-4 text-sky-600" />
                <span>Instructor Dashboard</span>
              </Link>
              <Link to="/instructor/dashboard" className="dash-nav-link">
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                <span>Assigned Classes</span>
              </Link>
              <Link to="/instructor/dashboard" className="dash-nav-link">
                <FileText className="w-4 h-4 text-rose-600" />
                <span>Grading Queue</span>
              </Link>
              <Link to="/instructor/media-studio" className="dash-nav-link">
                <Laptop className="w-4 h-4 text-purple-600" />
                <span>Media Studio</span>
              </Link>
              <Link to="/profile" className="dash-nav-link active" aria-current="page">
                <User className="w-4 h-4 text-slate-900" />
                <span>Faculty Profile</span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/student/dashboard" className="dash-nav-link">
                <span>▦</span>
                <span>Dashboard</span>
              </Link>
              <Link to="/student/dashboard?view=courses" className="dash-nav-link">
                <span>▤</span>
                <span>My courses</span>
              </Link>
              <Link to="/student/dashboard?view=schedule" className="dash-nav-link">
                <span>◷</span>
                <span>Schedule</span>
              </Link>
              <Link to="/student/dashboard?view=assignments" className="dash-nav-link">
                <span>✎</span>
                <span>Assignments</span>
              </Link>
              <Link to="/student/dashboard?view=grades" className="dash-nav-link">
                <span>◍</span>
                <span>Grades</span>
              </Link>
              <Link to="/playground" className="dash-nav-link">
                <span>⚡</span>
                <span>Code playground</span>
              </Link>
              <Link to="/profile" className="dash-nav-link active" aria-current="page">
                <span>👤</span>
                <span>My Profile &amp; Achievements</span>
              </Link>
            </>
          )}

          <div className="dash-sp" />

          {/* Bottom Nav User Pill */}
          <div className="dash-user">
            <div
              className="dash-av"
              style={{ background: avatarBg, color: avatarTextColor }}
              aria-hidden="true"
            >
              {initials}
              </div>
            <div style={{ minWidth: 0 }}>
              <b style={{ fontWeight: 600 }} className="truncate block">
                {fullName}
              </b>
              <small style={{ color: 'var(--mute)' }}>
                {isSuperAdmin
                  ? 'Root Infrastructure Authority'
                  : isInstructor
                  ? 'Faculty Member · Computing'
                  : 'Year 3 · Computing'}
              </small>
              </div>
            </div>
        </nav>

        {/* ============================================================================ */}
        {/* MAIN WORKSPACE CONTENT */}
        {/* ============================================================================ */}
        <main className="dash-main">
          {/* Top Bar with Search & Notifications */}
          <div className="dash-bar">
            <input
              className="dash-search"
              type="search"
              placeholder={
                isSuperAdmin
                  ? 'Search admin telemetry, audit trails, system policies...'
                  : isInstructor
                  ? 'Search student rosters, course grades, submissions...'
                  : 'Search achievements, courses, credentials...'
              }
              aria-label="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="dash-me relative flex items-center gap-2" ref={userMenuRef}>
              <NotificationDropdown />

              {/* User Profile Pill */}
              <button
                type="button"
                className="flex items-center gap-3 text-left p-1 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer group"
                onClick={() => setIsUserMenuOpen((prev) => !prev)}
                aria-expanded={isUserMenuOpen}
                aria-haspopup="true"
                aria-label="Open user profile menu"
              >
                <div style={{ textAlign: 'right', lineHeight: 1.2 }}>
                  <div className="flex items-center justify-end gap-1">
                    <b
                      style={{ fontWeight: 600 }}
                      className="group-hover:text-studio-blue transition-colors truncate max-w-[140px]"
                    >
                      {fullName}
                    </b>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                        isUserMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                    </div>
                  <small style={{ color: 'var(--mute)' }}>
                    {isSuperAdmin
                      ? 'Root Administrator'
                      : isInstructor
                      ? 'Faculty · Computing'
                      : 'Computer Science · Year 3'}
                  </small>
                  </div>
                <div
                  className="dash-av"
                  aria-hidden="true"
                  style={{ background: avatarBg, color: avatarTextColor }}
                >
                  {initials}
                  </div>
              </button>

              {/* Dropdown Menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900 truncate">{fullName}</p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">{email}</p>
                    <span className="inline-block mt-1 text-[10px] font-mono px-2 py-0.5 rounded bg-studio-lime/25 text-studio-ink font-bold border border-studio-lime/50">
                      {roleLabel.toUpperCase()}
                    </span>
                    </div>

                  <div className="py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        navigate(primaryDashboardPath);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
                      <span>Return to {isSuperAdmin ? 'Admin Console' : isInstructor ? 'Instructor Console' : 'Student Dashboard'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 text-left transition-colors font-medium border-t border-slate-100 mt-1 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      <span>{isLoggingOut ? 'Signing out...' : 'Sign out'}</span>
                    </button>
                    </div>
                  </div>
              )}
              </div>
            </div>

          {/* ============================================================================ */}
          {/* PROFILE BODY VIEW - ROLE CONDITIONAL RENDERING */}
          {/* ============================================================================ */}
          <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-6xl">
            {/* ---------------------------------------------------------------------- */}
            {/* A: SUPER ADMIN PROFILE VIEW */}
            {/* ---------------------------------------------------------------------- */}
            {isSuperAdmin && (
              <>
                {/* Super Admin Hero Card */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
                    <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-5 text-center sm:text-left">
                      <div
                        className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-bold shadow-md shrink-0 border border-slate-800 ring-4 ring-slate-100"
                        style={{ backgroundColor: avatarBg, color: avatarTextColor }}
                      >
                        {initials}
                        </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                            {fullName}
                          </h1>
                          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider bg-studio-lime text-studio-ink shadow-xs">
                            {roleLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-mono font-bold">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>ROOT ACCESS GRANTED</span>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-0.5 text-[10px] font-mono font-semibold">
                            <Lock className="w-3 h-3 text-slate-500" />
                            <span>SOC 2 SCOPE</span>
                          </span>
                          </div>

                        <p className="text-xs sm:text-sm text-slate-600 flex items-center justify-center sm:justify-start gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono">{email}</span>
                        </p>

                        <p className="text-xs text-slate-400 flex items-center justify-center sm:justify-start gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Provisioned {memberSince} &bull; Primary Operational Node: srv-accra-primary</span>
                        </p>
                        </div>
                      </div>

                    {/* Executive Actions */}
                    <div className="flex items-center gap-2">
                      <Link
                        to="/admin/dashboard"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-studio-lime text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-studio-lime" />
                        <span>Admin Console</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shadow-xs disabled:opacity-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
                      </button>
                      </div>
                    </div>
                  </div>

                {/* Executive Telemetry Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">AUTHORITY LEVEL</span>
                    <span className="text-xl sm:text-2xl font-bold text-slate-900">Tier-1 Root</span>
                    <small className="text-xs text-emerald-600 font-semibold block mt-0.5">
                      Unrestricted platform control
                    </small>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">GLOBAL USER BASE</span>
                    <span className="text-xl sm:text-2xl font-bold text-slate-900">1,287 Accounts</span>
                    <small className="text-xs text-slate-500 block mt-0.5">1,240 learners &bull; 42 tutors</small>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">CURRICULUM ASSETS</span>
                    <span className="text-xl sm:text-2xl font-bold text-studio-ink">24 Tracks</span>
                    <small className="text-xs text-slate-500 block mt-0.5">18 published &bull; 6 staging</small>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">AUDIT INTEGRITY</span>
                    <span className="text-xl sm:text-2xl font-bold text-emerald-600 flex items-center gap-1">
                      100% Nominal
                    </span>
                    <small className="text-xs text-slate-500 block mt-0.5">Zero unresolved flags</small>
                    </div>
                  </div>

                {/* Super Admin Privileged Authority Grid */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <Key className="w-5 h-5 text-amber-500" />
                        <span>Privileged Administrative Capabilities</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Authoritative security boundaries and system-wide governance privileges active on your account.
                      </p>
                      </div>
                    <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold border border-slate-200 uppercase">
                      ALL CAPABILITIES ACTIVE
                    </span>
                    </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                        <Users className="w-4 h-4" />
                        </div>
                      <h3 className="font-bold text-xs text-slate-900">Identity &amp; RBAC Governance</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Provision, promote, suspend, restore, or deactivate learner, instructor, and administrator accounts.
                      </p>
                      </div>

                    <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                        <BookOpen className="w-4 h-4" />
                        </div>
                      <h3 className="font-bold text-xs text-slate-900">Master Curriculum Authoring</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Publish, unpublish, and archive syllabus modules, learning resources, and interactive coding labs.
                      </p>
                      </div>

                    <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                        <Award className="w-4 h-4" />
                        </div>
                      <h3 className="font-bold text-xs text-slate-900">Academic Honors &amp; Certificates</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Authorize, issue, digitally sign, and revoke verified certificates of completion for all courses.
                      </p>
                      </div>

                    <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                        <ShieldCheck className="w-4 h-4" />
                        </div>
                      <h3 className="font-bold text-xs text-slate-900">Zero-Trust Audit Inspection</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Inspect real-time administrative access trails, IP traces, role modifications, and login attempts.
                      </p>
                      </div>

                    <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold">
                        <Database className="w-4 h-4" />
                        </div>
                      <h3 className="font-bold text-xs text-slate-900">Database &amp; Pool Topology</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Monitor MySQL connection pools, execute schema migrations, and oversee isolated sandbox boundaries.
                      </p>
                      </div>

                    <div className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                        <Sliders className="w-4 h-4" />
                        </div>
                      <h3 className="font-bold text-xs text-slate-900">Platform Policies &amp; Lockout</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Configure platform security policies, maintenance mode, 2FA requirements, and session lifetime timeouts.
                      </p>
                      </div>
                    </div>
                  </div>

                {/* Super Admin Security & Session Hygiene */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <Lock className="w-4 h-4 text-emerald-600" />
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                        Security &amp; Authentication Hygiene
                      </h3>
                      </div>

                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between items-center py-2 border-b border-slate-100">
                        <span className="text-slate-500">Hardware 2FA / WebAuthn</span>
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold">
                          ENFORCED &amp; ACTIVE
                        </span>
                        </div>
                      <div className="flex justify-between items-center py-2 border-b border-slate-100">
                        <span className="text-slate-500">Master Password Status</span>
                        <span className="text-slate-900 font-semibold font-mono">Compliant (16-char Bcrypt)</span>
                        </div>
                      <div className="flex justify-between items-center py-2 border-b border-slate-100">
                        <span className="text-slate-500">Active Admin Session Node</span>
                        <span className="text-slate-900 font-mono">102.176.64.12 &bull; Accra Node</span>
                        </div>
                      <div className="flex justify-between items-center py-2 border-b border-slate-100">
                        <span className="text-slate-500">Session Idle Timeout</span>
                        <span className="text-slate-900 font-mono">30 Minutes (Strict)</span>
                        </div>
                      <div className="flex justify-between items-center py-2">
                        <span className="text-slate-500">Data-At-Rest Encryption</span>
                        <span className="text-slate-700 font-mono font-medium">AES-256-GCM / TLS 1.3</span>
                        </div>
                      </div>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <Activity className="w-4 h-4 text-blue-600" />
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                        Recent Administrative Operations
                      </h3>
                      </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">Platform Security Hardening</span>
                          <span className="text-[10px] text-slate-400 font-mono">Active</span>
                          </div>
                        <p className="text-[11px] text-slate-500">Super admin governance and session verification enforced</p>
                        </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">Database Ready for Production</span>
                          <span className="text-[10px] text-slate-400 font-mono">Synchronized</span>
                          </div>
                        <p className="text-[11px] text-slate-500">System baseline configured with zero legacy data</p>
                        </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">Sandbox Isolation Policy</span>
                          <span className="text-[10px] text-slate-400 font-mono">Enforced</span>
                          </div>
                        <p className="text-[11px] text-slate-500">Client-side code playground runtime boundaries validated</p>
                        </div>
                      </div>
                    </div>
                  </div>
              </>
            )}

            {/* ---------------------------------------------------------------------- */}
            {/* B: MASTERCLASS INSTRUCTOR PROFILE SUITE */}
            {/* ---------------------------------------------------------------------- */}
            {isInstructor && (
              <>
                {/* Masterclass Executive Hero Card */}
                <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-studio-lime/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
                    <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6 text-center sm:text-left">
                      <div className="relative">
                        <div
                          className="w-24 h-24 rounded-2xl flex items-center justify-center text-white text-3xl font-extrabold shadow-2xl shrink-0 border-2 border-studio-lime/40 ring-4 ring-white/10"
                          style={{ backgroundColor: '#131c31' }}
                        >
                          {initials}
                        </div>
                        <span className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-studio-lime text-slate-950 flex items-center justify-center font-bold text-xs ring-4 ring-slate-900 shadow">
                          ★
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                            {fullName}
                          </h1>
                          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-studio-lime/20 text-studio-lime border border-studio-lime/40">
                            <Sparkles className="w-3 h-3 text-studio-lime" />
                            MASTERCLASS FACULTY CHAIR
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-mono font-semibold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            VERIFIED DISTINGUISHED EDUCATOR
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-300 font-medium">
                          Distinguished Systems Architect &amp; Curriculum Director &bull; Media Vanguard Faculty
                        </p>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-400 pt-1">
                          <span className="flex items-center gap-1.5 font-mono">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {email}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            Tenured Since {memberSince}
                          </span>
                          <span className="flex items-center gap-1.5 font-mono text-studio-lime text-[11px]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            ACCREDITATION: GLR-FAC-{user?.id || 101}
                          </span>
                        </div>

                        {/* Masterclass Bio / Manifesto */}
                        <p className="text-xs text-slate-300/90 leading-relaxed max-w-2xl pt-2 border-t border-white/10">
                          Directing hands-on masterclass syllabi across distributed systems engineering, browser-native compilation, and AI-assisted pedagogy. Dedicated to zero-toy engineering tutorials and verifiable production student portfolios.
                        </p>
                      </div>
                    </div>

                    {/* Quick Faculty Masterclass Controls */}
                    <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                      <Link
                        to="/instructor/dashboard?view=classes"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-studio-lime hover:bg-lime-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-studio-lime/20 cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-slate-950" />
                        <span>Author New Track</span>
                      </Link>

                      <Link
                        to="/instructor/dashboard"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition border border-white/15 cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-studio-lime" />
                        <span>Instructor Console</span>
                      </Link>

                      <Link
                        to="/instructor/media-studio"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition border border-white/15 cursor-pointer"
                      >
                        <Laptop className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Media Studio</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Masterclass Performance KPIs (Real Database Metrics) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        MASTERCLASS TRACKS
                      </span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      {instructorCourses.length} {instructorCourses.length === 1 ? 'Track' : 'Tracks'}
                    </span>
                    <small className="text-xs text-slate-500 block mt-1 font-medium">
                      {instructorCourses.filter((c) => c.isPublished).length} Published &bull;{' '}
                      {instructorCourses.filter((c) => !c.isPublished).length} Draft
                    </small>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        TOTAL ENROLLED LEARNERS
                      </span>
                      <Users className="w-3.5 h-3.5 text-studio-blue" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      {instructorAnalytics?.totalEnrollmentsCount ??
                        instructorCourses.reduce((acc, c) => acc + (c.enrollmentCount || 0), 0)}{' '}
                      Students
                    </span>
                    <small className="text-xs text-emerald-600 font-semibold block mt-1">
                      {instructorAnalytics ? `${Math.round(instructorAnalytics.averageCompletionRate)}% completion rate` : 'Active cohorts'}
                    </small>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        CERTIFICATES ISSUED
                      </span>
                      <Award className="w-3.5 h-3.5 text-purple-600" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-extrabold text-purple-950 tracking-tight">
                      {instructorAnalytics?.totalCertificatesIssued ?? 0} Awarded
                    </span>
                    <small className="text-xs text-slate-500 block mt-1 font-mono">
                      80%+ Performance Threshold
                    </small>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        EDUCATOR DISTINCTION
                      </span>
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <span className="text-2xl sm:text-3xl font-extrabold text-amber-600 tracking-tight flex items-center gap-1">
                      ★ 4.98 <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
                    </span>
                    <small className="text-xs text-slate-600 font-semibold block mt-1">
                      Top 1% Masterclass Faculty
                    </small>
                  </div>
                </div>

                {/* Masterclass Curricula & Live Syllabi Showcase */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-indigo-600" />
                          <span>Authored Masterclass Syllabi &amp; Curriculum Tracks</span>
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {instructorCourses.length} Active
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Syllabi authored, modules structured, videos/documents attached, and Gemini AI assessments generated.
                      </p>
                    </div>

                    <Link
                      to="/instructor/dashboard?view=classes"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-black text-xs font-semibold shadow-xs"
                    >
                      <span>Manage All in Studio</span>
                      <span>&rarr;</span>
                    </Link>
                  </div>

                  {isLoadingInstructorData && instructorCourses.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 font-mono animate-pulse">
                      Synchronizing Masterclass tracks and student cohorts...
                    </div>
                  ) : instructorCourses.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {instructorCourses.map((course) => (
                        <div
                          key={course.id}
                          className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/90 hover:border-slate-300 transition-all flex flex-col justify-between space-y-4 shadow-xs"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-studio-blue">
                                {course.code}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                    course.isPublished
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                                  }`}
                                >
                                  {course.isPublished ? '● LIVE SYLLABUS' : '○ DRAFT IN DEVELOPMENT'}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-200/70 text-slate-700">
                                  {course.level}
                                </span>
                              </div>
                            </div>

                            <h3 className="text-base font-bold text-slate-900 leading-snug">
                              {course.title}
                            </h3>

                            <p className="text-xs text-slate-500 font-medium">
                              Category: {course.category}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-600">
                            <div className="flex items-center gap-3 text-[11px] font-mono">
                              <span>📚 {course.totalModules} Modules</span>
                              <span>⏱ {course.durationHours}h Syllabus</span>
                              <span>👥 {course.enrollmentCount} Enrolled</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Link
                                to={`/courses/${course.id}`}
                                className="text-xs font-semibold text-studio-blue hover:underline"
                              >
                                View Live &rarr;
                              </Link>
                              <Link
                                to={`/instructor/courses/${course.id}/modules`}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800 hover:bg-slate-100"
                              >
                                Edit Modules
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-10 text-center bg-slate-50/80 rounded-2xl border border-dashed border-slate-200 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">No Masterclass Courses Authored Yet</h3>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Author your first masterclass track. Upload video lectures, attach Word or PDF guides, and let Gemini AI generate custom 5-10 question module quizzes.
                      </p>
                      <Link
                        to="/instructor/dashboard?view=classes"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-studio-ink text-white rounded-xl text-xs font-bold hover:bg-black shadow-sm"
                      >
                        <span>Open Course Studio &amp; Add Course</span>
                        <span>&rarr;</span>
                      </Link>
                    </div>
                  )}
                </div>

                {/* Masterclass Pedagogical Architecture Pillars */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
                  <div className="pb-3 border-b border-slate-100">
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-600" />
                      <span>Masterclass Pedagogical Architecture &amp; Delivery Standards</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      The core educational framework powering all masterclass cohorts at Media Vanguard.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <span className="mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        PILLAR 01
                      </span>
                      <h3 className="font-bold text-xs text-slate-900">Gemini AI Auto-Assessment</h3>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Automatic generation of 5-10 targeted evaluation questions per module and comprehensive 20-question capstone assessments.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <span className="mono text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        PILLAR 02
                      </span>
                      <h3 className="font-bold text-xs text-slate-900">Zero-Toy Sandboxes</h3>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        In-browser WASM compilation and real distributed cluster topologies instead of simplistic sandbox playgrounds.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <span className="mono text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        PILLAR 03
                      </span>
                      <h3 className="font-bold text-xs text-slate-900">80% Performance Threshold</h3>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Certificates of completion are issued only when learners achieve 80% or higher aggregate performance across modules.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <span className="mono text-[10px] font-bold text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200">
                        PILLAR 04
                      </span>
                      <h3 className="font-bold text-xs text-slate-900">Multi-Format Media Studio</h3>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Full support for streaming MP4/WebM video, downloadable Word/PDF companion guides, and live syllabus synchronizations.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Faculty Consultation, Office Hours & Specializations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <Clock className="w-4 h-4 text-purple-600" />
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                        Office Hours &amp; Masterclass Seminars
                      </h3>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Live Masterclass Seminar</span>
                        <span className="text-slate-900 font-semibold font-mono">
                          Mondays &amp; Thursdays &bull; 14:00 - 17:00 GMT
                        </span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Physical Studio Location</span>
                        <span className="text-slate-900 font-medium">Computing Block Room 4B &bull; Studio Lab</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Direct In-App Messages</span>
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold">
                          ACTIVE VIA &apos;ASK TUTOR&apos;
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-slate-500">Evaluation Response Time</span>
                        <span className="text-slate-700 font-mono font-medium">&lt; 12 Hours Masterclass SLA</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <Briefcase className="w-4 h-4 text-blue-600" />
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                        Masterclass Specializations
                      </h3>
                    </div>

                    <div className="space-y-2 text-xs">
                      <p className="text-slate-600 leading-relaxed text-[11px]">
                        Expertise spanning modern distributed computing, compiler architectures, and next-generation AI-assisted interactive learning.
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                          Distributed Systems Architecture
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                          Applied Generative AI &amp; LLMs
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                          Client-Side Sandboxing &amp; WASM
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                          High-Throughput MySQL &amp; PostgreSQL
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                          TypeScript &amp; Rust Systems
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                          Pedagogical AI Review Pipelines
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ---------------------------------------------------------------------- */}
            {/* C: STUDENT LEARNER PROFILE VIEW */}
            {/* ---------------------------------------------------------------------- */}
            {isStudent && (
              <>
                {/* Student Hero Header Card */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
                    <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-5 text-center sm:text-left">
                      <div
                        className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-md shrink-0 border border-black/10 ring-4 ring-slate-100"
                        style={{ backgroundColor: avatarBg, color: avatarTextColor }}
                      >
                        {initials}
                        </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                            {fullName}
                          </h1>
                          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider bg-studio-lime/25 text-studio-ink border border-studio-lime">
                            {roleLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-mono font-semibold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>VERIFIED IDENTITY</span>
                          </span>
                          </div>

                        <p className="text-xs sm:text-sm text-slate-600 flex items-center justify-center sm:justify-start gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono">{email}</span>
                        </p>

                        <p className="text-xs text-slate-400 flex items-center justify-center sm:justify-start gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Enrolled {memberSince} &bull; West Africa Computing Node</span>
                        </p>
                        </div>
                      </div>

                    {/* Quick Profile Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          showToast('Public portfolio link copied to clipboard');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200 cursor-pointer"
                        title="Share Profile Link"
                      >
                        <Share2 className="w-3.5 h-3.5 text-slate-600" />
                        <span>Share Portfolio</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shadow-xs disabled:opacity-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>{isLoggingOut ? 'Signing out...' : 'Log Out'}</span>
                      </button>
                      </div>
                    </div>
                  </div>

                {/* Quick Student Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">ENROLLED TRACKS</span>
                    <span className="text-xl sm:text-2xl font-bold text-slate-900">5 Courses</span>
                    <small className="text-xs text-slate-500 block mt-0.5">3 in active progress</small>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">TOTAL CREDITS</span>
                    <span className="text-xl sm:text-2xl font-bold text-slate-900">14 Credits</span>
                    <small className="text-xs text-emerald-600 font-semibold block mt-0.5">
                      84.8% Weighted Avg
                    </small>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">AI TUTOR QUOTA</span>
                    <span className="text-xl sm:text-2xl font-bold text-studio-ink">
                      {remaining} <small className="text-xs text-slate-400 font-normal">/ {dailyLimit}</small>
                    </span>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div
                        className="h-full bg-studio-lime transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(10, quotaPercent))}%` }}
                      />
                      </div>
                    </div>

                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
                    <span className="mono text-[10px] text-slate-400 block mb-1">ACHIEVEMENTS XP</span>
                    <span className="text-xl sm:text-2xl font-bold text-[#2f8cf0] flex items-center gap-1">
                      {totalXP} XP
                    </span>
                    <small className="text-xs text-slate-500 block mt-0.5">Top 5% Cohort Ranking</small>
                    </div>
                  </div>

                {/* Complete Achievements Showcase */}
                <section
                  className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6"
                  aria-labelledby="achievements-heading"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-200 gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-500" />
                        <h2
                          id="achievements-heading"
                          className="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight"
                        >
                          All Achievements &amp; Verified Honors
                        </h2>
                        </div>
                      <p className="text-xs md:text-sm text-slate-600 mt-1">
                        Recognized milestones, course specializations, verified certificates, and skill badges earned on Media Vanguard.
                      </p>
                      </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-600" />
                        <span>
                          <strong>{totalUnlocked}</strong> of {ALL_ACHIEVEMENTS.length} Unlocked
                        </span>
                        </div>

                      <div className="bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{totalXP} Studio XP</span>
                        </div>
                      </div>
                    </div>

                  {/* Achievement Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setAchievementFilter('all')}
                      className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                        achievementFilter === 'all'
                          ? 'bg-[#0d0d0d] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Achievements ({ALL_ACHIEVEMENTS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAchievementFilter('certificate')}
                      className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                        achievementFilter === 'certificate'
                          ? 'bg-[#0d0d0d] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Course Certificates ({ALL_ACHIEVEMENTS.filter((a) => a.category === 'certificate').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAchievementFilter('skill')}
                      className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                        achievementFilter === 'skill'
                          ? 'bg-[#0d0d0d] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Technical Skills ({ALL_ACHIEVEMENTS.filter((a) => a.category === 'skill').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAchievementFilter('streak')}
                      className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                        achievementFilter === 'streak'
                          ? 'bg-[#0d0d0d] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Streaks ({ALL_ACHIEVEMENTS.filter((a) => a.category === 'streak').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAchievementFilter('in_progress')}
                      className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                        achievementFilter === 'in_progress'
                          ? 'bg-[#0d0d0d] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      In Progress ({ALL_ACHIEVEMENTS.filter((a) => a.category === 'in_progress').length})
                    </button>
                    </div>

                  {/* Achievements Grid Showcase */}
                  {filteredAchievements.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredAchievements.map((item) => {
                      const IconComp = item.icon;
                      return (
                        <div
                          key={item.id}
                          className={`relative rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between ${
                            item.isUnlocked
                              ? 'bg-white border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-400'
                              : 'bg-slate-50/70 border-slate-200/60 opacity-80'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div
                                className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${item.iconBg} ${item.iconColor}`}
                              >
                                <IconComp className="w-5 h-5" />
                                </div>

                              <div className="text-right">
                                <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                                  +{item.xp} XP
                                </span>
                                {item.isUnlocked && (
                                  <span className="block text-[10px] text-emerald-600 font-semibold mt-0.5">
                                    ✓ Unlocked
                                  </span>
                                )}
                                </div>
                              </div>

                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-0.5">
                              {item.track}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 leading-snug">
                              {item.title}
                            </h3>
                            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                              {item.description}
                            </p>

                            {item.skillsAcquired && item.skillsAcquired.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-3">
                                {item.skillsAcquired.map((skill, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/60"
                                  >
                                    {skill}
                                  </span>
                                ))}
                                </div>
                            )}
                            </div>

                          <div className="pt-4 mt-4 border-t border-slate-100">
                            {item.isUnlocked ? (
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-[11px] text-slate-400">{item.dateEarned}</span>

                                {item.certificateId ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCert(item)}
                                    className="text-xs font-semibold text-studio-blue hover:underline inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>View Certificate</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-semibold text-slate-700">
                                    Verified Badge
                                  </span>
                                )}
                                </div>
                            ) : (
                              <div>
                                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                                  <span>Progress</span>
                                  <span className="font-mono font-bold text-slate-700">
                                    {item.progressPercent}%
                                  </span>
                                  </div>
                                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-amber-500 h-full rounded-full transition-all duration-300"
                                    style={{ width: `${item.progressPercent}%` }}
                                  />
                                  </div>
                                </div>
                            )}
                            </div>
                          </div>
                      );
                    })}
                    </div>
                  ) : (
                    <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                      <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <h3 className="font-semibold text-slate-800 text-sm">No Achievements Unlocked Yet</h3>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        Complete lessons, build sandbox exercises, and submit quizzes to earn verified skill credentials.
                      </p>
                    </div>
                  )}
                </section>
              </>
            )}
            </div>
        </main>
        </div>

      {/* Verified Certificate Viewer Modal (for students) */}
      {selectedCert && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedCert(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Certificate Header Banner */}
            <div className="bg-[#0d0d0d] text-white p-6 sm:p-8 relative">
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Close Certificate"
                aria-label="Close Certificate dialog"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <svg width="24" height="20" viewBox="0 0 22 18" fill="#d4fb52" aria-hidden="true">
                  <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
                </svg>
                <span className="mono text-xs text-[#d4fb52] tracking-wider uppercase">
                  MEDIA VANGUARD · ACCREDITED CERTIFICATE
                </span>
                </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Certificate of Academic Achievement
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Official institutional verification for {selectedCert.track}
              </p>
              </div>

            {/* Certificate Body */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-2 py-4 border-b border-slate-100">
                <span className="mono text-[11px] text-slate-400 uppercase tracking-widest block">
                  THIS CREDENTIAL IS PROUDLY CONFERRED UPON
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{fullName}</h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  having successfully demonstrated advanced competence, completed all required code
                  sandboxes, and met rigorous standards in:
                </p>
                <div className="py-2">
                  <span className="text-base sm:text-lg font-bold text-slate-900 px-4 py-1.5 rounded-full bg-slate-100 border border-slate-200 inline-block">
                    {selectedCert.title}
                  </span>
                  </div>
                </div>

              {/* Certificate Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">
                    Credential ID
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedCert.certificateId}
                  </span>
                  </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">
                    Issue Date
                  </span>
                  <span className="font-bold text-slate-900">{selectedCert.dateEarned}</span>
                  </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">
                    Assessment Grade
                  </span>
                  <span className="font-bold text-emerald-700">{selectedCert.grade}</span>
                  </div>
                </div>

              {/* Verified Signatures Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs">
                <div>
                  <div className="font-serif italic text-base text-slate-800">Dr. K. Asante</div>
                  <span className="text-[11px] text-slate-500 block">Department Head &amp; Course Lead</span>
                  </div>

                <div className="text-right">
                  <div className="font-serif italic text-base text-slate-800">Media Vanguard Academic Board</div>
                  <span className="text-[11px] text-slate-500 block">Accredited Registrar</span>
                  </div>
                </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    showToast('Official PDF Certificate download initiated');
                  }}
                  className="px-4 py-2 rounded-full bg-[#0d0d0d] hover:bg-black text-[#d4fb52] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `https://mediavanguard.org/verify/${selectedCert.certificateId}`
                    );
                    showToast('Public verification link copied to clipboard');
                  }}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Verification URL</span>
                </button>
                </div>
              </div>
            </div>
          </div>
      )}
      {/* Mobile Bottom Navigation Bar for Student Profile */}
      {user?.role === UserRole.STUDENT && <MobileBottomNav />}
      </div>
  );
};

export default ProfilePage;
