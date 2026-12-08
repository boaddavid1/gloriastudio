import React, { useState, useEffect, useMemo, useRef, useContext, useCallback } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { Course } from '../types/course';
import { CourseService } from '../services/courseService';
import { ProgressService } from '../services/progressService';
import { LessonService } from '../services/lessonService';
import { AuthContext } from '../context/AuthContext';
import { getCourseById as getMockCourseById } from '../data/mockCourses';
import { StudentAiTutorDrawer } from '../components/ai/StudentAiTutorDrawer';
import { CourseTutorMessageDrawer } from '../components/tutor/CourseTutorMessageDrawer';
import { StudioSkeleton, StudioBarLoader } from '../components/ui/StudioLoaders';
import {
  getCoursesCatalogPath,
  getLessonLearnPath,
  isStudentPortalContext,
} from '../utils/portalPaths';

interface LessonItem {
  id: string;
  title: string;
  type: string;
  durationMinutes: number;
  completed: boolean;
  moduleIndex: number;
}

export const CourseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useContext(AuthContext);
  const userRole = auth?.user?.role;
  const isAuthenticated = Boolean(auth?.isAuthenticated);
  const inStudentPortal = isStudentPortalContext(userRole, location.pathname);

  const [course, setCourse] = useState<Course | null>(() => (id ? getMockCourseById(id) : null));
  const [isLoadingCourse, setIsLoadingCourse] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'cu' | 'ab'>('cu');
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const [isTutorMessageOpen, setIsTutorMessageOpen] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [togglingLessonId, setTogglingLessonId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Expanded modules state: default module 0 or 3 expanded
  const [openModules, setOpenModules] = useState<Record<number, boolean>>({
    0: true,
    3: true,
  });

  // Track authentic real-time completion per lesson id & passed compulsory quizzes
  const [completedLessons, setCompletedLessons] = useState<Record<string, boolean>>({});
  const [passedQuizIds, setPassedQuizIds] = useState<Record<number, boolean>>({});

  const applyCompletedIds = useCallback((lessonIds: string[] = [], quizIds?: number[]) => {
    const nextMap: Record<string, boolean> = {};
    lessonIds.forEach((lesId) => {
      if (lesId) nextMap[lesId] = true;
    });
    setCompletedLessons(nextMap);
    if (Array.isArray(quizIds)) {
      const nextQuizMap: Record<number, boolean> = {};
      quizIds.forEach((qid) => {
        if (qid) nextQuizMap[Number(qid)] = true;
      });
      setPassedQuizIds(nextQuizMap);
    }
    setLastSyncedAt(new Date());
  }, []);

  const syncRealTimeProgress = useCallback(
    async (targetCourseId: string, mountedCheck?: () => boolean) => {
      if (!isAuthenticated || !targetCourseId) return;
      try {
        const prog = await ProgressService.getCourseProgress(targetCourseId);
        if (mountedCheck && !mountedCheck()) return;
        setIsEnrolled(true);
        applyCompletedIds(prog.completedLessonIds || [], prog.passedQuizIds);
      } catch (err: any) {
        if (mountedCheck && !mountedCheck()) return;
        if (err?.status === 404 || err?.status === 403) {
          setIsEnrolled(false);
        }
      }
    },
    [isAuthenticated, applyCompletedIds]
  );

  useEffect(() => {
    let isMounted = true;
    const isStillMounted = () => isMounted;

    if (id) {
      setIsLoadingCourse(true);
      CourseService.getCourseById(id)
        .then(async (data) => {
          if (!isMounted || !data) return;
          setCourse(data);
          await syncRealTimeProgress(data.id || id, isStillMounted);
        })
        .finally(() => {
          if (isMounted) setIsLoadingCourse(false);
        });
    } else {
      setIsLoadingCourse(false);
    }
    return () => {
      isMounted = false;
    };
  }, [id, syncRealTimeProgress]);

  // Listen to real-time progress events (WebSocket, same-tab completion, cross-tab BroadcastChannel, focus/visibility, & live polling)
  useEffect(() => {
    const targetId = course?.id || id;
    if (!targetId) return;

    const handleProgressPayload = (payload: any) => {
      if (!payload) return;
      const matchesCourse =
        !payload.courseId ||
        payload.courseId === targetId ||
        payload.courseId === course?.id ||
        payload.courseId === course?.slug ||
        payload.courseId === id;
      if (!matchesCourse) return;

      if (Array.isArray(payload.completedLessonIds)) {
        setIsEnrolled(true);
        applyCompletedIds(payload.completedLessonIds, payload.passedQuizIds);
      } else if (payload.lessonId && typeof payload.isCompleted === 'boolean') {
        setIsEnrolled(true);
        setCompletedLessons((prev) => ({
          ...prev,
          [payload.lessonId]: payload.isCompleted,
        }));
        if (Array.isArray(payload.passedQuizIds)) {
          const nextQuizMap: Record<number, boolean> = {};
          payload.passedQuizIds.forEach((qid: number) => {
            if (qid) nextQuizMap[Number(qid)] = true;
          });
          setPassedQuizIds(nextQuizMap);
        }
        setLastSyncedAt(new Date());
      } else if (Array.isArray(payload.passedQuizIds)) {
        const nextQuizMap: Record<number, boolean> = {};
        payload.passedQuizIds.forEach((qid: number) => {
          if (qid) nextQuizMap[Number(qid)] = true;
        });
        setPassedQuizIds(nextQuizMap);
        setLastSyncedAt(new Date());
      }
    };

    const onWindowProgress = (event: Event) => {
      const custom = event as CustomEvent;
      handleProgressPayload(custom.detail);
    };

    window.addEventListener('gloria:course-progress', onWindowProgress);

    let channel: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel('gloria_course_progress');
        channel.onmessage = (msg) => handleProgressPayload(msg.data);
      }
    } catch {
      // BroadcastChannel optional
    }

    const onFocusOrVisible = () => {
      if (document.visibilityState !== 'hidden' && isAuthenticated) {
        syncRealTimeProgress(targetId);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    const pollInterval =
      isAuthenticated && isEnrolled
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') {
              syncRealTimeProgress(targetId);
            }
          }, 15000)
        : null;

    return () => {
      window.removeEventListener('gloria:course-progress', onWindowProgress);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      if (channel) channel.close();
      if (pollInterval) window.clearInterval(pollInterval);
    };
  }, [course?.id, course?.slug, id, isAuthenticated, isEnrolled, applyCompletedIds, syncRealTimeProgress]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  };

  // Modules list normalized from course syllabus
  const modulesList = useMemo(() => {
    if (course && course.modules && course.modules.length > 0) {
      return course.modules;
    }
    return [];
  }, [course]);

  // Flattened all lessons
  const allLessons: LessonItem[] = useMemo(() => {
    const list: LessonItem[] = [];
    modulesList.forEach((m, mIdx) => {
      (m.lessons || []).forEach((l) => {
        list.push({
          id: l.id,
          title: l.title,
          type: l.type,
          durationMinutes: l.durationMinutes || 5,
          completed: !!completedLessons[l.id],
          moduleIndex: mIdx,
        });
      });
    });
    return list;
  }, [modulesList, completedLessons]);

  // Next incomplete lesson
  const nextLesson = useMemo(() => {
    return allLessons.find((l) => !l.completed) || null;
  }, [allLessons]);

  // Compulsory quiz totals across modules
  const moduleQuizStats = useMemo(() => {
    const withQuiz = modulesList.filter((m: any) => Boolean(m.quiz && m.quiz.id));
    const passedCount = withQuiz.filter((m: any) => Boolean(passedQuizIds[Number(m.quiz.id)])).length;
    return {
      totalQuizzes: withQuiz.length,
      passedQuizzes: passedCount,
    };
  }, [modulesList, passedQuizIds]);

  const firstIncompleteModuleQuiz = useMemo(() => {
    for (let mIdx = 0; mIdx < modulesList.length; mIdx++) {
      const m = modulesList[mIdx] as any;
      const allModLessonsDone =
        !m.lessons || m.lessons.length === 0 || m.lessons.every((l: any) => !!completedLessons[l.id]);
      if (allModLessonsDone && m.quiz && m.quiz.id && !passedQuizIds[Number(m.quiz.id)]) {
        return {
          moduleIndex: mIdx,
          moduleTitle: m.title,
          quizTitle: m.quiz.title || 'Compulsory Module Quiz',
          lessonId: m.quiz.lessonId || m.lessons?.[0]?.id,
          isFinal: Boolean(m.isFinalModule) || mIdx === modulesList.length - 1,
        };
      }
    }
    return null;
  }, [modulesList, completedLessons, passedQuizIds]);

  // First locked module index (locked if user is an enrolled/student learner and a previous module's compulsory quiz isn't passed yet)
  const firstBlockedModuleIndex = useMemo(() => {
    if (!isAuthenticated || !isEnrolled) return modulesList.length;
    const role = auth?.user?.role;
    if (role === 'admin' || role === 'super_admin' || role === 'instructor') {
      return modulesList.length;
    }
    for (let mIdx = 0; mIdx < modulesList.length; mIdx++) {
      const m = modulesList[mIdx] as any;
      if (m.quiz && m.quiz.id && !passedQuizIds[Number(m.quiz.id)]) {
        return mIdx + 1;
      }
    }
    return modulesList.length;
  }, [modulesList, passedQuizIds, isAuthenticated, isEnrolled, auth?.user?.role]);

  // Calculations
  const completedCount = useMemo(() => {
    return allLessons.filter((l) => l.completed).length;
  }, [allLessons]);

  const progressPercent = useMemo(() => {
    const totalRequirements = allLessons.length + moduleQuizStats.totalQuizzes;
    if (totalRequirements === 0) return 0;
    const completedRequirements = completedCount + moduleQuizStats.passedQuizzes;
    return Math.min(100, Math.round((completedRequirements / totalRequirements) * 100));
  }, [completedCount, allLessons.length, moduleQuizStats]);

  const isCourseFullyCompleted =
    allLessons.length > 0 &&
    completedCount >= allLessons.length &&
    moduleQuizStats.passedQuizzes >= moduleQuizStats.totalQuizzes;

  const minutesLeft = useMemo(() => {
    return allLessons
      .filter((l) => !l.completed)
      .reduce((acc, l) => acc + l.durationMinutes, 0);
  }, [allLessons]);

  const completedMinutes = useMemo(() => {
    return allLessons
      .filter((l) => l.completed)
      .reduce((acc, l) => acc + l.durationMinutes, 0);
  }, [allLessons]);

  const formatMinutes = (m: number) => {
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${('0' + (m % 60)).slice(-2)}m`;
  };

  const allExpanded = useMemo(() => {
    return modulesList.every((_, idx) => !!openModules[idx]);
  }, [modulesList, openModules]);

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenModules({});
    } else {
      const next: Record<number, boolean> = {};
      modulesList.forEach((_, idx) => {
        next[idx] = true;
      });
      setOpenModules(next);
    }
  };

  const toggleModule = (idx: number) => {
    setOpenModules((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const toggleLesson = async (e: React.MouseEvent, lesson: LessonItem) => {
    e.stopPropagation();
    const targetCourseId = course?.id || id;
    if (!targetCourseId) return;

    if (!isAuthenticated) {
      showToast('Please sign in to save your real-time course progress.');
      navigate('/login');
      return;
    }

    if (togglingLessonId === lesson.id) return;

    const nextDone = !lesson.completed;
    const prevSnapshot = { ...completedLessons };
    setCompletedLessons((prev) => ({
      ...prev,
      [lesson.id]: nextDone,
    }));
    setTogglingLessonId(lesson.id);

    try {
      if (!isEnrolled) {
        await CourseService.enroll(targetCourseId);
        setIsEnrolled(true);
      }
      const prog = await LessonService.markComplete(targetCourseId, lesson.id, nextDone);
      if (Array.isArray(prog?.completedLessonIds)) {
        applyCompletedIds(prog.completedLessonIds, (prog as any).passedQuizIds);
      } else {
        setLastSyncedAt(new Date());
      }
      showToast(
        nextDone
          ? `Completed "${lesson.title}"`
          : `Marked "${lesson.title}" as incomplete`
      );
    } catch (err: any) {
      setCompletedLessons(prevSnapshot);
      showToast(err?.message || 'Unable to sync lesson progress right now.');
    } finally {
      setTogglingLessonId(null);
    }
  };

  const handleOpenLesson = async (lesson: LessonItem) => {
    if (lesson.moduleIndex >= firstBlockedModuleIndex) {
      showToast(
        `Complete and pass the compulsory quiz for Module ${firstBlockedModuleIndex} first.`
      );
      return;
    }
    showToast(`Opening "${lesson.title}" in sandbox workspace`);
    const targetCourseId = course?.id || id;
    if (isAuthenticated && !isEnrolled && targetCourseId) {
      try {
        await CourseService.enroll(targetCourseId);
        setIsEnrolled(true);
      } catch {
        // Proceed to workspace; role guard or enrollment handled there
      }
    }
    navigate(getLessonLearnPath(lesson.id, targetCourseId, userRole, location.pathname));
  };

  const handleOpenQuiz = async (lessonId: string, moduleIndex: number) => {
    if (moduleIndex >= firstBlockedModuleIndex) {
      showToast(
        `Complete and pass the compulsory quiz for Module ${firstBlockedModuleIndex} first.`
      );
      return;
    }
    const targetCourseId = course?.id || id;
    if (!targetCourseId || !lessonId) return;
    if (isAuthenticated && !isEnrolled) {
      try {
        await CourseService.enroll(targetCourseId);
        setIsEnrolled(true);
      } catch {
        // Non-blocking
      }
    }
    navigate(getLessonLearnPath(lessonId, targetCourseId, userRole, location.pathname, '?tab=quiz'));
  };

  const handleResume = async () => {
    const targetCourseId = course?.id || id;
    if (firstIncompleteModuleQuiz && firstIncompleteModuleQuiz.lessonId && targetCourseId) {
      if (isAuthenticated && !isEnrolled) {
        try {
          await CourseService.enroll(targetCourseId);
          setIsEnrolled(true);
        } catch {
          // Non-blocking
        }
      }
      showToast(
        `Opening compulsory quiz for Module ${firstIncompleteModuleQuiz.moduleIndex + 1}`
      );
      navigate(
        getLessonLearnPath(
          firstIncompleteModuleQuiz.lessonId,
          targetCourseId,
          userRole,
          location.pathname,
          '?tab=quiz'
        )
      );
      return;
    }

    const targetLesson = nextLesson || allLessons[0] || null;
    if (targetLesson) {
      if (isAuthenticated && !isEnrolled && targetCourseId) {
        try {
          await CourseService.enroll(targetCourseId);
          setIsEnrolled(true);
        } catch {
          // Non-blocking
        }
      }
      showToast(nextLesson ? `Resuming "${targetLesson.title}"` : `Opening "${targetLesson.title}"`);
      navigate(getLessonLearnPath(targetLesson.id, targetCourseId, userRole, location.pathname));
    } else {
      showToast('No lessons have been added to this course yet.');
    }
  };

  const handleMessageTutor = () => {
    setIsTutorMessageOpen(true);
  };

  // Instructor initials
  const instructorInitials = useMemo(() => {
    if (!course?.instructor?.name) return 'KA';
    const parts = course.instructor.name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }, [course]);

  return (
    <div className="course-page min-h-screen bg-white text-slate-900 selection:bg-studio-lime selection:text-studio-ink">
      <div className="course-wrap font-tight">
        {/* Top Navigation Bar matching Aeline Learn */}
        <nav className="course-nav" aria-label="Main Navigation">
          <Link to={inStudentPortal ? '/student/dashboard' : '/'} className="logo">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true" className="shrink-0">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="flex flex-col items-start sm:flex-row sm:items-center sm:gap-1.5 leading-none">
              <span className="font-extrabold tracking-tight">VANGUARD</span>
              <span className="mono text-[9px] sm:text-[10px] font-bold tracking-wider text-slate-600 sm:text-slate-900 mt-0.5 sm:mt-0">
                STUDIO
              </span>
            </span>
          </Link>
          <Link to={getCoursesCatalogPath(userRole, location.pathname)} className="back mono" id="bk">
            ← Curriculum
          </Link>
        </nav>

      {isLoadingCourse && !course ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 shadow-xs space-y-6 my-6">
          <div className="flex items-center justify-between">
            <span className="mono text-xs text-slate-500 font-medium">Loading Course Workspace...</span>
            <span className="ring sm-ink" aria-hidden="true" />
          </div>
          <StudioBarLoader color="blue" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <StudioSkeleton hasAvatar={true} lines={4} />
            <StudioSkeleton hasAvatar={false} lines={5} />
          </div>
        </div>
      ) : course ? (
        <>
          {/* Course Banner / Thumbnail Image */}
          {course.thumbnailUrl && (
            <div className="mb-6 rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs max-h-80 bg-slate-950 relative">
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="w-full h-full object-cover max-h-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
            </div>
          )}

          {/* Hero Header */}
          <header className="course-hero">
            <div>
              <div className="chips">
                <span>{course.code || 'CRS'}</span>
                <span>{course.credits ? `${course.credits} credits` : 'Course'}</span>
                <span>{course.instructor?.name || 'Faculty Instructor'}</span>
                <span id="ch">{allLessons.length} lessons</span>
              </div>
              <h1>
                {course.title} {course.tagline && <span>{course.tagline}</span>}
              </h1>
              <p>
                {course.overview || course.description || 'Comprehensive interactive syllabus with real-world practice.'}
              </p>
            </div>

            {/* Right Continue Learning Card */}
            <div className="course-cont">
              <div className="flex items-center justify-between gap-2">
                <small>{isCourseFullyCompleted || progressPercent >= 100 ? 'Completed' : 'Continue learning'}</small>
                {isAuthenticated && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      {lastSyncedAt
                        ? `Live · ${lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : 'Live tracking'}
                    </span>
                  </span>
                )}
              </div>
              <h3 id="nxt">
                {allLessons.length === 0
                  ? 'Curriculum coming soon'
                  : firstIncompleteModuleQuiz
                  ? `Module ${firstIncompleteModuleQuiz.moduleIndex + 1} · Compulsory Quiz Required`
                  : nextLesson
                  ? `Module ${nextLesson.moduleIndex + 1} · ${nextLesson.title}`
                  : isCourseFullyCompleted || progressPercent >= 100
                  ? 'Course complete'
                  : 'Complete compulsory quizzes'}
              </h3>
              <div className="course-pb">
                <i id="hf" style={{ width: `${progressPercent}%` }} />
              </div>
              <div className="course-row2">
                <span id="hp">{progressPercent}% complete</span>
                <span id="ht">
                  {isCourseFullyCompleted || progressPercent >= 100 ? 'Completed' : `${formatMinutes(minutesLeft)} left`}
                </span>
              </div>
              <button className="course-btn" id="go" onClick={handleResume}>
                <span>
                  {firstIncompleteModuleQuiz
                    ? firstIncompleteModuleQuiz.isFinal
                      ? 'Take Final Quiz'
                      : 'Take Module Quiz'
                    : isCourseFullyCompleted || progressPercent >= 100
                    ? 'Completed'
                    : progressPercent === 0
                    ? 'Start course'
                    : 'Resume lesson'}
                </span>
                <i>{(isCourseFullyCompleted || progressPercent >= 100) && !firstIncompleteModuleQuiz ? '✓' : '↗'}</i>
              </button>
            </div>
          </header>

          {/* Stats Bar */}
          <section className="course-stats">
            <div className="course-s l">
              <span>Course progress</span>
              <big id="s1">{progressPercent}%</big>
            </div>
            <div className="course-s">
              <span>Lessons completed</span>
              <big id="s2">
                {completedCount} / {allLessons.length}
              </big>
            </div>
            <div className="course-s b">
              <span>Time completed</span>
              <big>{formatMinutes(completedMinutes)}</big>
            </div>
            <div className="course-s d">
              <span>Remaining time</span>
              <big style={{ fontSize: '24px', lineHeight: 1.2 }}>
                {allLessons.length > 0 && minutesLeft === 0 ? 'Done' : formatMinutes(minutesLeft)}
              </big>
            </div>
          </section>

          {/* Main 2-Column Split */}
          <div className="course-cols">
            {/* Left Column: Tabs & Sections */}
            <div>
              <div className="course-tabs mono" role="tablist" id="tb">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'cu'}
                  onClick={() => setActiveTab('cu')}
                >
                  Curriculum
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'ab'}
                  onClick={() => setActiveTab('ab')}
                >
                  About
                </button>
              </div>

              {/* Tab 1: Curriculum */}
              {activeTab === 'cu' && (
                <section id="cu">
                  <div className="course-hd">
                    <span className="mono" id="cs" style={{ color: 'var(--mute)' }}>
                      {modulesList.length} modules · {allLessons.length} lessons
                    </span>
                    <button type="button" className="course-lnk" id="ex" onClick={toggleExpandAll}>
                      {allExpanded ? 'Collapse all' : 'Expand all'}
                    </button>
                  </div>

                  {/* Modules Accordion List */}
                  <div id="ml" className="space-y-2.5">
                    {modulesList.map((m: any, mIdx) => {
                      const lessonsInMod = (m.lessons || []).map((l: any) => ({
                        ...l,
                        completed: !!completedLessons[l.id],
                      }));
                      const doneInMod = lessonsInMod.filter((l: any) => l.completed).length;
                      const modQuiz = m.quiz && m.quiz.id ? m.quiz : null;
                      const isQuizPassed = modQuiz ? Boolean(passedQuizIds[Number(modQuiz.id)]) : true;
                      const isModComplete =
                        lessonsInMod.length > 0 && doneInMod === lessonsInMod.length && isQuizPassed;
                      const isModLocked = mIdx >= firstBlockedModuleIndex;
                      const isFinalMod = Boolean(m.isFinalModule) || mIdx === modulesList.length - 1;
                      const quizTargetLessonId = modQuiz?.lessonId || lessonsInMod[0]?.id;
                      const totalMins = lessonsInMod.reduce(
                        (sum: number, l: any) => sum + (l.durationMinutes || 5),
                        0
                      );
                      const isOpen = !!openModules[mIdx];

                      return (
                        <div key={m.id || mIdx} className={`course-mod ${isModLocked ? 'opacity-75' : ''}`}>
                          <button
                            type="button"
                            className="course-mh"
                            onClick={() => toggleModule(mIdx)}
                            aria-expanded={isOpen}
                          >
                            <span className={`n ${isModComplete ? 'ok' : ''}`}>
                              {isModComplete ? '✓' : mIdx + 1}
                            </span>
                            <span className="b">
                              <b>
                                {m.title}
                                {isModLocked && (
                                  <span className="ml-2 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-semibold">
                                    Locked · Pass Module {firstBlockedModuleIndex} Quiz
                                  </span>
                                )}
                              </b>
                              <small>
                                {doneInMod} of {lessonsInMod.length} lessons · {formatMinutes(totalMins)}
                                {modQuiz && (
                                  <> · {isQuizPassed ? '✓ Quiz passed' : 'Compulsory quiz required'}</>
                                )}
                              </small>
                            </span>
                            <span className="ch">⌄</span>
                          </button>

                          {isOpen && (
                            <div>
                              {lessonsInMod.map((les: any) => {
                                const isCurrent = nextLesson && nextLesson.id === les.id;
                                const isDone = !!completedLessons[les.id];

                                return (
                                  <div
                                    key={les.id}
                                    className="course-lsn group"
                                    onClick={() =>
                                      handleOpenLesson({
                                        ...les,
                                        moduleIndex: mIdx,
                                      })
                                    }
                                  >
                                    <button
                                      type="button"
                                      disabled={togglingLessonId === les.id || isModLocked}
                                      className={`course-dot ${isDone ? 'ok' : ''}`}
                                      onClick={(e) =>
                                        toggleLesson(e, {
                                          ...les,
                                          moduleIndex: mIdx,
                                        })
                                      }
                                      title={
                                        isModLocked
                                          ? `Pass Module ${firstBlockedModuleIndex} quiz first`
                                          : isDone
                                          ? 'Mark as incomplete'
                                          : 'Mark as complete'
                                      }
                                    >
                                      {isDone ? '✓' : ''}
                                    </button>
                                    <span className="b">
                                      <b className="group-hover:text-studio-blue transition-colors">
                                        {les.title}
                                      </b>
                                      <small>
                                        {les.type} · {les.durationMinutes || 5} min
                                      </small>
                                    </span>
                                    {isCurrent && !isModLocked && <span className="course-tag k">Up next</span>}
                                  </div>
                                );
                              })}

                              {modQuiz && quizTargetLessonId && (
                                <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                                  <div className="text-xs">
                                    <span className="font-bold text-slate-800 block">
                                      {isFinalMod
                                        ? 'Compulsory Final Course Quiz'
                                        : `Compulsory Module ${mIdx + 1} Quiz`}
                                    </span>
                                    <span className="text-[11px] text-slate-500">
                                      {modQuiz.totalQuestions ? `${modQuiz.totalQuestions} questions · ` : ''}
                                      Minimum {modQuiz.passingScore ?? 80}% required to{' '}
                                      {isFinalMod ? 'complete course' : 'unlock next module'}
                                    </span>
                                  </div>
                                  {isQuizPassed ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      ✓ Passed ({modQuiz.passingScore ?? 80}%+)
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isModLocked}
                                      onClick={() => handleOpenQuiz(quizTargetLessonId, mIdx)}
                                      className="px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-black text-[#d4fb52] text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    >
                                      {isFinalMod ? 'Take Final Quiz →' : 'Take Compulsory Quiz →'}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Tab 2: About */}
              {activeTab === 'ab' && (
                <section className="course-panel" id="ab">
                  <h2>About this course</h2>
                  <p>
                    {course.overview ||
                      'This course covers the tools and habits that make remote and hybrid teams effective. You will practise real workflows rather than memorising features.'}
                  </p>
                  <h3>What you will learn</h3>
                  <ul>
                    {course.learningOutcomes && course.learningOutcomes.length > 0 ? (
                      course.learningOutcomes.map((item, idx) => <li key={idx}>{item}</li>)
                    ) : (
                      <>
                        <li>Run clear, productive online meetings.</li>
                        <li>Organise shared workspaces with the right roles and permissions.</li>
                        <li>Track changes and recover earlier versions of shared work.</li>
                        <li>Protect data when working with external guests.</li>
                      </>
                    )}
                  </ul>
                  <h3>Prerequisites</h3>
                  <ul>
                    {course.prerequisites && course.prerequisites.length > 0 ? (
                      course.prerequisites.map((item, idx) => <li key={idx}>{item}</li>)
                    ) : (
                      <>
                        <li>Basic computer literacy</li>
                        <li>Introduction to Information Technology</li>
                      </>
                    )}
                  </ul>
                </section>
              )}
            </div>

            {/* Right Column: Tutor */}
            <aside className="course-stack">
              {/* Tutor Section */}
              <section className="course-panel">
                <div className="course-hd">
                  <h2>Your tutor</h2>
                </div>
                <div className="course-tut">
                  <div className="course-av" aria-hidden="true">
                    {instructorInitials}
                  </div>
                  <div>
                    <b style={{ fontWeight: 500 }}>
                      {course.instructor?.name || 'Dr. K. Asante'}
                    </b>
                    <br />
                    <small>{course.instructor?.title || 'Computing department'}</small>
                    <br />
                    <small>
                      {course.instructor?.organization || 'Office hours: Mon 09:30, Block C'}
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="course-btn w-full justify-center !mt-4"
                  id="ms"
                  onClick={handleMessageTutor}
                >
                  <span>Ask Tutor/ Message</span>
                  <i>↗</i>
                </button>
              </section>
            </aside>
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center my-8">
          <h2 className="text-lg font-bold text-slate-800">Programme Not Found</h2>
          <p className="text-sm text-slate-500 mt-2 mb-6">
            The requested curriculum could not be retrieved from the catalog.
          </p>
          <Link to={getCoursesCatalogPath(userRole, location.pathname)} className="course-btn inline-flex">
            <span>Browse Catalogue</span>
            <i>↗</i>
          </Link>
        </div>
      )}

      </div>

      {/* Floating Interactive Toast */}
      {toast && (
        <div className="course-toast" id="toast" role="status">
          {toast}
        </div>
      )}

      {/* Direct Messaging Drawer to the Course Tutor in Charge */}
      {course && (
        <CourseTutorMessageDrawer
          isOpen={isTutorMessageOpen}
          onClose={() => setIsTutorMessageOpen(false)}
          course={course}
          instructor={course.instructor}
          onMessageSent={() =>
            showToast(`Direct message sent to ${course.instructor?.name || 'Course Tutor'}`)
          }
        />
      )}

      {/* Embedded Gloria AI Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        context={{
          lessonId: nextLesson?.id || 'les-1-1',
          lessonTitle: nextLesson?.title || course?.title || 'Course Curriculum',
          courseId: course?.id || 'cloud-collaboration-systems',
        }}
      />
    </div>
  );
};
