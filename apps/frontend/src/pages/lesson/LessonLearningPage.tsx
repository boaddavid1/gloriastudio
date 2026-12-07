import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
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
  Lock,
  Clock,
  Share2,
  Bookmark,
  Terminal,
  Copy,
  Captions,
} from 'lucide-react';
import { LessonDetail, QuizDetail, UserRole } from '@elearning/shared';
import { useAuth } from '../../context/AuthContext';
import { LessonService } from '../../services/lessonService';
import { CourseService } from '../../services/courseService';
import { QuizService } from '../../services/quizService';
import { ProgressService, CourseProgressResponse } from '../../services/progressService';
import {
  getCourseDetailPath,
  getCoursesCatalogPath,
  getLessonLearnPath,
  isStudentPortalContext,
} from '../../utils/portalPaths';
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

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={idx} className="font-bold text-slate-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
}

function renderStructuredNotes(markdown: string): React.ReactNode {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      blocks.push(
        <ol key={`${keyPrefix}-ol`} className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`b-${index}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`b-${index}`);
      blocks.push(
        <h3 key={`h3-${index}`} className="text-base font-bold text-slate-900 pt-2">
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith('## ')) {
      flushList(`b-${index}`);
      blocks.push(
        <h2 key={`h2-${index}`} className="text-lg font-extrabold text-slate-900 tracking-tight pt-2">
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('# ')) {
      flushList(`b-${index}`);
      blocks.push(
        <h2 key={`h1-${index}`} className="text-xl font-extrabold text-slate-900 tracking-tight pt-1">
          {line.slice(2)}
        </h2>
      );
    } else if (/^[-*]\s+/.test(line)) {
      if (listItems.length > 0 && listOrdered) flushList(`b-${index}`);
      listOrdered = false;
      listItems.push(line.replace(/^[-*]\s+/, ''));
    } else if (/^\d+\.\s+/.test(line)) {
      if (listItems.length > 0 && !listOrdered) flushList(`b-${index}`);
      listOrdered = true;
      listItems.push(line.replace(/^\d+\.\s+/, ''));
    } else {
      flushList(`b-${index}`);
      blocks.push(
        <p key={`p-${index}`} className="text-sm text-slate-700 leading-relaxed">
          {renderInlineBold(line)}
        </p>
      );
    }
  });

  flushList('end');
  return blocks;
}

export const LessonLearningPage: React.FC = () => {
  const { courseId: paramCourseId, lessonId: paramLessonId } = useParams<{
    courseId?: string;
    lessonId?: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const inStudentPortal = isStudentPortalContext(user?.role, location.pathname);
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');

  // Normalize route params: if route is /lesson/:lessonId, paramLessonId is populated.
  // Resolve context from curriculum catalog if courseId was not specified in the URL.
  const resolvedContext = useMemo(() => {
    const targetId = paramLessonId || 'les-4-2';
    return findLessonContext(targetId);
  }, [paramLessonId]);

  const effectiveLessonId = paramLessonId || 'les-4-2';
  const initialCourseId = paramCourseId || resolvedContext?.course?.id || '';

  const [activeCourseId, setActiveCourseId] = useState<string>(initialCourseId);
  const [lesson, setLesson] = useState<LessonDetail | null>(() =>
    resolvedContext || effectiveLessonId === 'les-4-2'
      ? getMockLessonDetail(effectiveLessonId, initialCourseId || 'cloud-collaboration-systems')
      : null
  );
  const [course, setCourse] = useState<Course | null>(() =>
    resolvedContext?.course || (initialCourseId ? getCourseById(initialCourseId) : null)
  );
  const [courseProgress, setCourseProgress] = useState<CourseProgressResponse | null>(null);
  const [localPassedQuizIds, setLocalPassedQuizIds] = useState<Record<number, boolean>>({});
  const [quizDetail, setQuizDetail] = useState<QuizDetail | null>(() =>
    effectiveLessonId === 'les-4-2' ? LESSON_4_2_QUIZ : null
  );

  const [isLoading, setIsLoading] = useState<boolean>(() => !resolvedContext && effectiveLessonId !== 'les-4-2');
  const [accessError, setAccessError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'video' | 'notes' | 'lab' | 'quiz'>(() => {
    if (requestedTab === 'quiz') return 'quiz';
    if (requestedTab === 'notes') return 'notes';
    if (requestedTab === 'lab') return 'lab';
    return resolvedContext || effectiveLessonId === 'les-4-2' ? 'video' : 'notes';
  });
  const initializedTabForLessonRef = useRef<string | null>(null);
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
    setAccessError(null);
    if (!resolvedContext && effectiveLessonId !== 'les-4-2') {
      setIsLoading(true);
    }

    async function loadData() {
      try {
        let fetchedLesson: LessonDetail | null = null;
        let lessonError: any = null;

        try {
          fetchedLesson = initialCourseId
            ? await LessonService.getLesson(initialCourseId, effectiveLessonId)
            : await LessonService.getLessonById(effectiveLessonId);
        } catch (err: any) {
          lessonError = err;
        }

        if (!isMounted) return;

        if (lessonError?.status === 403) {
          setAccessError(
            lessonError.message || 'Please enroll in this course to access full lesson materials.'
          );
          if (initialCourseId) {
            try {
              const restrictedCourse = await CourseService.getCourse(initialCourseId);
              if (isMounted) setCourse(restrictedCourse);
            } catch {
              // ignore
            }
          }
          return;
        }

        const resolvedCourseId =
          fetchedLesson?.courseId || initialCourseId || 'cloud-collaboration-systems';
        setActiveCourseId(resolvedCourseId);

        let fetchedCourse: Course | null = null;
        if (resolvedCourseId) {
          try {
            fetchedCourse = await CourseService.getCourse(resolvedCourseId);
          } catch {
            fetchedCourse = resolvedContext?.course || getCourseById(resolvedCourseId);
          }
        }

        if (!isMounted) return;

        if (fetchedCourse) {
          setCourse(fetchedCourse);
        }

        if (fetchedLesson) {
          setLesson(fetchedLesson);
          const code =
            fetchedLesson.exercise?.initialJs || fetchedLesson.exercise?.initialHtml || '';
          if (code) setActiveCodeSnippet(code);
        } else {
          // Try constructing lesson detail from fetchedCourse modules if available
          let courseModuleMatch: { mod: any; les: any; mIdx: number; lIdx: number } | null = null;
          if (fetchedCourse?.modules) {
            for (let mIdx = 0; mIdx < fetchedCourse.modules.length; mIdx++) {
              const mod = fetchedCourse.modules[mIdx];
              const lIdx = mod.lessons?.findIndex((l) => l.id === effectiveLessonId) ?? -1;
              if (lIdx >= 0 && mod.lessons) {
                courseModuleMatch = { mod, les: mod.lessons[lIdx], mIdx, lIdx };
                break;
              }
            }
          }

          if (courseModuleMatch && fetchedCourse) {
            const { mod, les, mIdx, lIdx } = courseModuleMatch;
            const constructed: LessonDetail = {
              id: les.id,
              moduleId: mod.id || `mod-${mIdx + 1}`,
              courseId: fetchedCourse.id,
              courseTitle: fetchedCourse.title,
              moduleTitle: mod.title,
              lessonOrder: lIdx + 1,
              title: les.title,
              slug: les.id,
              description: mod.description || fetchedCourse.tagline || '',
              durationMinutes: les.durationMinutes || 15,
              type: (les.type as any) || (mod.videoUrl ? 'video' : 'reading'),
              videoUrl: mod.videoUrl || undefined,
              documentUrl: mod.documentUrl || undefined,
              documentName: mod.documentName || undefined,
              labProject: mod.labProject || undefined,
              content: (les as any).content || mod.lectureNotes || mod.description || '',
              isPublished: true,
              isCompleted: false,
              subtitles: [],
              markers: [],
            };
            setLesson(constructed);
          } else {
            // Graceful fallback to safe mock lesson (never crashes even if MOCK_COURSES is empty)
            const fallbackLesson = getMockLessonDetail(effectiveLessonId, resolvedCourseId);
            setLesson(fallbackLesson);
            const code =
              fallbackLesson.exercise?.initialJs || fallbackLesson.exercise?.initialHtml || '';
            if (code) setActiveCodeSnippet(code);
          }
        }

        // Fetch course progress in non-blocking manner
        if (resolvedCourseId) {
          try {
            const prog = await ProgressService.getCourseProgress(resolvedCourseId);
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
        }

        // Load quiz if applicable (supports quiz id, module id, or lesson id)
        if (effectiveLessonId === 'les-4-2') {
          setQuizDetail(LESSON_4_2_QUIZ);
        } else {
          const quizLookupKey =
            fetchedLesson?.quiz?.id || fetchedLesson?.moduleId || effectiveLessonId;
          try {
            const q = await QuizService.getQuiz(quizLookupKey);
            if (isMounted) setQuizDetail(q);
          } catch {
            if (quizLookupKey !== effectiveLessonId) {
              try {
                const qFallback = await QuizService.getQuiz(effectiveLessonId);
                if (isMounted) setQuizDetail(qFallback);
              } catch {
                if (isMounted) setQuizDetail(null);
              }
            } else if (isMounted) {
              setQuizDetail(null);
            }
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
  }, [initialCourseId, effectiveLessonId, resolvedContext]);

  // Default tab once the lesson payload resolves: honor ?tab= query param, else Video if lecture video exists, else Material/Notes
  useEffect(() => {
    if (!lesson) return;
    if (initializedTabForLessonRef.current !== lesson.id) {
      initializedTabForLessonRef.current = lesson.id;
      if (requestedTab === 'quiz' || requestedTab === 'notes' || requestedTab === 'lab' || requestedTab === 'video') {
        setActiveTab(requestedTab);
      } else {
        setActiveTab(lesson.videoUrl && lesson.videoUrl.trim().length > 0 ? 'video' : 'notes');
      }
    }
  }, [lesson, requestedTab]);

  // Sync active tab when query param changes (e.g., ?tab=quiz)
  useEffect(() => {
    if (requestedTab === 'quiz' || requestedTab === 'notes' || requestedTab === 'lab' || requestedTab === 'video') {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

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
        await LessonService.markComplete(activeCourseId || 'default', effectiveLessonId, nextStatus);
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
  const { prevLesson, nextLesson, allLessonsFlat, currentModuleIndex } = useMemo(() => {
    const list: Array<{ id: string; title: string; moduleTitle: string; moduleIndex: number; type: string }> = [];
    if (course?.modules) {
      course.modules.forEach((mod, mIdx) => {
        if (mod.lessons) {
          mod.lessons.forEach((l) => {
            list.push({
              id: l.id,
              title: l.title,
              moduleTitle: mod.title,
              moduleIndex: mIdx,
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
      currentModuleIndex: currentIndex >= 0 ? list[currentIndex].moduleIndex : 0,
    };
  }, [course, effectiveLessonId]);

  const isCurrentModuleQuizPassed = useMemo(() => {
    if (!quizDetail) return true;
    return Boolean(
      quizDetail.latestAttempt?.passed ||
        (lesson?.quiz as any)?.isPassed ||
        localPassedQuizIds[quizDetail.id] ||
        courseProgress?.passedQuizIds?.includes(quizDetail.id)
    );
  }, [quizDetail, lesson?.quiz, localPassedQuizIds, courseProgress?.passedQuizIds]);

  const isCourseFullyCompleted = useMemo(() => {
    if (courseProgress && typeof courseProgress.courseCompleted === 'boolean') {
      return courseProgress.courseCompleted;
    }
    return isCurrentModuleQuizPassed;
  }, [courseProgress, isCurrentModuleQuizPassed]);

  // Calculate dynamic progress
  const completedCount = useMemo(() => {
    return allLessonsFlat.filter((l) => !!completedLessonMap[l.id]).length;
  }, [allLessonsFlat, completedLessonMap]);

  const completionPercentage = useMemo(() => {
    if (courseProgress && typeof courseProgress.progressPercentage === 'number') {
      return courseProgress.progressPercentage;
    }
    if (allLessonsFlat.length === 0) return 60;
    return Math.round((completedCount / allLessonsFlat.length) * 100);
  }, [courseProgress, completedCount, allLessonsFlat.length]);

  const isCurrentCompleted = !!completedLessonMap[effectiveLessonId];

  const getCertificatesTargetUrl = (overrideCourseId?: string) => {
    const cid = overrideCourseId || paramCourseId || activeCourseId || course?.id || '';
    return cid
      ? `/student/dashboard?view=certificates&courseId=${encodeURIComponent(cid)}&claim=1`
      : '/student/dashboard?view=certificates';
  };

  const handleGoToCertificates = (overrideCourseId?: string) => {
    if (user && user.role !== UserRole.STUDENT) {
      showToast('Quiz passed! Switch to a student account to claim a course certificate.');
      return;
    }
    navigate(getCertificatesTargetUrl(overrideCourseId));
  };

  const handleNavigateLesson = (targetLessonId: string, targetModuleIndex?: number) => {
    const resolvedTargetModIndex =
      typeof targetModuleIndex === 'number'
        ? targetModuleIndex
        : allLessonsFlat.find((l) => l.id === targetLessonId)?.moduleIndex;

    if (
      typeof resolvedTargetModIndex === 'number' &&
      resolvedTargetModIndex > currentModuleIndex &&
      quizDetail &&
      !isCurrentModuleQuizPassed
    ) {
      setActiveTab('quiz');
      showToast('Compulsory quiz required: pass this module quiz (80%+) to unlock the next module.');
      return;
    }

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
    const navCourseId = paramCourseId || activeCourseId;
    navigate(getLessonLearnPath(targetLessonId, navCourseId, user?.role, location.pathname));
  };

  if (isLoading && !lesson) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 font-tight">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold tracking-tight text-slate-900">VANGUARD STUDIO</span>
          </div>
          <p className="mono text-xs text-slate-500">Initializing Interactive Lesson Workspace...</p>
          <StudioBarLoader color="blue" />
          <StudioSkeleton hasAvatar={false} lines={3} />
        </div>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-tight">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">
            {accessError.toLowerCase().includes('quiz')
              ? 'Compulsory Module Quiz Required'
              : 'Course Enrollment Required'}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">{accessError}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={
                activeCourseId
                  ? getCourseDetailPath(activeCourseId, user?.role, location.pathname)
                  : getCoursesCatalogPath(user?.role, location.pathname)
              }
              className="px-4 py-2 rounded-full bg-[#0d0d0d] text-[#d4fb52] text-xs font-bold hover:bg-black transition-colors"
            >
              {activeCourseId
                ? accessError.toLowerCase().includes('quiz')
                  ? 'Return to Course & Complete Quiz'
                  : 'Go to Course & Enroll'
                : 'Browse Courses'}
            </Link>
            <Link
              to={getCoursesCatalogPath(user?.role, location.pathname)}
              className="px-4 py-2 rounded-full border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              All Courses
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const courseTitle = course?.title || lesson?.courseTitle || 'Course';
  const moduleTitle = lesson?.moduleTitle || 'Module';
  const lessonTitle = lesson?.title || 'Lesson';
  const resolvedCourseLink =
    paramCourseId || activeCourseId
      ? getCourseDetailPath(paramCourseId || activeCourseId, user?.role, location.pathname)
      : getCoursesCatalogPath(user?.role, location.pathname);
  const hasVideo = Boolean(lesson?.videoUrl && lesson.videoUrl.trim().length > 0);
  const hasExercise = Boolean(lesson?.exercise) || effectiveLessonId === 'les-4-2';
  const hasQuiz = Boolean(quizDetail) || effectiveLessonId === 'les-4-2';
  const isPdfMaterial = Boolean(
    lesson?.documentUrl &&
      (/\.pdf($|\?)/i.test(lesson.documentUrl) || /\.pdf$/i.test(lesson.documentName || ''))
  );
  const extractedDocumentText = lesson?.documentContent?.trim() || '';
  const hasSeparateDocumentContent = Boolean(
    extractedDocumentText && extractedDocumentText !== (lesson?.content || '').trim()
  );
  const readableMaterialText = extractedDocumentText || lesson?.content?.trim() || '';
  const readableWordCount = readableMaterialText
    ? readableMaterialText.split(/\s+/).filter(Boolean).length
    : 0;
  const effectiveActiveTab = !hasVideo && activeTab === 'video' ? 'notes' : activeTab;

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
            to={resolvedCourseLink}
            className="flex items-center gap-2 p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Back to Course Overview"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-semibold mono">Back</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <Link
            to={inStudentPortal ? '/student/dashboard' : '/'}
            className="flex items-center gap-2 hover:opacity-85 transition-opacity shrink-0"
          >
            <svg width="20" height="16" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold tracking-tight text-sm hidden md:inline">VANGUARD STUDIO</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 hidden md:block" />

          {/* Breadcrumb Info */}
          <div className="min-w-0 truncate">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
              <Link
                to={resolvedCourseLink}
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

          {/* Ask Vanguard Studio AI Tutor Pill */}
          <button
            onClick={() => setIsTutorOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#d4fb52] hover:bg-[#c2ea00] text-[#0d0d0d] shadow-xs transition-all cursor-pointer min-h-[36px]"
            title="Ask Vanguard Studio AI Tutor questions regarding this lesson"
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
                  {hasVideo ? (
                    <>
                      <Video className="w-3 h-3 text-sky-600" />
                      <span>{effectiveLessonId === 'les-4-2' ? 'Video & Policy Lab' : 'Video & Study Notes'}</span>
                    </>
                  ) : (
                    <>
                      <FileText className="w-3 h-3 text-sky-600" />
                      <span>Uploaded Study Material</span>
                    </>
                  )}
                </span>
                <span className="text-xs text-slate-400">
                  · {lesson?.durationMinutes || 5} {hasVideo ? 'min read & watch' : 'min read'}
                </span>
              </div>

              {/* Mode Tabs */}
              <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-full text-xs font-semibold">
                {hasVideo && (
                  <button
                    onClick={() => setActiveTab('video')}
                    className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                      effectiveActiveTab === 'video'
                        ? 'bg-[#0d0d0d] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Interactive Video</span>
                  </button>
                )}

                <button
                  onClick={() => setActiveTab('notes')}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    effectiveActiveTab === 'notes'
                      ? 'bg-[#0d0d0d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{hasVideo ? 'Lecture Notes' : 'Course Material'}</span>
                </button>

                {hasExercise && (
                  <button
                    onClick={() => setActiveTab('lab')}
                    className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                      effectiveActiveTab === 'lab'
                        ? 'bg-[#0d0d0d] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>{effectiveLessonId === 'les-4-2' ? 'RBAC Policy Lab' : 'Code Lab'}</span>
                  </button>
                )}

                {hasQuiz && (
                  <button
                    onClick={() => setActiveTab('quiz')}
                    className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                      effectiveActiveTab === 'quiz'
                        ? 'bg-[#0d0d0d] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{!nextLesson ? 'Compulsory Final Quiz' : 'Compulsory Quiz'}</span>
                    {quizDetail && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                          isCurrentModuleQuizPassed
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : 'bg-amber-400/25 text-amber-600'
                        }`}
                      >
                        {isCurrentModuleQuizPassed ? '✓' : 'Required'}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* TAB 1: Interactive Video + Quick Takeaways (only when instructor added a video) */}
            {hasVideo && effectiveActiveTab === 'video' && (
              <div className="space-y-6">
                {/* 16:9 Video Canvas Frame */}
                <div className="w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-md bg-black relative">
                  <InteractiveVideoPlayer
                    videoUrl={lesson!.videoUrl!}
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
                        {moduleTitle} · Lesson {lesson?.lessonOrder || 1}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {lesson?.durationMinutes || 5} minutes duration
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="text-xs text-slate-600">
                        Instructor: <strong>{course?.instructorName || course?.instructor?.name || 'Course Faculty'}</strong>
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

                  {lesson?.documentUrl && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {lesson.documentName || 'Module Reading Material'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Attached Word / PDF study document for this module
                            </div>
                          </div>
                        </div>
                        <a
                          href={lesson.documentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 transition-colors"
                        >
                          Open Material
                        </a>
                      </div>

                      {extractedDocumentText ? (
                        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-indigo-600" />
                              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                                Document Content ({lesson.documentName || 'Reading Material'})
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                {extractedDocumentText.split(/\s+/).filter(Boolean).length} words
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(extractedDocumentText);
                                showToast('Extracted document content copied to clipboard');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer transition-colors"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy Document Text</span>
                            </button>
                          </div>
                          <div className="space-y-3">
                            {renderStructuredNotes(extractedDocumentText)}
                          </div>
                        </div>
                      ) : !lesson?.content ? (
                        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-800">
                          No selectable text was found inside {lesson.documentName || 'this document'}. Use <strong>Open Material</strong> above to view or download the original file.
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Transcribed Lecture Notes Preview when available */}
                  {lesson?.content && effectiveLessonId !== 'les-4-2' && (
                    <div className="mt-2 p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-indigo-600" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                            Video Lecture Notes &amp; Transcript
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('notes')}
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          <span>Read Full Notes</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {renderStructuredNotes(lesson.content)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: Comprehensive Lecture Notes & Uploaded Material */}
            {effectiveActiveTab === 'notes' && (
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="mono text-xs font-bold text-indigo-600 uppercase">
                        {hasVideo && lesson?.content
                          ? 'Auto-Transcribed Video Lecture Notes'
                          : lesson?.documentUrl
                          ? 'Uploaded Course Material'
                          : 'Lesson Study Material'}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="text-xs text-slate-500">
                        {moduleTitle} · {lesson?.durationMinutes || 5} min read
                      </span>
                      {(course?.instructorName || course?.instructor?.name) && (
                        <>
                          <span className="text-slate-300">|</span>
                          <span className="text-xs text-slate-500">
                            Instructor: <strong>{course?.instructorName || course?.instructor?.name}</strong>
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                      {lessonTitle}
                    </h2>
                  </div>

                  {readableMaterialText && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(readableMaterialText);
                        showToast('Material content copied to clipboard');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Content</span>
                    </button>
                  )}
                </div>

                {!hasVideo && lesson?.description && (
                  <p className="text-sm text-slate-600 leading-relaxed bg-slate-50/80 p-4 rounded-xl border border-slate-200/70">
                    {lesson.description}
                  </p>
                )}

                {lesson?.documentUrl && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {lesson.documentName || 'Course Reading Material (PDF / Word)'}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Uploaded module reading material
                            {readableWordCount > 0 ? ` · ${readableWordCount.toLocaleString()} words extracted` : ''}
                          </div>
                        </div>
                      </div>
                      <a
                        href={lesson.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 transition-colors"
                      >
                        Open / Download File ↗
                      </a>
                    </div>

                    {extractedDocumentText ? (
                      <div className="p-5 md:p-6 rounded-2xl bg-slate-50/70 border border-slate-200/90 space-y-4">
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-indigo-600" />
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                              Extracted Document Reader
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500">
                            {extractedDocumentText.split(/\s+/).filter(Boolean).length.toLocaleString()} words
                          </span>
                        </div>
                        <div className="space-y-4">
                          {renderStructuredNotes(extractedDocumentText)}
                        </div>
                      </div>
                    ) : !lesson?.content ? (
                      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-800">
                        No selectable text was found inside {lesson.documentName || 'this document'} (it may be blank or image-only). Use <strong>Open / Download File</strong> above to inspect the original file.
                      </div>
                    ) : null}

                    {isPdfMaterial && (
                      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                        <iframe
                          src={lesson.documentUrl}
                          title={lesson.documentName || lessonTitle}
                          className="w-full h-[600px] bg-white"
                        />
                      </div>
                    )}
                  </div>
                )}

                {lesson?.content && (!extractedDocumentText || hasSeparateDocumentContent) ? (
                  <div className="space-y-4">
                    {renderStructuredNotes(lesson.content)}

                    {hasVideo && lesson.subtitles && lesson.subtitles.length > 0 && (
                      <div className="mt-6 pt-5 border-t border-slate-200 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                          <Captions className="w-4 h-4 text-sky-600" />
                          <span>Timed WebVTT Captions ({lesson.subtitles[0].label})</span>
                        </div>
                        <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600 overflow-x-auto max-h-64 whitespace-pre-wrap">
                          {lesson.subtitles[0].vttContent}
                        </pre>
                      </div>
                    )}
                  </div>
                ) : !lesson?.content && !lesson?.documentUrl && !lesson?.description ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    No material content has been added for this module yet.
                  </div>
                ) : null}
              </div>
            )}

            {/* TAB 3: Interactive Policy / Code Lab */}
            {hasExercise && effectiveActiveTab === 'lab' && (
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

            {/* TAB 4: Compulsory Module / Final Course Quiz */}
            {hasQuiz && effectiveActiveTab === 'quiz' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="mono text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full uppercase">
                      {!nextLesson ? 'Compulsory Final Course Quiz' : 'Compulsory Module Quiz'}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      {isCurrentModuleQuizPassed ? '✓ Passed (80%+)' : '80%+ score required to proceed'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 pt-1">
                    {quizDetail?.title || 'Module Knowledge Check'}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {!nextLesson
                      ? 'Passing this compulsory final quiz (80%+) is required to complete the course and unlock your certificate.'
                      : 'Passing this compulsory module quiz (80%+) is required before moving to the next module.'}
                  </p>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 shadow-xs">
                  {quizDetail ? (
                    <LessonQuizPanel
                      key={quizDetail.id}
                      quiz={quizDetail}
                      onProceedToCertificate={
                        !nextLesson || isCourseFullyCompleted
                          ? () => handleGoToCertificates()
                          : undefined
                      }
                      certificateCtaLabel="Achieve Your Certificate →"
                      onPassed={async () => {
                        setLocalPassedQuizIds((prev) => ({
                          ...prev,
                          [quizDetail.id]: true,
                        }));
                        setCompletedLessonMap((prev) => ({
                          ...prev,
                          [effectiveLessonId]: true,
                        }));

                        const resolvedId = paramCourseId || activeCourseId || course?.id || '';
                        let updatedCourseCompleted = false;

                        if (resolvedId) {
                          if (!completedLessonMap[effectiveLessonId]) {
                            await LessonService.markComplete(resolvedId, effectiveLessonId, true).catch(
                              () => {}
                            );
                          }
                          try {
                            const updatedProg = await ProgressService.getCourseProgress(resolvedId);
                            setCourseProgress(updatedProg);
                            updatedCourseCompleted = Boolean(updatedProg?.courseCompleted);
                            window.dispatchEvent(
                              new CustomEvent('gloria:course-progress', { detail: updatedProg })
                            );
                            if ('BroadcastChannel' in window) {
                              const ch = new BroadcastChannel('gloria_course_progress');
                              ch.postMessage(updatedProg);
                              ch.close();
                            }
                          } catch {
                            window.dispatchEvent(
                              new CustomEvent('gloria:course-progress', {
                                detail: {
                                  courseId: resolvedId,
                                  lessonId: effectiveLessonId,
                                  isCompleted: true,
                                  passedQuizIds: [
                                    ...Object.keys(localPassedQuizIds).map(Number),
                                    quizDetail.id,
                                  ],
                                },
                              })
                            );
                          }
                        }

                        const shouldMoveToCertificates = !nextLesson || updatedCourseCompleted;
                        if (shouldMoveToCertificates) {
                          if (!user || user.role === UserRole.STUDENT) {
                            showToast('Quiz passed! Moving you to your certificate portal...');
                            navigate(getCertificatesTargetUrl(resolvedId));
                          } else {
                            showToast('Final quiz passed! Course progress updated.');
                          }
                        } else {
                          showToast('Compulsory Module Quiz passed! Next module unlocked.');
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
                    onClick={() => handleNavigateLesson(prevLesson.id, prevLesson.moduleIndex)}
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
                nextLesson.moduleIndex > currentModuleIndex && hasQuiz && !isCurrentModuleQuizPassed ? (
                  <button
                    onClick={() => {
                      setActiveTab('quiz');
                      showToast('Pass the compulsory module quiz before moving to the next module.');
                    }}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-md transition-all cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>Take Compulsory Module Quiz to Continue</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleNavigateLesson(nextLesson.id, nextLesson.moduleIndex)}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0d0d0d] hover:bg-black text-[#d4fb52] text-xs font-bold shadow-md transition-all cursor-pointer"
                  >
                    <span>Continue to Next: {nextLesson.title}</span>
                    <ChevronRight className="w-4 h-4 text-[#d4fb52]" />
                  </button>
                )
              ) : hasQuiz && !isCurrentModuleQuizPassed ? (
                <button
                  onClick={() => setActiveTab('quiz')}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0d0d0d] hover:bg-black text-[#d4fb52] text-xs font-bold shadow-md transition-all cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-[#d4fb52]" />
                  <span>Take Compulsory Final Quiz</span>
                </button>
              ) : isCourseFullyCompleted ? (
                <button
                  type="button"
                  onClick={() => handleGoToCertificates()}
                  className="flex items-center gap-2 text-xs font-bold text-[#d4fb52] bg-[#0d0d0d] hover:bg-black px-5 py-2.5 rounded-full shadow-md transition-all cursor-pointer"
                >
                  <Award className="w-4 h-4 text-[#d4fb52]" />
                  <span>Achieve Your Certificate →</span>
                </button>
              ) : (
                <Link
                  to={resolvedCourseLink}
                  className="flex items-center gap-2 px-5 py-2 rounded-full bg-slate-900 hover:bg-black text-[#d4fb52] text-xs font-bold transition-all"
                >
                  <span>Return to Course Overview</span>
                </Link>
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

      {/* Vanguard Studio AI Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        context={{
          courseId: activeCourseId || 'cloud-collaboration-systems',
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
        courseId={activeCourseId || 'cloud-collaboration-systems'}
        lessonId={effectiveLessonId}
        lessonTitle={lessonTitle}
        lessonContent={lesson?.content || lesson?.description || ''}
        currentCode={activeCodeSnippet}
      />
    </div>
  );
};

export default LessonLearningPage;
