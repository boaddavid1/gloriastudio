import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Video,
  FileText,
  Code2,
  HelpCircle,
  Menu,
  X,
  Award,
  Sparkles,
  BookOpen,
  ShieldCheck,
  Users,
  Lock,
  Clock,
  Share2,
  Bookmark,
  Layers,
  Terminal,
} from 'lucide-react';
import { LessonDetail, QuizDetail } from '@elearning/shared';
import { LessonService } from '../../services/lessonService';
import { CourseService } from '../../services/courseService';
import { QuizService } from '../../services/quizService';
import { ProgressService, CourseProgressResponse } from '../../services/progressService';
import { InteractiveVideoPlayer } from '../../components/video/InteractiveVideoPlayer';
import { CodePlayground } from '../../components/playground/CodePlayground';
import { LessonQuizPanel } from '../../components/quiz/LessonQuizPanel';
import { StudentAiTutorDrawer } from '../../components/ai/StudentAiTutorDrawer';
import { LessonAiToolsModal } from '../../components/ai/LessonAiToolsModal';
import { StudioBarLoader, StudioSkeleton } from '../../components/ui/StudioLoaders';
import { Course } from '../../types/course';
import { getCourseById } from '../../data/mockCourses';
import {
  findLessonContext,
  getMockLessonDetail,
  LESSON_4_2_QUIZ,
} from '../../data/mockLessons';

export const LessonLearningPage: React.FC = () => {
  const { courseId: paramCourseId, lessonId: paramLessonId } = useParams<{
    courseId?: string;
    lessonId?: string;
  }>();
  const navigate = useNavigate();

  // Normalize route params: if route is /lesson/:lessonId, paramLessonId is populated.
  // Resolve context from curriculum catalog if courseId was not specified in the URL.
  const resolvedContext = useMemo(() => {
    const targetId = paramLessonId || 'les-4-2';
    return findLessonContext(targetId);
  }, [paramLessonId]);

  const effectiveCourseId =
    paramCourseId || resolvedContext?.course?.id || 'cloud-collaboration-systems';
  const effectiveLessonId = paramLessonId || 'les-4-2';

  const [lesson, setLesson] = useState<LessonDetail | null>(() =>
    getMockLessonDetail(effectiveLessonId, effectiveCourseId)
  );
  const [course, setCourse] = useState<Course | null>(() =>
    resolvedContext?.course || getCourseById(effectiveCourseId)
  );
  const [, setCourseProgress] = useState<CourseProgressResponse | null>(null);
  const [quizDetail, setQuizDetail] = useState<QuizDetail | null>(() =>
    effectiveLessonId === 'les-4-2' ? LESSON_4_2_QUIZ : null
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'video' | 'notes' | 'lab' | 'quiz'>('video');
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const [isAiToolsOpen, setIsAiToolsOpen] = useState(false);
  const [activeCodeSnippet, setActiveCodeSnippet] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  };

  // Local completed lessons tracker for instant UI responsiveness
  const [completedLessonMap, setCompletedLessonMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {
      'les-1-1': true,
      'les-1-2': true,
      'les-1-3': true,
      'les-2-1': true,
      'les-2-2': true,
      'les-3-1': true,
      'les-4-1': true,
    };
    return initial;
  });

  // Load lesson & course context with full error-fallback tolerance
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const [lessonRes, courseRes] = await Promise.allSettled([
          LessonService.getLesson(effectiveCourseId, effectiveLessonId),
          CourseService.getCourse(effectiveCourseId),
        ]);

        if (!isMounted) return;

        if (lessonRes.status === 'fulfilled' && lessonRes.value) {
          setLesson(lessonRes.value);
          const code =
            lessonRes.value.exercise?.initialJs || lessonRes.value.exercise?.initialHtml || '';
          if (code) setActiveCodeSnippet(code);
        } else {
          // Graceful fallback to rich mock lesson
          const fallbackLesson = getMockLessonDetail(effectiveLessonId, effectiveCourseId);
          setLesson(fallbackLesson);
          const code =
            fallbackLesson.exercise?.initialJs || fallbackLesson.exercise?.initialHtml || '';
          if (code) setActiveCodeSnippet(code);
        }

        if (courseRes.status === 'fulfilled' && courseRes.value) {
          setCourse(courseRes.value);
        } else {
          setCourse(resolvedContext?.course || getCourseById(effectiveCourseId));
        }

        // Fetch course progress in non-blocking manner
        try {
          const prog = await ProgressService.getCourseProgress(effectiveCourseId);
          if (isMounted && prog) {
            setCourseProgress(prog);
            if (prog.completedLessonIds) {
              setCompletedLessonMap((prev) => {
                const updated = { ...prev };
                prog.completedLessonIds.forEach((id) => (updated[id] = true));
                return updated;
              });
            }
          }
        } catch {
          // Local fallback progress is active
        }

        // Load quiz if applicable
        if (effectiveLessonId === 'les-4-2') {
          setQuizDetail(LESSON_4_2_QUIZ);
        } else {
          try {
            const q = await QuizService.getQuiz(effectiveLessonId);
            if (isMounted) setQuizDetail(q);
          } catch {
            setQuizDetail(null);
          }
        }
      } catch (err: any) {
        console.warn('Workspace sync notification:', err?.message || err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [effectiveCourseId, effectiveLessonId, resolvedContext]);

  // Handle Mark as Complete
  const handleToggleComplete = async () => {
    if (isCompleting) return;
    const currentlyCompleted = !!completedLessonMap[effectiveLessonId];
    const nextStatus = !currentlyCompleted;

    try {
      setIsCompleting(true);
      setCompletedLessonMap((prev) => ({
        ...prev,
        [effectiveLessonId]: nextStatus,
      }));

      // Fire server update asynchronously if user is enrolled
      try {
        await LessonService.markComplete(effectiveCourseId, effectiveLessonId);
      } catch {
        // Fallback local update
      }

      showToast(
        nextStatus
          ? `✓ Completed: "${lesson?.title || 'Roles and permissions'}"`
          : `Marked as incomplete: "${lesson?.title || 'Roles and permissions'}"`
      );
    } finally {
      setIsCompleting(false);
    }
  };

  // Find previous and next lessons from course syllabus
  const { prevLesson, nextLesson, allLessonsFlat } = useMemo(() => {
    const list: Array<{ id: string; title: string; moduleTitle: string; type: string }> = [];
    if (course?.modules) {
      course.modules.forEach((mod) => {
        if (mod.lessons) {
          mod.lessons.forEach((l) => {
            list.push({
              id: l.id,
              title: l.title,
              moduleTitle: mod.title,
              type: l.type,
            });
          });
        }
      });
    }

    const currentIndex = list.findIndex((l) => l.id === effectiveLessonId);
    return {
      prevLesson: currentIndex > 0 ? list[currentIndex - 1] : null,
      nextLesson: currentIndex >= 0 && currentIndex < list.length - 1 ? list[currentIndex + 1] : null,
      allLessonsFlat: list,
    };
  }, [course, effectiveLessonId]);

  // Calculate dynamic progress
  const completedCount = useMemo(() => {
    return allLessonsFlat.filter((l) => !!completedLessonMap[l.id]).length;
  }, [allLessonsFlat, completedLessonMap]);

  const completionPercentage = useMemo(() => {
    if (allLessonsFlat.length === 0) return 60;
    return Math.round((completedCount / allLessonsFlat.length) * 100);
  }, [completedCount, allLessonsFlat.length]);

  const isCurrentCompleted = !!completedLessonMap[effectiveLessonId];

  const handleNavigateLesson = (targetLessonId: string) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
    // Preserve routing convention: if in /courses/... navigate there, else /lesson/...
    if (paramCourseId) {
      navigate(`/courses/${paramCourseId}/learn/${targetLessonId}`);
    } else {
      navigate(`/lesson/${targetLessonId}`);
    }
  };

  if (isLoading && !lesson) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 font-tight">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold tracking-tight text-slate-900">MEDIA VANGUARD</span>
          </div>
          <p className="mono text-xs text-slate-500">Initializing Interactive Lesson Workspace...</p>
          <StudioBarLoader color="blue" />
          <StudioSkeleton hasAvatar={false} lines={3} />
        </div>
      </div>
    );
  }

  const courseTitle = course?.title || 'Course';
  const moduleTitle = lesson?.moduleTitle || 'Module';
  const lessonTitle = lesson?.title || 'Lesson';

  return (
    <div className="lesson-page min-h-screen bg-[#f8fafc] text-slate-900 selection:bg-[#d4fb52] selection:text-[#0d0d0d] font-tight flex flex-col">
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

      {/* Top Studio Workspace Header */}
      <header className="h-16 bg-white border-b border-slate-200/90 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        {/* Left: Brand & Breadcrumb */}
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          <Link
            to={paramCourseId ? `/courses/${paramCourseId}` : `/courses`}
            className="flex items-center gap-2 p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Back to Course Overview"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-semibold mono">Back</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <Link to="/" className="flex items-center gap-2 hover:opacity-85 transition-opacity shrink-0">
            <svg width="20" height="16" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold tracking-tight text-sm hidden md:inline">MEDIA VANGUARD</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 hidden md:block" />

          {/* Breadcrumb Info */}
          <div className="min-w-0 truncate">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
              <Link
                to={paramCourseId ? `/courses/${paramCourseId}` : '/courses'}
                className="hover:text-slate-900 truncate"
              >
                {courseTitle}
              </Link>
              <span>·</span>
              <span className="truncate">{moduleTitle}</span>
            </div>
            <h1 className="text-xs md:text-sm font-bold text-slate-900 truncate">
              {lessonTitle}
            </h1>
          </div>
        </div>

        {/* Right: Controls & AI Actions */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {/* Progress Pill */}
          <div className="hidden lg:flex items-center gap-2.5 bg-slate-100/90 border border-slate-200/80 px-3 py-1.5 rounded-full">
            <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#2f8cf0] h-full rounded-full transition-all duration-300"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-slate-700">{completionPercentage}% done</span>
          </div>

          {/* Mark Complete Toggle */}
          <button
            onClick={handleToggleComplete}
            disabled={isCompleting}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              isCurrentCompleted
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                : 'bg-[#0d0d0d] hover:bg-black border-[#0d0d0d] text-white shadow-xs'
            }`}
            title={isCurrentCompleted ? 'Mark as Incomplete' : 'Mark as Completed'}
          >
            {isCurrentCompleted ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-[#d4fb52]" />
            )}
            <span>{isCurrentCompleted ? 'Completed' : 'Mark complete'}</span>
          </button>

          {/* Previous / Next Arrow Steppers */}
          <div className="flex items-center gap-0.5 border border-slate-200 rounded-lg p-0.5 bg-white">
            <button
              onClick={() => prevLesson && handleNavigateLesson(prevLesson.id)}
              disabled={!prevLesson}
              title={prevLesson ? `Previous: ${prevLesson.title}` : 'No previous lesson'}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => nextLesson && handleNavigateLesson(nextLesson.id)}
              disabled={!nextLesson}
              title={nextLesson ? `Next: ${nextLesson.title}` : 'No next lesson'}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* AI Learning Tools Pill */}
          <button
            onClick={() => setIsAiToolsOpen(true)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer min-h-[36px]"
            title="Generate AI Lesson Summary, Glossary & Practice Quizzes"
          >
            <BookOpen className="w-3.5 h-3.5 text-violet-600" />
            <span>AI Tools</span>
          </button>

          {/* Ask Media Vanguard AI Tutor Pill */}
          <button
            onClick={() => setIsTutorOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#d4fb52] hover:bg-[#c2ea00] text-[#0d0d0d] shadow-xs transition-all cursor-pointer min-h-[36px]"
            title="Ask Media Vanguard AI Tutor questions regarding this lesson"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0d0d0d]" />
            <span>Vanguard AI</span>
          </button>

          {/* Syllabus Drawer Toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center p-2 rounded-lg border transition-colors cursor-pointer ${
              sidebarOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Toggle Curriculum Outline"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Main Lesson Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Studio Pill Tab Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Workspace Mode:
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                  <Video className="w-3 h-3 text-sky-600" />
                  Video & Policy Lab
                </span>
                <span className="text-xs text-slate-400">· {lesson?.durationMinutes || 5} min read & watch</span>
              </div>

              {/* Mode Tabs */}
              <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-full text-xs font-semibold">
                <button
                  onClick={() => setActiveTab('video')}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'video'
                      ? 'bg-[#0d0d0d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Interactive Video</span>
                </button>

                <button
                  onClick={() => setActiveTab('notes')}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'notes'
                      ? 'bg-[#0d0d0d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Lesson Guide & Matrix</span>
                </button>

                <button
                  onClick={() => setActiveTab('lab')}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'lab'
                      ? 'bg-[#0d0d0d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>RBAC Policy Lab</span>
                </button>

                <button
                  onClick={() => setActiveTab('quiz')}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'quiz'
                      ? 'bg-[#0d0d0d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Knowledge Check</span>
                </button>
              </div>
            </div>

            {/* TAB 1: Interactive Video + Quick Takeaways */}
            {activeTab === 'video' && (
              <div className="space-y-6">
                {/* 16:9 Video Canvas Frame */}
                <div className="w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-md bg-black relative">
                  <InteractiveVideoPlayer
                    videoUrl={
                      lesson?.videoUrl ||
                      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                    }
                    subtitles={lesson?.subtitles}
                    markers={lesson?.markers}
                    onEnded={() => {
                      if (!isCurrentCompleted) {
                        handleToggleComplete();
                      }
                    }}
                  />
                </div>

                {/* Lesson Context Header Card */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono text-xs font-bold text-slate-500 uppercase">
                        Module 4 · Lesson 2
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        5 minutes duration
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="text-xs text-slate-600">
                        Instructor: <strong>Dr. K. Asante</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          showToast('Lesson URL copied to clipboard');
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        title="Share Lesson Link"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => showToast('Lesson bookmarked in your studio notebook')}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        title="Bookmark Lesson"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    {lessonTitle}
                  </h2>
                  <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                    {lesson?.description ||
                      'Master Role-Based Access Control (RBAC), permission inheritance, and the principle of least privilege across enterprise cloud workspaces and team directories.'}
                  </p>

                  {/* 3 Core Architecture Takeaways Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2">
                      <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                        <Users className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Role Grouping
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Assign privileges to roles (Viewer, Editor, Admin) rather than individual user accounts.
                      </p>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Least Privilege
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Grant the minimum necessary access required for a team member to fulfill their responsibilities.
                      </p>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Audit Deprovisioning
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Promptly revoke credentials when personnel transition roles to prevent latent data exposure.
                      </p>
                    </div>
                  </div>

                  {/* Role Matrix Preview */}
                  <div className="pt-2">
                    <button
                      onClick={() => setActiveTab('notes')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800 transition-colors cursor-pointer"
                    >
                      <span>Explore Full Workspace Permissions Matrix & ISO 27001 Guide</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Comprehensive Lesson Notes & Role Matrix */}
            {activeTab === 'notes' && (
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xs">
                <div>
                  <span className="mono text-xs font-bold text-slate-500 uppercase">
                    Comprehensive Curriculum Notes
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
                    Roles, Permissions & Cloud Access Governance
                  </h2>
                </div>

                {/* Role Matrix Table */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-600" />
                    <span>Cloud Workspace Role Hierarchy Matrix</span>
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/80 text-slate-700 font-semibold border-b border-slate-200">
                          <th className="p-3">Workspace Role</th>
                          <th className="p-3">Read / View</th>
                          <th className="p-3">Create / Edit</th>
                          <th className="p-3">Manage Members</th>
                          <th className="p-3">Billing & Deletion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            <span>Workspace Owner</span>
                          </td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full</td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full</td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full</td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full Authority</td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-violet-500" />
                            <span>Workspace Admin</span>
                          </td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full</td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full</td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Allowed</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Restricted</td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors bg-sky-50/30">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-sky-500" />
                            <span>Contributor / Editor</span>
                          </td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Full</td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Allowed</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span>Viewer</span>
                          </td>
                          <td className="p-3 text-emerald-600 font-bold">✓ Read-Only</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-slate-400" />
                            <span>External Guest</span>
                          </td>
                          <td className="p-3 text-sky-700 font-semibold">Single Resource</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Restricted</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                          <td className="p-3 text-slate-400 font-medium">✗ Denied</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Formatted Text Content */}
                <div className="pt-4 border-t border-slate-200 text-sm text-slate-700 leading-relaxed space-y-4">
                  <h3 className="text-base font-bold text-slate-900">
                    Why RBAC Matters for Distributed Engineering Teams
                  </h3>
                  <p>
                    In collaborative cloud environments, data leakage and accidental deletion
                    frequently occur not from external attackers, but from over-privileged internal
                    accounts. By assigning rights strictly to verified roles rather than directly to
                    individuals, organizations avoid "privilege creep"—the gradual accumulation of
                    unnecessary access rights as engineers transition across different teams.
                  </p>

                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                    <span className="text-xs font-bold uppercase text-amber-800 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-700" />
                      Security Compliance Standard
                    </span>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      ISO 27001 and SOC 2 require continuous quarterly access reviews. All dormant
                      accounts inactive for more than 90 days must be automatically de-provisioned.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Interactive RBAC Policy Lab (Code Playground) */}
            {activeTab === 'lab' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-2">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      {lesson?.exercise?.title || 'Workspace RBAC Policy Simulator'}
                    </h3>
                  </div>
                  <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
                    {lesson?.exercise?.instructions ||
                      'Examine how role bindings are evaluated against resource requests. Change the active role in the simulation or edit the policy definition to test access grants.'}
                  </p>
                </div>

                <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md">
                  <CodePlayground exercise={lesson?.exercise} />
                </div>
              </div>
            )}

            {/* TAB 4: Knowledge Check Quiz */}
            {activeTab === 'quiz' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-1">
                  <span className="mono text-xs font-bold text-slate-500 uppercase">
                    Interactive Checkpoint
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Roles & Permissions Assessment
                  </h3>
                  <p className="text-xs text-slate-600">
                    Answer the multiple-choice questions to confirm your understanding and earn completion credits.
                  </p>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 shadow-xs">
                  {quizDetail ? (
                    <LessonQuizPanel
                      quiz={quizDetail}
                      onPassed={() => {
                        if (!isCurrentCompleted) {
                          handleToggleComplete();
                        }
                      }}
                    />
                  ) : (
                    <div className="py-12 text-center space-y-2">
                      <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-sm font-semibold text-slate-700">No active quiz assigned to this lesson.</p>
                      <button
                        onClick={() => setActiveTab('video')}
                        className="text-xs text-sky-600 font-bold hover:underline"
                      >
                        Return to Video
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Lesson Navigation Bar */}
            <div className="pt-8 pb-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200">
              <div className="text-xs text-slate-500">
                {prevLesson ? (
                  <button
                    onClick={() => handleNavigateLesson(prevLesson.id)}
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous: {prevLesson.title}</span>
                  </button>
                ) : (
                  <span>First lesson in course</span>
                )}
              </div>

              {nextLesson ? (
                <button
                  onClick={() => handleNavigateLesson(nextLesson.id)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0d0d0d] hover:bg-black text-[#d4fb52] text-xs font-bold shadow-md transition-all cursor-pointer"
                >
                  <span>Continue to Next: {nextLesson.title}</span>
                  <ChevronRight className="w-4 h-4 text-[#d4fb52]" />
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full border border-emerald-200">
                  <Award className="w-4 h-4" />
                  <span>Syllabus Completed!</span>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Right Course Syllabus Sidebar & Mobile Slide-out Drawer */}
        {sidebarOpen && (
          <>
            {/* Mobile Backdrop */}
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden transition-opacity"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside
              aria-label="Course Syllabus Outline"
              className="fixed inset-y-0 right-0 z-50 w-full sm:w-80 max-w-[85vw] md:max-w-none md:static md:z-20 md:w-80 lg:w-96 bg-white border-l border-slate-200 flex flex-col h-full shrink-0 shadow-2xl md:shadow-none transition-all"
            >
              {/* Sidebar Header */}
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
                <div>
                  <span className="mono text-[10px] font-bold uppercase text-slate-500">
                    Curriculum Outline
                  </span>
                  <h3 className="text-xs font-extrabold text-slate-900 truncate max-w-[200px] sm:max-w-[220px]">
                    {courseTitle}
                  </h3>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Collapse Outline"
                  aria-label="Collapse curriculum outline"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

            {/* Sidebar Progress Tracker */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-medium">
                {completedCount} of {allLessonsFlat.length} completed
              </span>
              <span className="font-bold text-slate-900">{completionPercentage}%</span>
            </div>

            {/* Modules and Lessons List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {course?.modules?.map((mod, mIdx) => (
                <div key={mod.id || mIdx} className="space-y-1.5">
                  <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>
                      Mod {mIdx + 1}: {mod.title}
                    </span>
                    <span className="mono text-[10px] text-slate-400">{mod.durationHours}h</span>
                  </div>

                  <div className="space-y-1">
                    {mod.lessons?.map((les) => {
                      const isActive = les.id === effectiveLessonId;
                      const isLesCompleted = !!completedLessonMap[les.id];

                      return (
                        <button
                          key={les.id}
                          onClick={() => handleNavigateLesson(les.id)}
                          className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl text-left text-xs transition-all cursor-pointer ${
                            isActive
                              ? 'bg-[#0d0d0d] text-white shadow-xs font-semibold'
                              : 'text-slate-700 hover:bg-slate-100/90 border border-transparent'
                          }`}
                        >
                          {isLesCompleted ? (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-[#d4fb52]' : 'text-emerald-500'
                              }`}
                            />
                          ) : isActive ? (
                            <Circle className="w-4 h-4 text-[#d4fb52] fill-[#d4fb52]/20 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}

                          <div className="flex-1 min-w-0">
                            <div className="truncate">{les.title}</div>
                            <div
                              className={`text-[10px] flex items-center gap-1.5 mt-0.5 ${
                                isActive ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              <span className="capitalize">{les.type}</span>
                              <span>·</span>
                              <span>{les.durationMinutes}m</span>
                              {isActive && (
                                <span className="ml-auto font-mono text-[9px] bg-[#d4fb52] text-[#0d0d0d] px-1.5 py-0.2 rounded-full font-bold">
                                  PLAYING
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </>
      )}
      </div>

      {/* Gloria AI Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        context={{
          courseId: effectiveCourseId,
          courseTitle,
          moduleId: lesson?.moduleId || 'mod-4',
          moduleTitle,
          lessonId: effectiveLessonId,
          lessonTitle,
          lessonText: lesson?.content || lesson?.description || '',
          exerciseInstructions: lesson?.exercise?.instructions,
          currentCode: activeCodeSnippet,
        }}
      />

      {/* Lesson AI Tools Modal */}
      <LessonAiToolsModal
        isOpen={isAiToolsOpen}
        onClose={() => setIsAiToolsOpen(false)}
        courseId={effectiveCourseId}
        lessonId={effectiveLessonId}
        lessonTitle={lessonTitle}
        lessonContent={lesson?.content || lesson?.description || ''}
        currentCode={activeCodeSnippet}
      />
    </div>
  );
};

export default LessonLearningPage;
