import React, { useState, useEffect, useMemo, useRef, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { CourseService } from '../services/courseService';
import { Course, CourseCategory, CourseLevel } from '../types/course';
import { queryCourses } from '../data/mockCourses';
import { AuthContext } from '../context/AuthContext';
import { StudentAiTutorDrawer } from '../components/ai/StudentAiTutorDrawer';
import { StudioSkeleton, StudioBarLoader } from '../components/ui/StudioLoaders';
import { PublicCourseExplorer } from '../components/courses/PublicCourseExplorer';
import { NotificationDropdown } from '../components/notifications/NotificationDropdown';
import { UserRole } from '@elearning/shared';
import { MainNavbar } from '../components/layout/MainNavbar';
import { MainFooter } from '../components/layout/MainFooter';
import { MobileBottomNav } from '../components/layout/MobileBottomNav';
import {
  getCourseDetailPath,
  getCoursesCatalogPath,
  getProfilePath,
  isStudentPortalContext,
} from '../utils/portalPaths';

const CATEGORIES: ('All' | CourseCategory)[] = [
  'All',
  'Software Engineering',
  'Applied AI & Data',
  'Media & Production',
  'Cloud & Security',
];

export const CoursesPage: React.FC = () => {
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const isAuthenticated = !!auth?.isAuthenticated;
  const navigate = useNavigate();
  const location = useLocation();
  const inStudentPortal = isStudentPortalContext(user?.role, location.pathname);

  const [viewMode, setViewMode] = useState<'portal' | 'public'>('portal');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | CourseCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | CourseLevel>('All');
  const [categoryList, setCategoryList] = useState<string[]>(CATEGORIES);
  const isInstructorUser = isAuthenticated && user?.role === UserRole.INSTRUCTOR;
  const [courses, setCourses] = useState<Course[]>(() => (isInstructorUser ? [] : queryCourses({})));
  const [enrolledOnly, setEnrolledOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'pop' | 'new' | 'short' | 'rate'>('pop');
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  // Local enrollment tracking for dynamic toggle
  const [enrolledState] = useState<
    Record<string, { enrolled: boolean; progress: number; addedCount: number }>
  >({});

  useEffect(() => {
    let isMounted = true;
    CourseService.getCategories().then((cats) => {
      if (isMounted && cats && cats.length > 0) {
        setCategoryList(['All', ...cats.map((c) => c.name)]);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    CourseService.getCourses({
      search: searchQuery,
      category: selectedCategory === 'All' ? undefined : (selectedCategory as any),
      level: selectedLevel === 'All' ? undefined : (selectedLevel as CourseLevel),
    })
      .then((res) => {
        if (isMounted) {
          if (isInstructorUser && res.source === 'fallback_fixture') {
            setCourses([]);
          } else if (isInstructorUser && user?.id) {
            setCourses(
              res.courses.filter(
                (c: any) => c.instructorId === undefined || c.instructorId === user.id || c.instructor_id === user.id
              )
            );
          } else {
            setCourses(res.courses);
          }
        }
      })
      .catch((err) => {
        console.error('Error fetching courses:', err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [searchQuery, selectedCategory, selectedLevel]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  };

  const handleAction = (e: React.MouseEvent, course: Course) => {
    e.stopPropagation();
    showToast(`Opening ${course.title}`);
    navigate(getCourseDetailPath(course.id, user?.role, location.pathname));
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setEnrolledOnly(false);
    setSortBy('pop');
  };

  const filteredAndSortedCourses = useMemo(() => {
    const list = courses.filter((course) => {
      const isEnrolled = enrolledState[course.id]?.enrolled ?? course.isEnrolled ?? false;
      if (enrolledOnly && !isEnrolled) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const enrolledCountA = (a.enrolledCount || 0) + (enrolledState[a.id]?.addedCount || 0);
      const enrolledCountB = (b.enrolledCount || 0) + (enrolledState[b.id]?.addedCount || 0);

      if (sortBy === 'pop') {
        return enrolledCountB - enrolledCountA;
      }
      if (sortBy === 'new') {
        return (b.id || '').localeCompare(a.id || '');
      }
      if (sortBy === 'short') {
        return (a.durationHours || 0) - (b.durationHours || 0);
      }
      if (sortBy === 'rate') {
        return (b.rating || 0) - (a.rating || 0);
      }
      return 0;
    });
  }, [courses, enrolledOnly, sortBy, enrolledState]);

  const userInitial = user?.fullName?.charAt(0) || 'D';

  // If user is not authenticated or toggled public preview, show the unauthenticated public course explorer
  if (!isAuthenticated || viewMode === 'public') {
    return (
      <div>
        {isAuthenticated && (
          <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs sticky top-0 z-50 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-semibold text-white">Student Dashboard Synced:</span>
              <span className="text-slate-300">
                Course catalog linked to your active coursework ({user?.fullName || 'Learner'})
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/student/dashboard"
                className="text-studio-lime hover:underline font-bold text-xs flex items-center gap-1"
              >
                <span>Open Student Dashboard</span>
                <span>&rarr;</span>
              </Link>
              <button
                onClick={() => setViewMode('portal')}
                className="bg-slate-800 text-slate-200 border border-slate-700 font-semibold px-3 py-1 rounded-full text-xs hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Portal View
              </button>
            </div>
          </div>
        )}
        <PublicCourseExplorer />
      </div>
    );
  }

  return (
    <div className="cat-page">
      {/* Top Navbar matching Main Site */}
      <div className="bg-slate-900 px-4 py-3">
        <MainNavbar activePath={getCoursesCatalogPath(user?.role, location.pathname)} />
      </div>

      <div className="cat-app">
        {/* Left Navigation Sidebar (Same as Dashboard) */}
        <nav className="dash-nav" aria-label="Main">
          <Link to={inStudentPortal ? '/student/dashboard' : '/'} className="dash-logo">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span>VANGUARD STUDIO</span>
          </Link>
          <span className="dash-role mono">Student Portal</span>

          <Link
            to="/student/dashboard"
            className="dash-nav-link"
          >
            <span>▦</span>
            <span>Dashboard</span>
          </Link>
          <Link
            to="/student/dashboard?view=courses"
            className="dash-nav-link"
          >
            <span>▤</span>
            <span>My courses</span>
          </Link>
          <Link
            to="/student/dashboard?view=schedule"
            className="dash-nav-link"
          >
            <span>◷</span>
            <span>Schedule</span>
          </Link>
          <Link
            to="/student/dashboard?view=assignments"
            className="dash-nav-link"
          >
            <span>✎</span>
            <span>Assignments</span>
          </Link>
          <Link
            to="/student/dashboard?view=grades"
            className="dash-nav-link"
          >
            <span>◍</span>
            <span>Grades</span>
          </Link>

          <div className="dash-sp" />

          {/* Studio Workspace Tools */}
          <div className="px-2 py-1 space-y-1">
            <button
              type="button"
              className="w-full text-xs text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-violet-50 hover:text-violet-900 flex items-center justify-between transition-colors"
              onClick={() => setIsTutorOpen(true)}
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

          {/* Platform Hub Notice */}
          <div className="dash-up lime">
            <b>Course Hub</b>
            Explore programmes, review learning objectives, and track your course progress.
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="cat-main">
          {/* Top User Bar */}
          <div className="cat-bar flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="mono text-xs font-semibold px-2.5 py-1 rounded bg-studio-lime/25 text-studio-ink border border-studio-lime/40">
                Course Catalog
              </span>
              <Link
                to="/student/dashboard"
                className="text-xs font-semibold text-studio-blue hover:underline flex items-center gap-1"
              >
                <span>&larr; Back to Student Dashboard Overview</span>
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('public')}
                className="text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
              >
                Preview Public Catalog
              </button>
              <NotificationDropdown
                buttonClassName="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                iconClassName="w-4 h-4 text-slate-700"
                badgeClassName="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-studio-lime ring-2 ring-white"
              />
              <Link
                to={getProfilePath(user?.role, location.pathname)}
                className="cat-av"
                aria-label="Learner Profile"
                title={user?.fullName || 'Profile'}
              >
                {userInitial}
              </Link>
            </div>
          </div>

          {/* Hero Banner with Embedded Search */}
          <section className="cat-hero">
            <h1>
              Explore Course Catalogue.{' '}
              <span>Find your next programme &amp; learn something new this semester.</span>
            </h1>
            <form
              className="cat-sbox"
              id="sf"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
              }}
            >
              <input
                type="search"
                id="q"
                placeholder="Search by title, syllabus keyword, code (e.g. SWE-301) or instructor..."
                aria-label="Search courses"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit">Search</button>
            </form>
          </section>

          {/* Toolbar: Categories, Enrolled Filter, Sort */}
          <div className="cat-tools">
            <div className="cat-tabs" id="ct">
              {categoryList.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  data-c={cat}
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat as any)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="cat-right">
              <label className="cat-chk">
                <input
                  type="checkbox"
                  id="en"
                  checked={enrolledOnly}
                  onChange={(e) => setEnrolledOnly(e.target.checked)}
                />
                Enrolled only
              </label>
              <select
                id="so"
                aria-label="Sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="cat-select"
              >
                <option value="pop">Most popular</option>
                <option value="new">Newest</option>
                <option value="short">Shortest</option>
                <option value="rate">Top rated</option>
              </select>
            </div>
          </div>

          {/* Results Status Counter */}
          <div className="cat-cnt mono" id="rc" role="status">
            {filteredAndSortedCourses.length}{' '}
            {filteredAndSortedCourses.length === 1 ? 'programme' : 'programmes'}
          </div>

          {/* Real-time Syllabus Sync Progress Bar */}
          {isLoading && <StudioBarLoader color="blue" className="mb-3 !h-1 rounded-full" />}

          {/* Courses Grid, Loading Skeletons, or Empty State */}
          {isLoading && courses.length === 0 ? (
            <div className="cat-grid" id="gr">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="mono text-[10px] text-slate-400">Syncing syllabus...</span>
                    <span className="w-2 h-2 rounded-full bg-slate-300 animate-pulse"></span>
                  </div>
                  <StudioSkeleton hasAvatar={true} lines={3} />
                  <StudioBarLoader color="blue" />
                </div>
              ))}
            </div>
          ) : filteredAndSortedCourses.length > 0 ? (
            <div className="cat-grid" id="gr">
              {filteredAndSortedCourses.map((course, idx) => {
                const isEnrolled = enrolledState[course.id]?.enrolled ?? course.isEnrolled ?? false;
                const progress = enrolledState[course.id]?.progress ?? course.progress ?? 0;
                const enrolledCount =
                  (course.enrolledCount || 0) + (enrolledState[course.id]?.addedCount || 0);
                const variant = isEnrolled
                  ? progress >= 90
                    ? ' l'
                    : idx === 0
                    ? ' d'
                    : ''
                  : '';
                const totalLessons =
                  course.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) ||
                  course.durationHours ||
                  12;

                return (
                  <article
                    key={course.id}
                    className={`cat-cc${variant} cursor-pointer`}
                    onClick={() => navigate(getCourseDetailPath(course.id, user?.role, location.pathname))}
                  >
                    <div className="top">
                      <div className="cat-ic">{course.icon || '▤'}</div>
                      {isEnrolled ? (
                        <span className="cat-tag k">{progress >= 100 ? 'Completed' : 'Enrolled'}</span>
                      ) : (
                        <span className="cat-tag">{course.level}</span>
                      )}
                    </div>
                    <div>
                      <h3>{course.title}</h3>
                      <small>
                        {course.code} · {course.instructor?.name || (course as any).instructorName || 'Faculty Instructor'}
                      </small>
                    </div>
                    <div className="cat-meta">
                      <span>{totalLessons} lessons</span>
                      <span>{course.durationHours}h</span>
                      <span>★ {Number(course.rating ?? 5.0).toFixed(1)}</span>
                    </div>
                    {isEnrolled ? (
                      <div>
                        <div className="cat-pb">
                          <i style={{ width: `${progress}%` }} />
                        </div>
                        <small style={{ display: 'block', marginTop: '6px' }}>
                          {progress}% complete
                        </small>
                      </div>
                    ) : (
                      <small>
                        {enrolledCount.toLocaleString()} students · {course.category}
                      </small>
                    )}
                    <div className="cat-foot">
                      <span />
                      <button
                        type="button"
                        className={`cat-btn ${isEnrolled ? '' : 'o'}`}
                        data-i={idx}
                        onClick={(e) => handleAction(e, course)}
                      >
                        {isEnrolled ? (progress >= 100 ? 'Completed' : 'Continue') : 'Open Course'}{' '}
                        <i>{isEnrolled && progress >= 100 ? '✓' : '↗'}</i>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="cat-empty" id="em" role="status">
              <h3>{courses.length === 0 ? 'No Courses Published Yet' : 'No Matching Programmes Found'}</h3>
              <p>
                {courses.length === 0
                  ? 'The curriculum is clean and ready. Administrators can create and publish new courses from the Admin Portal.'
                  : 'No courses matched your current filter or keyword combination. Try broadening your search or resetting category filters.'}
              </p>
              {courses.length > 0 && (
                <button type="button" className="cat-btn" onClick={resetFilters}>
                  Clear Search &amp; Filters <i>↺</i>
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Main Studio Footer */}
      <MainFooter />

      {/* Floating Action Toast Notification */}
      {toast && (
        <div className="cat-toast" id="toast" role="status">
          {toast}
        </div>
      )}

      {/* Gloria AI Learning Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
      />

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav onOpenAiTutor={() => setIsTutorOpen(true)} />
    </div>
  );
};
