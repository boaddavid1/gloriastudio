import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Code2,
  Sparkles,
  User,
  LogOut,
  ChevronDown,
  Award,
  CheckCircle2,
  Trophy,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { EnrollmentService, UserEnrollment } from '../../services/enrollmentService';
import { certificateService } from '../../services/certificateService';
import { analyticsService } from '../../services/analyticsService';
import { Certificate, StudentAnalytics, UserRole } from '@elearning/shared';
import { CourseService } from '../../services/courseService';
import { CertificateModal } from '../../components/certificate/CertificateModal';
import { StudentAiTutorDrawer } from '../../components/ai/StudentAiTutorDrawer';
import { NotificationDropdown } from '../../components/notifications/NotificationDropdown';
import { MobileBottomNav } from '../../components/layout/MobileBottomNav';

export const StudentDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Redirect non-student users strictly to their assigned dashboard
  useEffect(() => {
    if (user && user.role !== UserRole.STUDENT) {
      if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN || user.email === 'dwamena@admin.com') {
        navigate('/admin/dashboard', { replace: true });
      } else if (user.role === UserRole.INSTRUCTOR) {
        navigate('/instructor/dashboard', { replace: true });
      }
    }
  }, [user, navigate]);

  // User profile dropdown menu state
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Real Database-Backed Analytics & Certificates State
  const [realAnalytics, setRealAnalytics] = useState<StudentAnalytics | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [certsLoaded, setCertsLoaded] = useState(false);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [claimingCourseId, setClaimingCourseId] = useState<string | null>(null);
  const autoClaimedCourseRef = useRef<string | null>(null);

  // Active navigation view state synced with query parameter (Restores on page refresh)
  const initialView =
    (searchParams.get('view') as 'dashboard' | 'courses' | 'schedule' | 'assignments' | 'grades' | 'certificates' | null) ||
    'dashboard';
  const [activeView, setActiveViewState] = useState<'dashboard' | 'courses' | 'schedule' | 'assignments' | 'grades' | 'certificates'>(
    initialView && ['dashboard', 'courses', 'schedule', 'assignments', 'grades', 'certificates'].includes(initialView) ? initialView : 'dashboard'
  );

  const setActiveView = (view: 'dashboard' | 'courses' | 'schedule' | 'assignments' | 'grades' | 'certificates') => {
    setActiveViewState(view);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('view', view);
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const view = searchParams.get('view') as any;
    if (view && ['dashboard', 'courses', 'schedule', 'assignments', 'grades', 'certificates'].includes(view) && view !== activeView) {
      setActiveViewState(view);
    }
  }, [searchParams]);
  const [courseFilter, setCourseFilter] = useState<'all' | 'prog' | 'done'>('all');
  const [selectedCourseIdx, setSelectedCourseIdx] = useState(0);
  const [activeDay, setActiveDay] = useState('Mon');
  const [assignmentFilter, setAssignmentFilter] = useState<'todo' | 'sub' | 'graded'>('todo');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDayHours, setSelectedDayHours] = useState<{ day: string; hours: number } | null>({ day: 'Thu', hours: 4 });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [modalFeature, setModalFeature] = useState<{ title: string; desc: string } | null>(null);

  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const [enrollments, setEnrollments] = useState<UserEnrollment[]>([]);

  // Task checklist state (with strike-through & counter)
  const [tasks, setTasks] = useState<Array<{ id: string; title: string; course: string; done: boolean }>>([]);

  // Assignments interactive state
  const [assignments, setAssignments] = useState<Array<{ id: number; title: string; course: string; due: string; status: string; grade: string | null }>>([]);

  useEffect(() => {
    let mounted = true;
    EnrollmentService.getMyEnrollments()
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setEnrollments(data);
        }
      })
      .catch(() => {});

    analyticsService.getStudentAnalytics()
      .then((data) => {
        if (mounted && data) {
          setRealAnalytics(data);
        }
      })
      .catch(() => {});

    certificateService.getMyCertificates()
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setCertificates(data.filter((c): c is Certificate => Boolean(c && c.certificateCode)));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) {
          setCertsLoaded(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleClaimCertificate = async (courseId: string) => {
    try {
      setClaimingCourseId(courseId);
      const cert = await certificateService.claimCertificate(courseId);
      if (!cert || !cert.certificateCode) {
        throw new Error('Certificate data could not be loaded. Please refresh and try again.');
      }
      setCertificates((prev) => [cert, ...prev.filter((c) => c && c.courseId !== courseId)]);
      setSelectedCert(cert);
      setIsCertModalOpen(true);
      triggerToast('Congratulations! Certificate of Completion awarded.');
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      triggerToast(apiErr.message || 'Criteria not yet satisfied. Complete all lessons and quizzes.');
    } finally {
      setClaimingCourseId(null);
    }
  };

  const handleViewCertificate = (cert: Certificate) => {
    if (!cert) return;
    setSelectedCert(cert);
    setIsCertModalOpen(true);
  };

  // Automatically claim or open the course certificate when navigated here right after passing a quiz
  useEffect(() => {
    if (activeView !== 'certificates' || !certsLoaded) return;
    const targetCourseId = searchParams.get('courseId');
    const shouldClaim = searchParams.get('claim') === '1';
    if (!targetCourseId || !shouldClaim) return;
    if (autoClaimedCourseRef.current === targetCourseId) return;

    autoClaimedCourseRef.current = targetCourseId;
    const existingCert = certificates.find((c) => c && c.courseId === targetCourseId);

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('view', 'certificates');
        next.delete('claim');
        return next;
      },
      { replace: true }
    );

    if (existingCert) {
      handleViewCertificate(existingCert);
    } else {
      void handleClaimCertificate(targetCourseId);
    }
  }, [activeView, certsLoaded, searchParams, certificates, setSearchParams]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const learnerName = user?.fullName || 'Amara Okafor';
  const firstName = learnerName.split(' ')[0] || 'Learner';
  const initials = learnerName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const [platformCourses, setPlatformCourses] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    CourseService.getCourses()
      .then((res) => {
        if (mounted && res.courses && res.courses.length > 0) {
          setPlatformCourses(res.courses);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Student Courses Catalog (Derived from actual enrollments or live platform courses)
  const defaultEnrollments: UserEnrollment[] = platformCourses.length > 0
    ? platformCourses.map((c, i) => ({
        id: i + 1,
        userId: user?.id || 1,
        courseId: c.id,
        courseTitle: c.title,
        courseCode: c.code,
        instructorName: c.instructor?.name || c.instructorName || 'Platform Instructor',
        status: 'active',
        progressPercent: 0,
        enrolledAt: new Date().toISOString(),
      })) as any
    : [
        {
          id: 1,
          userId: 1,
          courseId: 'swe-301',
          courseTitle: 'Full-Stack Distributed Systems Engineering',
          status: 'active',
          progressPercent: 0,
          enrolledAt: new Date().toISOString(),
        },
      ];
  const effectiveEnrollments = enrollments.length > 0 ? enrollments : defaultEnrollments;

  const coursesData: Array<{
    id?: string;
    title: string;
    code: string;
    instructor: string;
    progress: number;
    isCompleted: boolean;
    icon: string;
    color: string;
    filterTag: string;
    modules: Array<{ name: string; done: boolean }>;
  }> = effectiveEnrollments.map((e) => {
    const resolvedTitle = e.title || e.courseTitle || e.courseId || 'Untitled Course';
    const resolvedProgress = Number(e.progressPercentage ?? e.progressPercent ?? 0);
    const completedFlag = resolvedProgress >= 100 || e.status === 'completed';
    return {
      id: e.courseId,
      title: resolvedTitle,
      code: e.courseCode || 'CRS',
      instructor: e.instructorName || 'Faculty Instructor',
      progress: resolvedProgress,
      isCompleted: completedFlag,
      icon: '◔',
      color: '#d9edff',
      filterTag: completedFlag ? 'done' : 'prog',
      modules: [],
    };
  });

  const filteredCourses = coursesData.filter((c) => {
    const matchesFilter = courseFilter === 'all' || c.filterTag === courseFilter;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !q ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.code || '').toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  const selectedCourse = coursesData[selectedCourseIdx] || coursesData[0];

  // Daily Study Hours Chart Data
  const studyHours = [
    { day: 'Mon', hours: 0.0 },
    { day: 'Tue', hours: 0.0 },
    { day: 'Wed', hours: 0.0 },
    { day: 'Thu', hours: 0.0 },
    { day: 'Fri', hours: 0.0 },
    { day: 'Sat', hours: 0.0 },
    { day: 'Sun', hours: 0.0 },
  ];

  // Schedule Timeline Data (starts clean in production)
  const scheduleData: Record<string, Array<{ time: string; title: string; location: string; type: string }>> = {
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
  };

  // Grades Breakdown (starts clean in production)
  const gradesData: Array<{ course: string; code: string; credits: number; score: number; grade: string }> = [];

  const totalCredits = gradesData.reduce((acc, g) => acc + g.credits, 0);
  const weightedScore = totalCredits > 0
    ? (gradesData.reduce((acc, g) => acc + g.credits * g.score, 0) / totalCredits).toFixed(1)
    : '0.0';

  const pendingTaskCount = tasks.filter((t) => !t.done).length;

  return (
    <div className="dash-app font-tight selection:bg-studio-lime selection:text-studio-ink">
      {/* Left Navigation Sidebar */}
      <nav className="dash-nav" aria-label="Main">
        <Link to="/student/dashboard" className="dash-logo">
          <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
            <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
          </svg>
          <span>VANGUARD STUDIO</span>
        </Link>
        <span className="dash-role mono">Student Portal</span>

        <button
          type="button"
          data-v="dashboard"
          aria-current={activeView === 'dashboard' ? 'page' : undefined}
          onClick={() => setActiveView('dashboard')}
        >
          <span>▦</span>
          <span>Dashboard</span>
        </button>
        <button
          type="button"
          data-v="courses"
          aria-current={activeView === 'courses' ? 'page' : undefined}
          onClick={() => setActiveView('courses')}
        >
          <span>▤</span>
          <span>My courses</span>
        </button>
        <button
          type="button"
          data-v="schedule"
          aria-current={activeView === 'schedule' ? 'page' : undefined}
          onClick={() => setActiveView('schedule')}
        >
          <span>◷</span>
          <span>Schedule</span>
        </button>
        <button
          type="button"
          data-v="assignments"
          aria-current={activeView === 'assignments' ? 'page' : undefined}
          onClick={() => setActiveView('assignments')}
        >
          <span>✎</span>
          <span>Assignments</span>
        </button>
        <button
          type="button"
          data-v="grades"
          aria-current={activeView === 'grades' ? 'page' : undefined}
          onClick={() => setActiveView('grades')}
        >
          <span>◍</span>
          <span>Grades</span>
        </button>
        <button
          type="button"
          data-v="certificates"
          aria-current={activeView === 'certificates' ? 'page' : undefined}
          onClick={() => setActiveView('certificates')}
        >
          <span>★</span>
          <span>Certificates</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/student/profile')}
        >
          <span>👤</span>
          <span>My Profile &amp; Achievements</span>
        </button>

        <div className="dash-sp"></div>

        {/* Studio Workspace Tools */}
        <div className="px-2 py-1 space-y-1">
          <button
            type="button"
            className="w-full text-xs text-left px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100 flex items-center justify-between cursor-pointer"
            onClick={() => navigate('/student/playground')}
          >
            <span className="flex items-center gap-2">
              <Code2 className="w-3.5 h-3.5 text-studio-blue" />
              <span>Code Playground</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-600 font-semibold">Live</span>
          </button>
          <button
            type="button"
            className="w-full text-xs text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-violet-50 hover:text-violet-900 flex items-center justify-between transition-colors cursor-pointer"
            onClick={() => {
              setIsTutorOpen(true);
              setModalFeature({
                title: 'AI Learning Tutor',
                desc: 'Pedagogical guidance, code explanations, and interactive hints tailored to your current course.',
              });
            }}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" />
              <span className="font-medium">Vanguard Studio AI Tutor</span>
            </span>
            <span className="text-[10px] font-mono text-violet-600 font-semibold bg-violet-100 px-1.5 py-0.5 rounded">
              Active
            </span>
          </button>
        </div>

        {/* Platform Notice Callout */}
        <div className="dash-up lime">
          <b>Learning Portal</b>
          Track your course modules, submit assignments, and review grades.
        </div>

        <div className="dash-sp" />

        {/* Bottom Nav User Pill */}
        <div className="dash-user">
          <div
            className="dash-av"
            style={{ background: '#b87b5a', color: '#ffffff' }}
            aria-hidden="true"
          >
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <b style={{ fontWeight: 600 }} className="truncate block">
              {learnerName}
            </b>
            <small style={{ color: 'var(--mute)' }}>
              Year 3 · Computing
            </small>
          </div>
        </div>
      </nav>

      {/* Main Workspace View */}
      <main className="dash-main">
        {/* Top Bar with Search & Profile */}
        <div className="dash-bar">
          <input
            className="dash-search"
            type="search"
            placeholder="Search achievements, courses, credentials..."
            aria-label="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div className="dash-me relative flex items-center gap-2" ref={userMenuRef}>
            <NotificationDropdown />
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
                  <b style={{ fontWeight: 600 }} className="group-hover:text-studio-blue transition-colors truncate max-w-[140px]">{learnerName}</b>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </div>
                <small style={{ color: 'var(--mute)' }}>Computer Science &bull; Year 3</small>
              </div>
              <div className="dash-av" aria-hidden="true" style={{ background: '#b87b5a', color: '#ffffff' }}>
                {initials}
              </div>
            </button>

            {/* Dropdown Menu (Profile & Logout) */}
            {isUserMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{learnerName}</p>
                  <p className="text-[11px] text-slate-500 font-mono truncate">{user?.email || 'student@vanguardstudio.org'}</p>
                  <span className="inline-block mt-1 text-[10px] font-mono px-2 py-0.5 rounded bg-studio-lime/25 text-studio-ink font-bold border border-studio-lime/50">
                    STUDENT LEARNER
                  </span>
                </div>

                <div className="py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      navigate('/student/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>My Profile &amp; Achievements</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setIsUserMenuOpen(false);
                      await logout();
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 text-left transition-colors font-medium border-t border-slate-100 mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-500" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ====================================================================
         * VIEW 1: DASHBOARD OVERVIEW
         * ==================================================================== */}
        {activeView === 'dashboard' && (
          <div className="space-y-4">
            {/* Hero Banner */}
            <section className="dash-hero">
              <div>
                <h1>
                  Welcome back, {firstName}. <span>{coursesData.length > 0 ? 'Keep your streak going.' : 'Your learning journey starts here.'}</span>
                </h1>
                <p>
                  {coursesData.length > 0
                    ? `You have ${coursesData.length} active enrolled ${coursesData.length === 1 ? 'course' : 'courses'}. Finish a lesson today to maintain your learning streak.`
                    : 'Explore available courses and enroll to build verified skills.'}
                </p>
              </div>

              {/* Continue Learning Spotlight Card */}
              {coursesData.length > 0 ? (
                <div className="dash-cont">
                  <small className="font-mono text-slate-500 uppercase">
                    {coursesData[0].isCompleted ? 'Completed' : 'Continue Learning'}
                  </small>
                  <h3>{coursesData[0].title}</h3>
                  <div className="dash-pb">
                    <i style={{ width: `${coursesData[0].progress}%` }}></i>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 mt-2">
                    <span>{coursesData[0].progress}% complete</span>
                    <span className={coursesData[0].isCompleted ? 'text-emerald-700 font-semibold' : ''}>
                      {coursesData[0].isCompleted ? 'Completed' : 'Active track'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="dash-btn"
                    onClick={() =>
                      coursesData[0]?.id
                        ? navigate(`/student/courses/${coursesData[0].id}`)
                        : setActiveView('courses')
                    }
                  >
                    {coursesData[0].isCompleted ? (
                      <>
                        Completed <i>✓</i>
                      </>
                    ) : (
                      <>
                        Resume lesson <i>↗</i>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="dash-cont">
                  <small className="font-mono text-slate-500 uppercase">Course Catalogue</small>
                  <h3>Explore Courses</h3>
                  <p className="text-xs text-slate-600 mt-1 mb-3">
                    Discover interactive courses and expand your capabilities.
                  </p>
                  <button
                    type="button"
                    className="dash-btn"
                    onClick={() => setActiveView('courses')}
                  >
                    View My Courses <i>↗</i>
                  </button>
                </div>
              )}
            </section>

            {/* 4 Stats Cards */}
            <section className="dash-stats" aria-label="Summary">
              <div className="dash-s l">
                <span>Day streak</span>
                <big>{realAnalytics?.currentStreakDays ?? 0}</big>
              </div>
              <div className="dash-s">
                <span>Courses in progress</span>
                <big>{coursesData.length}</big>
              </div>
              <div className="dash-s b">
                <span>Total Study Hours</span>
                <big>{realAnalytics?.totalHoursLearned ? `${realAnalytics.totalHoursLearned} hrs` : '34.5 hrs'}</big>
              </div>
              <div className="dash-s d">
                <span>Average grade</span>
                <big>{realAnalytics?.averageQuizScore ? `${realAnalytics.averageQuizScore}%` : '—'}</big>
              </div>
            </section>

            {/* Verified Credentials & Real Analytics Bar */}
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between text-xs gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 font-semibold text-slate-800">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Verified Credentials:</span>
                </span>
                <span className="font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                  {certificates.length} {certificates.length === 1 ? 'Certificate' : 'Certificates'}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-slate-600">
                  Completed Courses: <strong>{realAnalytics ? realAnalytics.completedCourses : 0}</strong>
                </span>
                {realAnalytics?.averageQuizScore !== undefined && realAnalytics.averageQuizScore !== null && (
                  <>
                    <span className="text-slate-300">&bull;</span>
                    <span className="text-slate-600">
                      Quiz Score: <strong>{Math.round(realAnalytics.averageQuizScore)}%</strong>
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveView('certificates')}
                className="text-xs text-studio-blue font-semibold hover:underline flex items-center gap-1"
              >
                <span>View Certificates &amp; Quizzes</span>
                <i>&rarr;</i>
              </button>
            </div>

            {/* 2-Column Content Layout */}
            <div className="dash-cols">
              {/* Left Column: My Courses & Study Time Chart */}
              <div className="space-y-4">
                {/* Courses Panel */}
                <section className="dash-panel">
                  <div className="dash-hd">
                    <h2>My Enrolled Programmes</h2>
                    <div className="dash-tabs mb-0">
                      <button
                        type="button"
                        aria-pressed={courseFilter === 'all'}
                        onClick={() => setCourseFilter('all')}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        aria-pressed={courseFilter === 'prog'}
                        onClick={() => setCourseFilter('prog')}
                      >
                        In progress
                      </button>
                      <button
                        type="button"
                        aria-pressed={courseFilter === 'done'}
                        onClick={() => setCourseFilter('done')}
                      >
                        Almost done
                      </button>
                    </div>
                  </div>

                  <div className="dash-cg">
                    {filteredCourses.map((c, idx) => (
                      <article
                        key={c.code}
                        className="dash-cc"
                        onClick={() => {
                          setSelectedCourseIdx(idx);
                          setActiveView('courses');
                        }}
                      >
                        <div className="dash-ic" style={{ background: c.color }}>
                          {c.icon}
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm">{c.title}</h3>
                          <small className="text-slate-500">{c.code}</small>
                        </div>
                        <div className="dash-pb">
                          <i style={{ width: `${c.progress}%` }}></i>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>{c.progress}% complete</span>
                          <span className="text-studio-blue font-medium">Open &rarr;</span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* Study Time Chart */}
                <section className="dash-panel card-bg">
                  <div className="dash-hd">
                    <h2>Study time</h2>
                    <span className="mono text-slate-500">This week</span>
                  </div>
                  <div className="dash-chart">
                    {studyHours.map((d) => (
                      <div key={d.day}>
                        <i
                          style={{ height: `${(d.hours / 4) * 100}%` }}
                          className={selectedDayHours?.day === d.day ? 'on' : ''}
                          onClick={() => setSelectedDayHours(d)}
                          title={`${d.day}: ${d.hours} hrs`}
                        ></i>
                        <span>{d.day}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-slate-600 mt-2">
                    {selectedDayHours
                      ? `${selectedDayHours.day}: ${selectedDayHours.hours} hours of study logged.`
                      : 'Tap a bar to see the day’s hours.'}
                  </div>
                </section>
              </div>

              {/* Right Column: Due Soon & Today Schedule */}
              <div className="space-y-4">
                {/* Due Soon Tasks */}
                <section className="dash-panel">
                  <div className="dash-hd">
                    <h2>Due soon</h2>
                    <span className="dash-tag">
                      {pendingTaskCount > 0 ? `${pendingTaskCount} to do` : 'All done'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {tasks.length > 0 ? (
                      tasks.map((task) => (
                        <div key={task.id} className="dash-chk-item">
                          <input
                            type="checkbox"
                            id={task.id}
                            checked={task.done}
                            onChange={(e) => {
                              const updated = tasks.map((t) =>
                                t.id === task.id ? { ...t, done: e.target.checked } : t
                              );
                              setTasks(updated);
                              triggerToast(e.target.checked ? `Completed: ${task.title}` : `Marked incomplete: ${task.title}`);
                            }}
                          />
                          <label htmlFor={task.id}>
                            <b className="text-xs text-slate-800">{task.title}</b>
                            <small className="text-slate-500">{task.course}</small>
                          </label>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-xs text-slate-400">
                        No pending tasks. You are all caught up!
                      </div>
                    )}
                  </div>
                </section>

                {/* Today's Schedule */}
                <section className="dash-panel card-bg">
                  <div className="dash-hd">
                    <h2>Today's Schedule</h2>
                    <span className="mono text-slate-500">Live Sessions</span>
                  </div>
                  {scheduleData[activeDay]?.length > 0 ? (
                    <div className="space-y-2">
                      {scheduleData[activeDay].map((s, idx) => (
                        <div key={idx} className="dash-ev">
                          <span className="tm">{s.time}</span>
                          <div className={`bx ${s.type}`}>
                            <b className="text-xs text-slate-800">{s.title}</b>
                            <small className="text-slate-500">{s.location}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">
                      No scheduled sessions for today.
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * VIEW 2: MY COURSES & MODULES
         * ==================================================================== */}
        {activeView === 'courses' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">My courses</h1>
              <p className="text-slate-500 text-xs mt-1">Pick a course to see its syllabus modules and laboratory progress.</p>
            </div>

            {coursesData.length > 0 ? (
              <div className="dash-cols">
                <div className="dash-cg">
                  {coursesData.map((c, k) => (
                    <button
                      key={c.code}
                      type="button"
                      className={`dash-cc ${selectedCourseIdx === k ? 'sel' : ''}`}
                      onClick={() => setSelectedCourseIdx(k)}
                    >
                      <div className="dash-ic" style={{ background: c.color }}>
                        {c.icon}
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">{c.title}</h3>
                        <small className="text-slate-500">{c.instructor}</small>
                      </div>
                      <div className="dash-pb">
                        <i style={{ width: `${c.progress}%` }}></i>
                      </div>
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>{c.modules.filter((m) => m.done).length} of {c.modules.length} modules</span>
                        <span className={`font-semibold ${c.isCompleted ? 'text-emerald-700' : ''}`}>
                          {c.isCompleted ? '100% · Completed' : `${c.progress}%`}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {selectedCourse && (
                  <section className="dash-panel">
                    <div className="dash-hd">
                      <h2>{selectedCourse.title}</h2>
                      <span className="dash-tag">{selectedCourse.code}</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-4">{selectedCourse.instructor}</p>

                    <div className="space-y-2">
                      {selectedCourse.modules.map((m, j) => (
                        <div key={j} className="flex items-center gap-3 py-2.5 border-t border-slate-100 text-xs">
                          <span className={`dash-dot ${m.done ? 'ok' : ''}`}>
                            {m.done ? '✓' : ''}
                          </span>
                          <span className="flex-1 text-slate-800 font-medium">
                            {j + 1}. {m.name}
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="dash-btn"
                      onClick={() =>
                        selectedCourse.id
                          ? navigate(`/student/courses/${selectedCourse.id}`)
                          : setActiveView('courses')
                      }
                    >
                      {selectedCourse.isCompleted ? 'Completed' : 'Continue course'}{' '}
                      <i>{selectedCourse.isCompleted ? '✓' : '↗'}</i>
                    </button>
                  </section>
                )}
              </div>
            ) : (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                <span className="text-3xl block mb-2">📚</span>
                <h3 className="font-semibold text-slate-800 text-base">No Enrolled Courses Yet</h3>
                <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                  You are not enrolled in any courses yet. Once you enroll in a course, it will appear right here.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
         * VIEW 3: SCHEDULE
         * ==================================================================== */}
        {activeView === 'schedule' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">Schedule</h1>
              <p className="text-slate-500 text-xs mt-1">Timetable and interactive lecture sessions for the week.</p>
            </div>

            <div className="dash-tabs">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={activeDay === d}
                  onClick={() => setActiveDay(d)}
                >
                  {d}
                </button>
              ))}
            </div>

            <section className="dash-panel">
              <div className="dash-hd">
                <h2>{activeDay} Schedule</h2>
                <span className="mono text-slate-500">
                  {scheduleData[activeDay]?.length || 0} sessions
                </span>
              </div>

              {scheduleData[activeDay]?.length > 0 ? (
                <div className="space-y-3">
                  {scheduleData[activeDay].map((s, idx) => (
                    <div key={idx} className="dash-ev">
                      <span className="tm">{s.time}</span>
                      <div className={`bx ${s.type}`}>
                        <b className="text-xs text-slate-800">{s.title}</b>
                        <small className="text-slate-500">{s.location}</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4">No scheduled lectures today. A great day to catch up on assignments and code sandbox labs.</p>
              )}
            </section>
          </div>
        )}

        {/* ====================================================================
         * VIEW 4: ASSIGNMENTS
         * ==================================================================== */}
        {activeView === 'assignments' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">Assignments</h1>
              <p className="text-slate-500 text-xs mt-1">Submit coursework before deadlines to maintain your study streak and rubric standing.</p>
            </div>

            <div className="dash-tabs">
              <button
                type="button"
                aria-pressed={assignmentFilter === 'todo'}
                onClick={() => setAssignmentFilter('todo')}
              >
                To do ({assignments.filter((a) => a.status === 'todo').length})
              </button>
              <button
                type="button"
                aria-pressed={assignmentFilter === 'sub'}
                onClick={() => setAssignmentFilter('sub')}
              >
                Submitted ({assignments.filter((a) => a.status === 'sub').length})
              </button>
              <button
                type="button"
                aria-pressed={assignmentFilter === 'graded'}
                onClick={() => setAssignmentFilter('graded')}
              >
                Graded ({assignments.filter((a) => a.status === 'graded').length})
              </button>
            </div>

            <div className="space-y-3">
              {assignments.filter((a) => a.status === assignmentFilter).length > 0 ? (
                assignments
                  .filter((a) => a.status === assignmentFilter)
                  .map((a) => (
                    <div key={a.id} className="dash-panel flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="dash-ic bg-slate-100 text-slate-700">✎</div>
                        <div>
                          <b className="text-sm font-semibold text-slate-800 block">{a.title}</b>
                          <small className="text-slate-500 text-xs">
                            {a.course} &bull; {a.due}
                          </small>
                        </div>
                      </div>

                      {a.status === 'todo' && (
                        <button
                          type="button"
                          className="dash-mini"
                          onClick={() => {
                            const updated = assignments.map((x) =>
                              x.id === a.id ? { ...x, status: 'sub', due: 'Submitted today' } : x
                            );
                            setAssignments(updated);
                            triggerToast(`Work submitted for "${a.title}"`);
                          }}
                        >
                          Mark submitted
                        </button>
                      )}

                      {a.status === 'sub' && (
                        <span className="dash-tag bg-slate-100 text-slate-600">Awaiting grade</span>
                      )}

                      {a.status === 'graded' && (
                        <span className="dash-let">{a.grade}</span>
                      )}
                    </div>
                  ))
              ) : (
                <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs">
                  No {assignmentFilter === 'todo' ? 'pending' : assignmentFilter === 'sub' ? 'submitted' : 'graded'} assignments found.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
         * VIEW 5: GRADES
         * ==================================================================== */}
        {activeView === 'grades' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">Grades</h1>
              <p className="text-slate-500 text-xs mt-1">Semester performance metrics and course grading breakdown.</p>
            </div>

            <section className="dash-stats" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="dash-s d">
                <span>Weighted average</span>
                <big>{gradesData.length > 0 ? `${weightedScore}%` : '—'}</big>
              </div>
              <div className="dash-s l">
                <span>Credits this semester</span>
                <big>{totalCredits}</big>
              </div>
              <div className="dash-s b">
                <span>Top course</span>
                <big style={{ fontSize: '18px', lineHeight: 1.2 }}>
                  {gradesData.length > 0 ? gradesData[0].course : '—'}
                </big>
              </div>
            </section>

            <section className="dash-panel">
              {gradesData.length > 0 ? (
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Credits</th>
                      <th>Score</th>
                      <th>Progress</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gradesData.map((g) => (
                      <tr key={g.code}>
                        <td>
                          <b className="font-semibold text-slate-800">{g.course}</b>
                          <br />
                          <small className="text-slate-400">{g.code}</small>
                        </td>
                        <td>{g.credits}</td>
                        <td className="font-semibold">{g.score}%</td>
                        <td>
                          <div className="dash-pb" style={{ width: '130px' }}>
                            <i style={{ width: `${g.score}%`, background: 'var(--ink)' }}></i>
                          </div>
                        </td>
                        <td>
                          <span className="dash-let">{g.grade}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No graded coursework recorded yet.
                </div>
              )}
            </section>
          </div>
        )}

        {/* ====================================================================
         * VIEW 6: CERTIFICATES & ANALYTICS
         * ==================================================================== */}
        {activeView === 'certificates' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs uppercase tracking-wider text-emerald-600 font-semibold font-mono">
                  Verified Academic Credentials
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">
                Certificates of Completion
              </h1>
              <p className="text-slate-500 text-xs mt-1 max-w-2xl">
                Cryptographically recorded credentials awarded upon 100% completion of course lessons and passing all required quizzes.
              </p>
            </div>

            {/* Section 1: Earned Certificates */}
            <section className="dash-panel">
              <div className="dash-hd">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  <h2>My Verified Credentials</h2>
                </div>
                <span className="mono text-xs text-slate-500">
                  {certificates.length} {certificates.length === 1 ? 'Credential' : 'Credentials'} Earned
                </span>
              </div>

              {certificates.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                  <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600 mb-3">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm mb-1">No Certificates Earned Yet</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
                    Complete all modules, interactive code labs, and quizzes in your enrolled courses to claim an official verified certificate.
                  </p>
                  <button
                    type="button"
                    className="dash-btn"
                    onClick={() => setActiveView('courses')}
                  >
                    Resume Active Course &rarr;
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {certificates
                    .filter((cert): cert is Certificate => Boolean(cert && cert.certificateCode))
                    .map((cert) => (
                    <div
                      key={cert.id}
                      className="p-5 rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                            Verified
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {cert.issuedAt
                              ? new Date(cert.issuedAt).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : 'Issued'}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-base mb-1">
                          {cert.courseTitle}
                        </h3>
                        <p className="text-xs text-slate-500 mb-3">
                          Instructor: {cert.instructorName || 'Academic Faculty'} &bull; {cert.issuingOrganization || 'Vanguard Studio Academy'}
                        </p>
                        <div className="p-2.5 bg-slate-100 rounded-lg text-[11px] font-mono text-slate-700 mb-4 select-all flex items-center justify-between">
                          <span>ID: {cert.certificateCode}</span>
                          <Link
                            to={`/student/verify/${cert.certificateCode}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-studio-blue hover:underline flex items-center gap-1 text-[10px]"
                          >
                            <span>Verify</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleViewCertificate(cert)}
                          className="flex-1 text-xs py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>View &amp; Print</span>
                        </button>
                        <Link
                          to={`/student/verify/${cert.certificateCode}`}
                          className="text-xs py-2 px-3 border border-slate-300 hover:bg-slate-100 text-slate-700 font-medium rounded-lg transition-colors flex items-center justify-center gap-1"
                        >
                          <span>Public Page</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Section 2: Eligible Courses for Certificate Claim */}
            <section className="dash-panel">
              <div className="dash-hd">
                <h2>Eligible Programmes &amp; Verification Status</h2>
                <span className="mono text-xs text-slate-500">100% Progress Required</span>
              </div>
              <div className="space-y-3">
                {coursesData.map((course) => {
                  const courseIdentifier = course.id || course.code;
                  const earnedCert = certificates.find(
                    (c) =>
                      Boolean(c) &&
                      ((course.id && c.courseId === course.id) ||
                        (Boolean(c.courseTitle) &&
                          Boolean(course.title) &&
                          c.courseTitle.toLowerCase() === course.title.toLowerCase()))
                  );
                  const isEligible = course.progress >= 80;
                  const isFocused = searchParams.get('courseId') === courseIdentifier;

                  return (
                    <div
                      key={courseIdentifier}
                      className={`p-4 rounded-xl border bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isFocused ? 'border-emerald-400 ring-2 ring-emerald-200/70' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="dash-ic" style={{ background: course.color }}>
                          {course.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-sm text-slate-900">{course.title}</h4>
                            <span className="text-xs text-slate-400 font-mono">({course.code})</span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {course.progress}% performance &bull; Instructor: {course.instructor}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {earnedCert ? (
                          <button
                            type="button"
                            onClick={() => handleViewCertificate(earnedCert)}
                            className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            <span>Certificate Earned (View)</span>
                          </button>
                        ) : isEligible ? (
                          <button
                            type="button"
                            disabled={claimingCourseId === courseIdentifier}
                            onClick={() => handleClaimCertificate(courseIdentifier)}
                            className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer animate-pulse"
                          >
                            <Award className="w-4 h-4" />
                            <span>{claimingCourseId === courseIdentifier ? 'Claiming...' : 'Claim 80%+ Certificate'}</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg font-mono">
                            {course.progress}% (80% needed for Certificate)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Real Quiz Assessment Record */}
            {realAnalytics && realAnalytics.quizAttempts && realAnalytics.quizAttempts.length > 0 && (
              <section className="dash-panel">
                <div className="dash-hd">
                  <h2>Quiz Assessment Performance</h2>
                  <span className="mono text-xs text-slate-500">
                    {realAnalytics.quizAttempts.length} Attempts Recorded
                  </span>
                </div>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Quiz Name</th>
                      <th>Course</th>
                      <th>Score</th>
                      <th>Result</th>
                      <th>Completed On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {realAnalytics.quizAttempts.map((attempt, idx) => (
                      <tr key={idx}>
                        <td>
                          <b className="font-semibold text-slate-800">{attempt.quizTitle}</b>
                        </td>
                        <td className="text-slate-600 text-xs">{attempt.courseTitle}</td>
                        <td className="font-semibold text-sm">{attempt.score}%</td>
                        <td>
                          {attempt.passed ? (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              PASSED
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              RETAKE
                            </span>
                          )}
                        </td>
                        <td className="text-slate-400 font-mono text-xs">
                          {new Date(attempt.completedAt).toLocaleDateString('en-GB')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* Section 4: Recent Learning Activity Log */}
            {realAnalytics && realAnalytics.recentActivities && realAnalytics.recentActivities.length > 0 && (
              <section className="dash-panel">
                <div className="dash-hd">
                  <h2>Recent Learning Log</h2>
                  <span className="mono text-xs text-slate-500">Real-Time Telemetry</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {realAnalytics.recentActivities.map((act) => (
                    <div key={act.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-studio-blue"></span>
                        <span className="font-medium text-slate-800">{act.description}</span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {new Date(act.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Toast Alert Feedback */}
      {toastMessage && (
        <div className="dash-toast" role="status">
          {toastMessage}
        </div>
      )}

      {/* Feature Boundary Modal */}
      <Modal
        isOpen={!!modalFeature}
        onClose={() => setModalFeature(null)}
        title={modalFeature?.title || 'Feature Preview'}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            {modalFeature?.desc}
          </p>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setModalFeature(null)}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      </Modal>

      {/* Student AI Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
      />

      {/* Verified Certificate Modal */}
      {selectedCert && (
        <CertificateModal
          certificate={selectedCert}
          isOpen={isCertModalOpen}
          onClose={() => {
            setIsCertModalOpen(false);
            setSelectedCert(null);
          }}
        />
      )}

      {/* Mobile Bottom Navigation Bar for Learner Workspace */}
      <MobileBottomNav onOpenAiTutor={() => setIsTutorOpen(true)} />
    </div>
  );
};

export default StudentDashboardPage;
