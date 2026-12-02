import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  LogOut,
  ChevronDown,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  BookOpen,
  Image as ImageIcon,
  Upload,
  Trash2,
  Edit3,
  X,
} from 'lucide-react';
import { CourseService } from '../../services/courseService';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { CourseCurriculumModal } from '../../components/instructor/CourseCurriculumModal';
import { MediaLibrarySection } from '../../components/instructor/MediaLibrarySection';
import { NotificationDropdown } from '../../components/notifications/NotificationDropdown';
import { analyticsService } from '../../services/analyticsService';
import { PlaygroundService } from '../../services/playgroundService';
import { apiClient } from '../../services/apiClient';
import { InstructorAnalytics, UserRole, CreateCourseRequest } from '@elearning/shared';

export const InstructorDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Persistent Active View & Tab State (Restores on Page Refresh via URL query param)
  const initialView = (searchParams.get('view') as any) || 'overview';
  const [activeView, setActiveViewState] = useState<'overview' | 'classes' | 'students' | 'grading' | 'media'>(
    ['overview', 'classes', 'students', 'grading', 'media'].includes(initialView) ? initialView : 'overview'
  );

  const initialTab = (searchParams.get('tab') as any) || 'published';
  const [activeCurriculumTab, setActiveCurriculumTabState] = useState<'published' | 'drafts'>(
    initialTab === 'drafts' ? 'drafts' : 'published'
  );

  const setActiveView = (view: 'overview' | 'classes' | 'students' | 'grading' | 'media') => {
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

  const setActiveCurriculumTab = (tab: 'published' | 'drafts') => {
    setActiveCurriculumTabState(tab);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tab);
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const v = searchParams.get('view') as any;
    if (v && ['overview', 'classes', 'students', 'grading', 'media'].includes(v) && v !== activeView) {
      setActiveViewState(v);
    }
    const t = searchParams.get('tab') as any;
    if (t && ['published', 'drafts'].includes(t) && t !== activeCurriculumTab) {
      setActiveCurriculumTabState(t);
    }
  }, [searchParams]);

  const [selectedClassIdx, setSelectedClassIdx] = useState(0);
  const [studentFilter, setStudentFilter] = useState<'all' | 'risk' | 'top'>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [gradingFilter, setGradingFilter] = useState<'pending' | 'done'>('pending');
  const [createCourseModal, setCreateCourseModal] = useState(false);
  const [curriculumModalCourse, setCurriculumModalCourse] = useState<{
    id: string;
    code: string;
    title: string;
    category?: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Real Database-Backed Instructor Analytics
  const [realAnalytics, setRealAnalytics] = useState<InstructorAnalytics | null>(null);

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

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const instructorName = user?.fullName || 'Course Instructor';
  const instructorInitials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'CI';

  // Redirect non-instructor users strictly to their assigned dashboard
  useEffect(() => {
    if (user && user.role !== UserRole.INSTRUCTOR) {
      if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN || user.email === 'dwamena@admin.com') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    }
  }, [user, navigate]);

  // Classes Data (Published)
  const [classesData, setClassesData] = useState<Array<{
    id: string;
    name: string;
    code: string;
    count: number;
    averageScore?: number;
    icon: string;
    color: string;
    nextSession: string;
    thumbnailUrl?: string;
  }>>([]);

  // Draft Curricula State (Strictly Database-Backed)
  const [draftCourses, setDraftCourses] = useState<Array<{
    id: string;
    code: string;
    title: string;
    category: string;
    level: string;
    lastEdited: string;
    modulesCount: number;
    status: string;
    thumbnailUrl?: string;
  }>>([]);

  // Course Creation & CRUD State
  const [isSubmittingCourse, setIsSubmittingCourse] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [courseFormError, setCourseFormError] = useState<string | null>(null);
  const [newCourse, setNewCourse] = useState({
    code: '',
    title: '',
    tagline: '',
    thumbnailUrl: '',
    category: 'Software Engineering',
    level: 'Beginner' as 'Beginner' | 'Intermediate' | 'Advanced',
    durationHours: 24,
    weeklyCommitmentHours: 4,
    overview: '',
    learningOutcomes: ['Understand key architectural concepts and industry standards', 'Build end-to-end hands-on course exercises'],
    status: 'published' as 'draft' | 'published',
  });

  const openCreateCourseModal = () => {
    setEditingCourseId(null);
    setCourseFormError(null);
    setNewCourse({
      code: '',
      title: '',
      tagline: '',
      thumbnailUrl: '',
      category: 'Software Engineering',
      level: 'Beginner',
      durationHours: 24,
      weeklyCommitmentHours: 4,
      overview: '',
      learningOutcomes: [
        'Understand key architectural concepts and industry standards',
        'Build end-to-end hands-on course exercises',
      ],
      status: 'published',
    });
    setCreateCourseModal(true);
  };

  const openEditInstructorCourse = async (
    courseId: string,
    fallback: {
      code: string;
      title: string;
      category?: string;
      level?: string;
      thumbnailUrl?: string;
      status: 'draft' | 'published';
    }
  ) => {
    setEditingCourseId(courseId);
    setCourseFormError(null);
    setNewCourse({
      code: fallback.code,
      title: fallback.title,
      tagline: `${fallback.title} — syllabus track`,
      thumbnailUrl: fallback.thumbnailUrl || '',
      category: fallback.category || 'Software Engineering',
      level: (fallback.level as 'Beginner' | 'Intermediate' | 'Advanced') || 'Beginner',
      durationHours: 24,
      weeklyCommitmentHours: 4,
      overview: `Comprehensive study syllabus and practical assignments for ${fallback.title}.`,
      learningOutcomes: ['Understand key architectural concepts', 'Complete end-to-end practical assignments'],
      status: fallback.status,
    });
    setCreateCourseModal(true);

    try {
      const full = await CourseService.getCourse(courseId);
      if (full) {
        setNewCourse((prev) => ({
          ...prev,
          code: full.code || prev.code,
          title: full.title || prev.title,
          tagline: full.tagline || prev.tagline,
          thumbnailUrl: full.thumbnailUrl || prev.thumbnailUrl,
          category: full.category || prev.category,
          level: (full.level as 'Beginner' | 'Intermediate' | 'Advanced') || prev.level,
          durationHours: Number(full.durationHours) || prev.durationHours,
          weeklyCommitmentHours: Number((full as any).weeklyCommitmentHours) || prev.weeklyCommitmentHours,
          overview: full.overview || prev.overview,
          learningOutcomes:
            Array.isArray(full.learningOutcomes) && full.learningOutcomes.length > 0
              ? full.learningOutcomes
              : prev.learningOutcomes,
          status: ((full as any).status === 'draft' ? 'draft' : 'published'),
        }));
      }
    } catch {
      // Retain pre-filled metadata if full detail fetch fails
    }
  };

  const loadInstructorData = async (isMounted = true) => {
    try {
      const [analyticsRes, allCoursesRes] = await Promise.allSettled([
        analyticsService.getInstructorAnalytics(),
        CourseService.getCourses({ limit: 100 }),
      ]);

      if (!isMounted) return;

      const combinedCoursesMap = new Map<string, any>();

      if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
        setRealAnalytics(analyticsRes.value);
        if (analyticsRes.value.courses && analyticsRes.value.courses.length > 0) {
          for (const c of analyticsRes.value.courses) {
            combinedCoursesMap.set(c.id, {
              id: c.id,
              code: c.code || c.id.toUpperCase(),
              title: c.title,
              category: c.category || 'Software Engineering',
              level: c.level || 'Beginner',
              status: c.status || (c.isPublished ? 'published' : 'draft'),
              isPublished: c.isPublished || c.status === 'published',
              modulesCount: c.totalModules || c.quizzesCount || 0,
              enrollmentCount: c.enrollmentCount || 0,
              averageScore: c.averageScore || 0,
              lastEdited: c.lastEdited || 'Recently',
              thumbnailUrl: (c as any).thumbnailUrl || (c as any).thumbnail_url || undefined,
            });
          }
        }

        if (analyticsRes.value.recentEnrollments && analyticsRes.value.recentEnrollments.length > 0) {
          const realStudents = analyticsRes.value.recentEnrollments.map((enr) => ({
            name: enr.studentName,
            classIdx: 0,
            score: 0,
            attendance: 100,
            risk: false,
            courseTitle: enr.courseTitle,
            enrolledAt: enr.enrolledAt,
          }));
          setStudents(realStudents);
        } else {
          setStudents([]);
        }
      }

      // Merge with live course catalog for any courses created by this instructor
      if (allCoursesRes.status === 'fulfilled' && allCoursesRes.value && allCoursesRes.value.courses) {
        const platformCourses = allCoursesRes.value.courses;
        const myCourses = platformCourses.filter((c: any) => {
          const matchesId = user?.id && (c.instructorId === user.id || c.instructor_id === user.id);
          const matchesName =
            user?.fullName &&
            ((c.instructor?.name && c.instructor.name.toLowerCase() === user.fullName.toLowerCase()) ||
              (c.instructorName && c.instructorName.toLowerCase() === user.fullName.toLowerCase()));
          return matchesId || matchesName;
        });

        for (const c of myCourses) {
          const existing = combinedCoursesMap.get(c.id);
          combinedCoursesMap.set(c.id, {
            id: c.id,
            code: c.code || c.id.toUpperCase(),
            title: c.title,
            category: c.category || existing?.category || 'Software Engineering',
            level: c.level || existing?.level || 'Beginner',
            status: c.status || (existing?.isPublished ? 'published' : 'published'),
            isPublished: c.status !== 'draft',
            modulesCount: Number(c.totalModules || (c.modules ? c.modules.length : 0)) || existing?.modulesCount || 0,
            enrollmentCount: Number(c.enrolledCount || existing?.enrollmentCount || 0),
            averageScore: existing?.averageScore || 0,
            lastEdited: existing?.lastEdited || 'Recently',
            thumbnailUrl: c.thumbnailUrl || existing?.thumbnailUrl || undefined,
          });
        }
      }

      const allList = Array.from(combinedCoursesMap.values());
      const pub = allList
        .filter((c) => c.isPublished || c.status === 'published')
        .map((c) => ({
          id: c.id,
          name: c.title,
          code: c.code,
          count: c.enrollmentCount,
          averageScore: c.averageScore,
          icon: '⚡',
          color: 'linear-gradient(135deg, #1e293b, #0f172a)',
          nextSession: 'Live & Asynchronous',
          thumbnailUrl: c.thumbnailUrl,
          category: c.category,
          level: c.level,
          modulesCount: c.modulesCount,
        }));

      const dft = allList
        .filter((c) => !c.isPublished && c.status === 'draft')
        .map((c) => ({
          id: c.id,
          code: c.code,
          title: c.title,
          category: c.category,
          level: c.level,
          lastEdited: c.lastEdited,
          modulesCount: c.modulesCount,
          status: 'Draft',
          thumbnailUrl: c.thumbnailUrl,
        }));

      setClassesData(pub);
      setDraftCourses(dft);
    } catch (err) {
      console.warn('Instructor courses synchronization degraded:', err);
    }
  };

  useEffect(() => {
    let mounted = true;
    loadInstructorData(mounted);
    return () => {
      mounted = false;
    };
  }, [user]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setCourseFormError('Please select a valid image file (.png, .jpg, .jpeg, .webp, .gif).');
      inputEl.value = '';
      return;
    }

    setIsUploadingImage(true);
    setCourseFormError(null);
    try {
      const res = await CourseService.uploadMediaFile(file);
      setNewCourse((prev) => ({ ...prev, thumbnailUrl: res.url }));
      triggerToast('Course thumbnail image uploaded successfully!');
    } catch (err: any) {
      setCourseFormError(err?.message || 'Failed to upload course image');
    } finally {
      setIsUploadingImage(false);
      inputEl.value = '';
    }
  };

  const handleDeleteCourse = async (courseId: string, courseTitle: string) => {
    if (
      !window.confirm(
        `Are you sure you want to delete course "${courseTitle}"? All modules, lessons, and student records associated with this course will be deleted.`
      )
    ) {
      return;
    }
    setDeletingCourseId(courseId);
    try {
      await CourseService.deleteCourse(courseId);
      triggerToast(`Course "${courseTitle}" deleted successfully.`);
      setClassesData((prev) =>
        prev.filter((c) => c.id !== courseId && c.code.toLowerCase() !== courseId.toLowerCase())
      );
      setDraftCourses((prev) =>
        prev.filter((c) => c.id !== courseId && c.code.toLowerCase() !== courseId.toLowerCase())
      );
      analyticsService
        .getInstructorAnalytics()
        .then((d) => {
          if (d) setRealAnalytics(d);
        })
        .catch(() => {});
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to delete course.');
    } finally {
      setDeletingCourseId(null);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseFormError(null);

    const trimmedCode = newCourse.code.trim().toUpperCase();
    const trimmedTitle = newCourse.title.trim();
    const trimmedTagline = newCourse.tagline.trim();
    const trimmedOverview = newCourse.overview.trim();

    if (!trimmedCode || !trimmedTitle || !trimmedTagline || !trimmedOverview) {
      setCourseFormError('Please fill in all required fields (Code, Title, Tagline, Overview).');
      return;
    }

    if (trimmedTitle.length < 2) {
      setCourseFormError('Course title must be at least 2 characters long.');
      return;
    }

    if (trimmedTagline.length < 3) {
      setCourseFormError('Tagline must be at least 3 characters long.');
      return;
    }

    if (trimmedOverview.length < 5) {
      setCourseFormError('Course overview must be at least 5 characters long.');
      return;
    }

    setIsSubmittingCourse(true);
    try {
      const activeOutcomes =
        newCourse.learningOutcomes && newCourse.learningOutcomes.filter((o) => o.trim().length > 0).length > 0
          ? newCourse.learningOutcomes.filter((o) => o.trim().length > 0)
          : ['Understand key architectural concepts and industry standards'];

      const payload: CreateCourseRequest = {
        code: trimmedCode,
        title: trimmedTitle,
        tagline: trimmedTagline,
        category: newCourse.category,
        level: newCourse.level,
        durationHours: Number(newCourse.durationHours) || 24,
        weeklyCommitmentHours: Number(newCourse.weeklyCommitmentHours) || 4,
        overview: trimmedOverview,
        learningOutcomes: activeOutcomes,
        prerequisites: [],
        bannerGradient: 'from-blue-900 via-surface-900 to-indigo-950',
        featured: false,
        status: newCourse.status,
        thumbnailUrl: newCourse.thumbnailUrl.trim() || undefined,
      };

      let savedCourseId = editingCourseId || trimmedCode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (editingCourseId) {
        const updated = await CourseService.updateCourse(editingCourseId, {
          title: trimmedTitle,
          tagline: trimmedTagline,
          category: newCourse.category,
          level: newCourse.level,
          durationHours: Number(newCourse.durationHours) || 24,
          weeklyCommitmentHours: Number(newCourse.weeklyCommitmentHours) || 4,
          overview: trimmedOverview,
          learningOutcomes: activeOutcomes,
          thumbnailUrl: newCourse.thumbnailUrl.trim() || null,
          status: newCourse.status,
        });
        savedCourseId = updated?.id || editingCourseId;
        triggerToast(`Course "${trimmedTitle}" updated successfully!`);
        setCreateCourseModal(false);
        setEditingCourseId(null);
      } else {
        const created = await CourseService.createCourse(payload);
        savedCourseId = created?.id || savedCourseId;
        triggerToast(
          `Course "${trimmedTitle}" created! You can now add syllabus modules, videos, documents, and Gemini quizzes.`
        );
        setCreateCourseModal(false);
        setCurriculumModalCourse({
          id: savedCourseId,
          code: trimmedCode,
          title: trimmedTitle,
          category: newCourse.category,
        });
      }

      if (!editingCourseId) {
        const newDraftItem = {
          id: savedCourseId,
          code: trimmedCode,
          title: trimmedTitle,
          category: newCourse.category,
          level: newCourse.level,
          lastEdited: 'Just now',
          modulesCount: 0,
          status: newCourse.status === 'published' ? 'Published' : 'Draft',
          thumbnailUrl: newCourse.thumbnailUrl.trim() || undefined,
        };

        if (newCourse.status === 'published') {
          setClassesData((prev) => [
            {
              id: savedCourseId,
              name: trimmedTitle,
              code: trimmedCode,
              count: 0,
              averageScore: 0,
              icon: '⚡',
              color: 'linear-gradient(135deg, #1e293b, #0f172a)',
              nextSession: 'Active Now',
              thumbnailUrl: newCourse.thumbnailUrl.trim() || undefined,
            },
            ...prev,
          ]);
          setActiveCurriculumTab('published');
        } else {
          setDraftCourses((prev) => [newDraftItem, ...prev]);
          setActiveCurriculumTab('drafts');
        }
      } else {
        setActiveCurriculumTab(newCourse.status === 'published' ? 'published' : 'drafts');
      }

      // Reset form
      setNewCourse({
        code: '',
        title: '',
        tagline: '',
        thumbnailUrl: '',
        category: 'Software Engineering',
        level: 'Beginner',
        durationHours: 24,
        weeklyCommitmentHours: 4,
        overview: '',
        learningOutcomes: ['Understand key architectural concepts and industry standards', 'Build end-to-end hands-on course exercises'],
        status: 'published',
      });
      setEditingCourseId(null);

      // Refresh full instructor course data in background
      loadInstructorData();
    } catch (err: any) {
      const isAuthError =
        err?.status === 401 ||
        err?.message?.toLowerCase().includes('token') ||
        err?.message?.toLowerCase().includes('authentication') ||
        err?.message?.toLowerCase().includes('unauthorized');
      if (isAuthError) {
        setCourseFormError('Your session has expired or authentication token is missing. Please sign in to publish this course.');
      } else {
        setCourseFormError(err?.message || 'Failed to persist course. Please check connection.');
      }
    } finally {
      setIsSubmittingCourse(false);
    }
  };

  // Enrolled Students Roster
  const [students, setStudents] = useState<Array<{
    name: string;
    classIdx: number;
    score: number;
    attendance: number;
    risk: boolean;
    courseTitle?: string;
    enrolledAt?: string;
  }>>([]);

  // Grading Queue Submissions
  const [submissions, setSubmissions] = useState<Array<{
    id: number;
    student: string;
    assignment: string;
    classIdx: number;
    grade: number | null;
    feedback: string;
  }>>([]);

  const [scoresInput, setScoresInput] = useState<Record<number, string>>({});
  const [feedbackInput, setFeedbackInput] = useState<Record<number, string>>({});

  useEffect(() => {
    PlaygroundService.listSubmissions({ limit: 50 })
      .then((res) => {
        if (res && Array.isArray(res.items)) {
          setSubmissions(
            res.items.map((item) => ({
              id: item.id,
              student: item.studentName || 'Learner',
              assignment: item.exerciseTitle || 'Coding Exercise',
              classIdx: 0,
              grade: item.grade,
              feedback: item.feedback || '',
            }))
          );
        }
      })
      .catch((err) => {
        console.warn('Could not fetch grading submissions:', err);
      });
  }, [activeView]);

  const pendingGradingCount = submissions.filter((s) => s.grade === null).length;
  const atRiskStudents = students.filter((s) => s.risk);

  const selectedClass = classesData[selectedClassIdx] || null;
  const selectedClassRoster = students.filter((s) => s.classIdx === selectedClassIdx);

  const filteredStudents = students.filter((s) => {
    const matchesFilter =
      studentFilter === 'all' ||
      (studentFilter === 'risk' && s.risk) ||
      (studentFilter === 'top' && s.score >= 85);
    const matchesSearch =
      !studentSearch ||
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      (classesData[s.classIdx]?.code || '').toLowerCase().includes(studentSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleSaveGrade = async (submissionId: number, studentName: string) => {
    const scoreVal = parseFloat(scoresInput[submissionId] || '');
    if (isNaN(scoreVal) || scoreVal < 0 || scoreVal > 100) {
      triggerToast('Please enter a valid score between 0 and 100.');
      return;
    }
    const score = Math.round(scoreVal);
    const feedback = feedbackInput[submissionId] || 'Good technical demonstration.';

    try {
      await PlaygroundService.gradeSubmission(submissionId, { grade: score, feedback });
      const updated = submissions.map((sub) =>
        sub.id === submissionId
          ? {
              ...sub,
              grade: score,
              feedback,
            }
          : sub
      );
      setSubmissions(updated);
      triggerToast(`Grade saved and student notified for ${studentName.split(' ')[0]}!`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to save grade.');
    }
  };

  return (
    <div className="dash-app font-tight selection:bg-studio-lime selection:text-studio-ink">
      {/* Real Production Course Authoring Modal */}
      <Modal
        isOpen={createCourseModal}
        onClose={() => {
          setCreateCourseModal(false);
          setEditingCourseId(null);
          setCourseFormError(null);
        }}
        title={editingCourseId ? 'Edit Course Details' : 'Author New Course'}
        description={
          editingCourseId
            ? 'Update course metadata, visibility status, or banner image.'
            : 'Publish a live syllabus or draft curriculum for your students, then add modules.'
        }
        maxWidth="xl"
      >
        <form onSubmit={handleCreateCourse} className="space-y-4 text-xs font-tight">
          {courseFormError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-medium">{courseFormError}</span>
              </div>
              {courseFormError.includes('sign in') && (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="px-2.5 py-1 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 shrink-0 cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block font-bold text-slate-700 mb-1">Course Code *</label>
              <input
                type="text"
                required
                disabled={Boolean(editingCourseId)}
                placeholder="e.g. CS 204"
                value={newCourse.code}
                onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
                className={`w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none shadow-xs font-mono uppercase ${
                  editingCourseId ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Course Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Distributed Edge Computing"
                value={newCourse.title}
                onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none shadow-xs font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Tagline / Short Summary *</label>
            <input
              type="text"
              required
              placeholder="e.g. Master low-latency architecture and edge websocket messaging."
              value={newCourse.tagline}
              onChange={(e) => setNewCourse({ ...newCourse, tagline: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none shadow-xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select
                value={newCourse.category}
                onChange={(e) => setNewCourse({ ...newCourse, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-white shadow-xs"
              >
                <option value="Software Engineering">Software Engineering</option>
                <option value="Applied AI & Data">Applied AI &amp; Data</option>
                <option value="Media & Production">Media &amp; Production</option>
                <option value="Cloud & Security">Cloud &amp; Security</option>
                <option value="Computing">Computing</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Level</label>
              <select
                value={newCourse.level}
                onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-white shadow-xs"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Duration (Hours)</label>
              <input
                type="number"
                min={1}
                max={200}
                value={newCourse.durationHours}
                onChange={(e) => setNewCourse({ ...newCourse, durationHours: parseInt(e.target.value, 10) || 24 })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none shadow-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Initial Status</label>
              <select
                value={newCourse.status}
                onChange={(e) => setNewCourse({ ...newCourse, status: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-white shadow-xs"
              >
                <option value="draft">Draft (Private)</option>
                <option value="published">Published (Live)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Course Overview * (min 5 chars)</label>
            <textarea
              required
              rows={3}
              placeholder="Detailed description of course syllabus, expected student outcomes, and practical workshops..."
              value={newCourse.overview}
              onChange={(e) => setNewCourse({ ...newCourse, overview: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none shadow-xs leading-relaxed"
            />
          </div>

          {/* Course Thumbnail Image Upload Section */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-slate-700 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                <span>Course Thumbnail Image</span>
              </label>
              {newCourse.thumbnailUrl && (
                <button
                  type="button"
                  onClick={() => setNewCourse({ ...newCourse, thumbnailUrl: '' })}
                  className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Remove Image</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Upload a banner or card image for your course (.png, .jpg, .webp).
            </p>

            <div className="flex items-center gap-3">
              <label className="cursor-pointer">
                <span className="inline-flex items-center gap-1.5 py-1.5 px-3 border border-slate-200 hover:border-slate-400 bg-white rounded-lg text-xs font-semibold text-slate-700 shadow-2xs">
                  {isUploadingImage ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      <span>Upload Image File</span>
                    </>
                  )}
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,image/png,image/jpeg,image/webp,image/gif,image/avif"
                  onChange={handleImageUpload}
                  disabled={isUploadingImage}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-slate-400 font-medium">or</span>
              <input
                type="text"
                placeholder="Paste image URL (e.g. https://.../banner.jpg)"
                value={newCourse.thumbnailUrl}
                onChange={(e) => setNewCourse({ ...newCourse, thumbnailUrl: e.target.value })}
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
              />
            </div>

            {newCourse.thumbnailUrl && (
              <div className="mt-2 relative rounded-lg overflow-hidden border border-slate-200 max-h-36 bg-slate-900 flex items-center justify-center">
                <img
                  src={newCourse.thumbnailUrl}
                  alt="Course Thumbnail Preview"
                  className="w-full h-36 object-cover"
                />
                <span className="absolute bottom-2 right-2 text-[10px] font-mono bg-black/70 text-white px-2 py-0.5 rounded font-semibold backdrop-blur-xs">
                  Preview
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <Link
              to="/instructor/media-studio"
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Use AI Media Studio for Outline ↗</span>
            </Link>

            <div className="flex items-center gap-2">
              {editingCourseId && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = editingCourseId;
                    setCreateCourseModal(false);
                    setEditingCourseId(null);
                    setCurriculumModalCourse({
                      id: targetId,
                      code: newCourse.code,
                      title: newCourse.title,
                      category: newCourse.category,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-xl font-semibold transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Manage Modules</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCreateCourseModal(false);
                  setEditingCourseId(null);
                }}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingCourse || isUploadingImage}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-studio-lime px-5 py-2 rounded-xl font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmittingCourse && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isSubmittingCourse
                    ? 'Saving Course...'
                    : editingCourseId
                    ? 'Save Changes'
                    : 'Create Course & Add Modules'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Left Navigation Sidebar */}
      <nav className="dash-nav" aria-label="Main">
        <Link to="/" className="dash-logo">
          <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
            <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
          </svg>
          <span>MEDIA VANGUARD</span>
        </Link>
        <span className="dash-role mono">Tutor portal</span>

        <button
          type="button"
          data-v="overview"
          aria-current={activeView === 'overview' ? 'page' : undefined}
          onClick={() => setActiveView('overview')}
        >
          <span>▦</span>
          <span>Overview</span>
        </button>
        <button
          type="button"
          data-v="classes"
          aria-current={activeView === 'classes' ? 'page' : undefined}
          onClick={() => setActiveView('classes')}
        >
          <span>▤</span>
          <span>My classes</span>
        </button>
        <button
          type="button"
          data-v="students"
          aria-current={activeView === 'students' ? 'page' : undefined}
          onClick={() => setActiveView('students')}
        >
          <span>◍</span>
          <span>Students</span>
        </button>
        <button
          type="button"
          data-v="grading"
          aria-current={activeView === 'grading' ? 'page' : undefined}
          onClick={() => setActiveView('grading')}
        >
          <span>✎</span>
          <span>Grading</span>
        </button>
        <button
          type="button"
          data-v="media"
          aria-current={activeView === 'media' ? 'page' : undefined}
          onClick={() => setActiveView('media')}
        >
          <span>☁</span>
          <span>Media Library</span>
        </button>

        <Link
          to="/instructor/media-studio"
          className="flex items-center space-x-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 bg-studio-lime/40 hover:bg-studio-lime transition-all mt-2 border border-studio-lime shadow-xs group"
        >
          <span className="text-sm group-hover:rotate-12 transition-transform">✦</span>
          <span>AI Media Studio</span>
        </Link>

        <div className="dash-sp" />

        {/* Evaluation Queue Indicator */}
        <div className="dash-up card">
          <b>{pendingGradingCount > 0 ? `${pendingGradingCount} Pending Submissions` : 'Academic Queue Up to Date'}</b>
          {pendingGradingCount > 0
            ? 'Review and grade student lab submissions.'
            : 'All submitted student assignments are evaluated.'}
        </div>

        {/* Bottom Nav User Pill */}
        <div className="dash-user">
          <div
            className="dash-av"
            style={{ background: '#6d5a7a', color: '#ffffff' }}
            aria-hidden="true"
          >
            {instructorInitials}
          </div>
          <div style={{ minWidth: 0 }}>
            <b style={{ fontWeight: 600 }} className="truncate block">
              {instructorName}
            </b>
            <small style={{ color: 'var(--mute)' }}>
              Course Instructor
            </small>
          </div>
        </div>
      </nav>

      {/* Main Workspace View */}
      <main className="dash-main">
        {/* Top Header Bar */}
        <div className="dash-bar">
          <input
            className="dash-search"
            type="search"
            placeholder="Search student rosters, course grades, submissions..."
            aria-label="Search students"
            value={studentSearch}
            onChange={(e) => {
              setStudentSearch(e.target.value);
              if (activeView !== 'students') setActiveView('students');
            }}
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
                  <b style={{ fontWeight: 600 }} className="group-hover:text-studio-blue transition-colors truncate max-w-[140px]">{instructorName}</b>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </div>
                <small style={{ color: 'var(--mute)' }}>Course Instructor</small>
              </div>
              <div className="dash-av" aria-hidden="true" style={{ background: '#6d5a7a', color: '#ffffff' }}>
                {instructorInitials}
              </div>
            </button>

            {/* Dropdown Menu (Profile & Logout) */}
            {isUserMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{instructorName}</p>
                  <p className="text-[11px] text-slate-500 font-mono truncate">{user?.email || 'instructor@platform.local'}</p>
                  <span className="inline-block mt-1 text-[10px] font-mono px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-bold border border-sky-300">
                    COURSE INSTRUCTOR
                  </span>
                </div>

                <div className="py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>Faculty Profile</span>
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
         * VIEW 1: OVERVIEW
         * ==================================================================== */}
        {activeView === 'overview' && (
          <div className="space-y-4">
            {/* Hero Section */}
            <section className="dash-hero">
              <div>
                <h1>
                  Good day, {instructorName.split(' ')[0]}. <span>Instructor Workspace</span>
                </h1>
                <p>
                  {classesData.length > 0
                    ? `You have ${pendingGradingCount} submissions to grade and ${classesData.length} classes scheduled.`
                    : 'Welcome to your Instructor Portal. Author courses, publish modules, and evaluate student progress.'}
                </p>
              </div>

              {/* Next Class Spotlight Card */}
              {classesData.length > 0 && classesData[0] ? (
                <div className="dash-cont">
                  <small className="font-mono text-slate-500 uppercase">Next class &bull; {classesData[0].nextSession}</small>
                  <h3>{classesData[0].name}</h3>
                  <small className="text-slate-500 block mb-2">{classesData[0].code} &bull; {classesData[0].count} students</small>
                  <button
                    type="button"
                    className="dash-btn"
                    onClick={() => {
                      setSelectedClassIdx(0);
                      setActiveView('classes');
                    }}
                  >
                    Open class <i>↗</i>
                  </button>
                </div>
              ) : (
                <div className="dash-cont">
                  <small className="font-mono text-slate-500 uppercase">Course Studio</small>
                  <h3>Author New Course</h3>
                  <p className="text-xs text-slate-600 mt-1 mb-3">
                    Build lessons, generate interactive quizzes, and publish curricula.
                  </p>
                  <button
                    type="button"
                    className="dash-btn"
                    onClick={openCreateCourseModal}
                  >
                    Create Course <i>+</i>
                  </button>
                </div>
              )}
            </section>

            {/* 4 Stats Cards */}
            <section className="dash-stats">
              <div className="dash-s l">
                <span>Total Students</span>
                <big>{realAnalytics?.totalEnrollmentsCount ?? students.length}</big>
              </div>
              <div className="dash-s">
                <span>Lab Assessment Queue</span>
                <big>{pendingGradingCount}</big>
              </div>
              <div className="dash-s b">
                <span>Average completion rate</span>
                <big>{realAnalytics ? `${Math.round(realAnalytics.averageCompletionRate)}%` : '0%'}</big>
              </div>
              <div className="dash-s d">
                <span>Certificates Issued</span>
                <big>{realAnalytics?.totalCertificatesIssued ?? 0}</big>
              </div>
            </section>

            {/* Curriculum & Instruction Management Panel */}
            <section className="dash-panel">
              <div className="dash-hd">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2>Curriculum &amp; Instruction Management</h2>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Security &amp; Authorization Guard
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">Oversee published curricula and review in-progress course drafts.</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={openCreateCourseModal}
                    className="px-3.5 py-1.5 bg-studio-ink hover:bg-black text-studio-lime rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                  >
                    <span>+ Author Course</span>
                  </button>
                  <div className="dash-tabs mb-0">
                  <button
                    type="button"
                    role="button"
                    aria-pressed={activeCurriculumTab === 'published'}
                    onClick={() => setActiveCurriculumTab('published')}
                  >
                    Published Catalog ({classesData.length})
                  </button>
                    <button
                      type="button"
                      role="button"
                      aria-pressed={activeCurriculumTab === 'drafts'}
                      onClick={() => setActiveCurriculumTab('drafts')}
                    >
                      Draft Curricula ({draftCourses.length})
                    </button>
                  </div>
                </div>
              </div>

              {activeCurriculumTab === 'published' ? (
                classesData.length > 0 ? (
                  <div className="dash-cg">
                    {classesData.map((c, k) => (
                      <button
                        key={c.code}
                        type="button"
                        className={`dash-cc ${selectedClassIdx === k ? 'sel' : ''}`}
                        onClick={() => {
                          setSelectedClassIdx(k);
                          setActiveView('classes');
                        }}
                      >
                        <div className="dash-ic overflow-hidden flex items-center justify-center" style={{ background: c.color }}>
                          {c.thumbnailUrl ? (
                            <img src={c.thumbnailUrl} alt={c.name} className="w-full h-full object-cover" />
                          ) : (
                            c.icon
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm">{c.name}</h3>
                          <small className="text-slate-500">
                            {c.code} &bull; {c.count} students
                          </small>
                        </div>
                        <div className="dash-pb">
                          <i style={{ width: `${c.averageScore || 0}%` }}></i>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>{c.averageScore ? `Quiz average ${c.averageScore}%` : 'No quiz attempts'}</span>
                          <span className="font-medium text-studio-blue">{c.nextSession}</span>
                        </div>
                        <div
                          className="pt-2 mt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span
                            className="text-studio-blue font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                            onClick={() =>
                              setCurriculumModalCourse({
                                id: c.id,
                                code: c.code,
                                title: c.name,
                                category: (c as any).category,
                              })
                            }
                          >
                            <BookOpen className="w-3 h-3 text-studio-blue" />
                            <span>Modules &amp; AI Quizzes</span>
                          </span>
                          <Link
                            to={`/courses/${c.id}`}
                            className="text-slate-500 hover:text-slate-800 font-medium"
                            onClick={(e) => e.stopPropagation()}
                          >
                            Live Page &rarr;
                          </Link>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <p className="text-xs font-semibold text-slate-700">No Published Courses Yet</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Courses you publish will appear here for classroom management.</p>
                  </div>
                )
              ) : (
                draftCourses.length > 0 ? (
                  <div className="space-y-3">
                    {draftCourses.map((draft) => (
                      <div
                        key={draft.id}
                        className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="mono font-bold text-xs text-studio-blue">{draft.code}</span>
                            <span className="dash-tag r">{draft.status}</span>
                            <span className="dash-tag">{draft.level}</span>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900">{draft.title}</h3>
                          <p className="text-xs text-slate-500">
                            {draft.category} &bull; {draft.modulesCount} Modules Drafted &bull; Last edited {draft.lastEdited}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            className="dash-mini bg-slate-900 text-white hover:bg-black font-semibold flex items-center gap-1 cursor-pointer"
                            onClick={() =>
                              setCurriculumModalCourse({
                                id: draft.id,
                                code: draft.code,
                                title: draft.title,
                                category: draft.category,
                              })
                            }
                          >
                            <BookOpen className="w-3 h-3 text-studio-lime" />
                            <span>Modules &amp; Quizzes</span>
                          </button>
                          <button
                            type="button"
                            className="dash-mini"
                            onClick={() =>
                              openEditInstructorCourse(draft.id, {
                                code: draft.code,
                                title: draft.title,
                                category: draft.category,
                                level: draft.level,
                                thumbnailUrl: draft.thumbnailUrl,
                                status: 'draft',
                              })
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(draft.id, draft.title)}
                            disabled={deletingCourseId === draft.id}
                            className="dash-mini text-rose-600 hover:text-rose-800 hover:bg-rose-50 border border-rose-200 cursor-pointer disabled:opacity-50"
                            title="Delete Draft"
                          >
                            {deletingCourseId === draft.id ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <p className="text-xs font-semibold text-slate-700">No Draft Curricula</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Use Course Studio to draft lessons and modules.</p>
                  </div>
                )
              )}
            </section>

            {/* 2-Column Content Layout: Needs Attention & Today */}
            <div className="dash-cols">
              {/* Needs Attention Panel */}
              <section className="dash-panel">
                <div className="dash-hd">
                  <h2>Needs attention</h2>
                  <span className="dash-tag r">{atRiskStudents.length} at risk</span>
                </div>

                {atRiskStudents.length > 0 ? (
                  <div className="space-y-1">
                    {atRiskStudents.map((s, idx) => (
                      <div key={idx} className="dash-row">
                        <div className="dash-ic bg-slate-100 text-slate-800">
                          {s.name
                            .split(' ')
                            .map((w) => w[0])
                            .join('')}
                        </div>
                        <div className="flex-1 min-w-0">
                          <b className="text-sm font-semibold text-slate-800 block">{s.name}</b>
                          <small className="text-slate-500 text-xs">
                            {classesData[s.classIdx]?.name || 'Course'} &bull; score {s.score}% &bull; attendance {s.attendance}%
                          </small>
                        </div>
                        <button
                          type="button"
                          className="dash-mini"
                          onClick={() => triggerToast(`Message to ${s.name.split(' ')[0]} drafted`)}
                        >
                          Message
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-slate-400">
                    All enrolled learners are currently on track.
                  </div>
                )}
              </section>

              {/* Today Schedule Timeline */}
              <section className="dash-panel card-bg">
                <div className="dash-hd">
                  <h2>Today's Schedule</h2>
                  <span className="mono text-slate-500">Live Sessions</span>
                </div>

                <div className="py-6 text-center text-xs text-slate-400">
                  No teaching sessions scheduled for today.
                </div>
              </section>
            </div>

            {/* Real Database Analytics: Quiz Performance Summaries & Recent Enrollments */}
            {realAnalytics && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Quiz Analytics */}
                <section className="dash-panel">
                  <div className="dash-hd">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-studio-blue" />
                      <h2>Course Quiz Evaluation Summaries</h2>
                    </div>
                    <span className="mono text-xs text-slate-500">Database-Backed</span>
                  </div>
                  {realAnalytics.quizSummaries && realAnalytics.quizSummaries.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {realAnalytics.quizSummaries.map((q, idx) => (
                        <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <b className="font-semibold text-slate-800 block">{q.quizTitle}</b>
                            <span className="text-slate-400">{q.courseTitle} &bull; {q.totalAttempts} submissions</span>
                          </div>
                          <div className="text-right">
                            <span className="font-semibold text-emerald-600 block">{q.passRate}% Pass Rate</span>
                            <span className="text-[11px] text-slate-400">Avg: {Math.round(q.averageScore)}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-4 text-center">No student quiz attempts recorded yet for your authored courses.</p>
                  )}
                </section>

                {/* Recent Student Enrollments */}
                <section className="dash-panel">
                  <div className="dash-hd">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h2>Recent Student Enrollments</h2>
                    </div>
                    <span className="mono text-xs text-slate-500">Scoped to Your Courses</span>
                  </div>
                  {realAnalytics.recentEnrollments && realAnalytics.recentEnrollments.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {realAnalytics.recentEnrollments.map((enr, idx) => (
                        <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <b className="font-semibold text-slate-800 block">{enr.studentName}</b>
                            <span className="text-slate-400">{enr.courseTitle}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-semibold">Active Enrollment</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{new Date(enr.enrolledAt).toLocaleDateString('en-GB')}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-4 text-center">No recent enrollments recorded for your courses.</p>
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
         * VIEW 2: MY CLASSES & CURRICULUM
         * ==================================================================== */}
        {activeView === 'classes' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-studio-ink">
                  Curriculum &amp; Instruction Management
                </h1>
                <p className="text-slate-500 text-xs mt-1">
                  Select a class to inspect the student roster or review draft programmes.
                </p>
              </div>

              <button
                type="button"
                className="dash-btn mt-0"
                onClick={openCreateCourseModal}
              >
                Author New Course <i>+</i>
              </button>
            </div>

            {/* Curriculum Filter Tabs */}
            <div className="dash-tabs">
              <button
                type="button"
                role="button"
                aria-pressed={activeCurriculumTab === 'published'}
                onClick={() => setActiveCurriculumTab('published')}
              >
                Published Catalog ({classesData.length})
              </button>
              <button
                type="button"
                role="button"
                aria-pressed={activeCurriculumTab === 'drafts'}
                onClick={() => setActiveCurriculumTab('drafts')}
              >
                Draft Curricula ({draftCourses.length})
              </button>
            </div>

            {activeCurriculumTab === 'published' ? (
              classesData.length > 0 && selectedClass ? (
                <div className="dash-cols">
                  <div className="dash-cg">
                    {classesData.map((c, k) => (
                      <button
                        key={c.code}
                        type="button"
                        className={`dash-cc ${selectedClassIdx === k ? 'sel' : ''}`}
                        onClick={() => setSelectedClassIdx(k)}
                      >
                        <div className="dash-ic overflow-hidden flex items-center justify-center" style={{ background: c.color }}>
                          {c.thumbnailUrl ? (
                            <img src={c.thumbnailUrl} alt={c.name} className="w-full h-full object-cover" />
                          ) : (
                            c.icon
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm">{c.name}</h3>
                          <small className="text-slate-500">
                            {c.code} &bull; {c.count} students
                          </small>
                        </div>
                        <div className="dash-pb">
                          <i style={{ width: `${c.averageScore || 0}%` }}></i>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>{c.averageScore ? `Quiz average ${c.averageScore}%` : 'No quiz attempts'}</span>
                          <span className="font-medium text-studio-blue">{c.nextSession}</span>
                        </div>
                        <div
                          className="pt-2 mt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span
                            className="text-studio-blue font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                            onClick={() =>
                              setCurriculumModalCourse({
                                id: c.id,
                                code: c.code,
                                title: c.name,
                                category: (c as any).category,
                              })
                            }
                          >
                            <BookOpen className="w-3 h-3 text-studio-blue" />
                            <span>Modules &amp; AI Quizzes</span>
                          </span>
                          <Link
                            to={`/courses/${c.id}`}
                            className="text-slate-500 hover:text-slate-800 font-medium"
                            onClick={(e) => e.stopPropagation()}
                          >
                            Live Page &rarr;
                          </Link>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Class Details Roster */}
                  <section className="dash-panel">
                    <div className="dash-hd">
                      <h2>{selectedClass.name}</h2>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="dash-tag">{selectedClass.code}</span>
                        <button
                          type="button"
                          onClick={() =>
                            openEditInstructorCourse((selectedClass as any).id || selectedClass.code.toLowerCase(), {
                              code: selectedClass.code,
                              title: selectedClass.name,
                              category: (selectedClass as any).category,
                              level: (selectedClass as any).level,
                              thumbnailUrl: (selectedClass as any).thumbnailUrl,
                              status: 'published',
                            })
                          }
                          className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCurriculumModalCourse({
                              id: (selectedClass as any).id || selectedClass.code.toLowerCase(),
                              code: selectedClass.code,
                              title: selectedClass.name,
                            })
                          }
                          className="px-3 py-1 bg-studio-ink text-white rounded-xl text-xs font-semibold hover:bg-black flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Curriculum &amp; Gemini AI Quizzes</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteCourse(
                              (selectedClass as any).id || selectedClass.code.toLowerCase(),
                              selectedClass.name
                            )
                          }
                          disabled={deletingCourseId === ((selectedClass as any).id || selectedClass.code.toLowerCase())}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer transition disabled:opacity-50"
                          title="Delete Course"
                        >
                          {deletingCourseId === ((selectedClass as any).id || selectedClass.code.toLowerCase()) ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                    {(selectedClass as any).thumbnailUrl && (
                      <div className="mb-3 rounded-xl overflow-hidden border border-slate-200 max-h-44 bg-slate-900">
                        <img
                          src={(selectedClass as any).thumbnailUrl}
                          alt={selectedClass.name}
                          className="w-full h-44 object-cover"
                        />
                      </div>
                    )}
                    <p className="text-xs text-slate-500 mb-3">
                      {selectedClass.count} enrolled &bull; next session {selectedClass.nextSession}. Showing class roster.
                    </p>

                    {selectedClassRoster.length > 0 ? (
                      <div className="space-y-1">
                        {selectedClassRoster.map((s, idx) => (
                          <div key={idx} className="dash-row">
                            <div className="dash-ic bg-slate-100 text-slate-800">
                              {s.name
                                .split(' ')
                                .map((w) => w[0])
                                .join('')}
                            </div>
                            <div className="flex-1 min-w-0">
                              <b className="text-sm font-semibold text-slate-800 block">{s.name}</b>
                              <small className="text-slate-500 text-xs">Attendance {s.attendance}%</small>
                            </div>
                            <span className={`dash-tag ${s.risk ? 'r' : 'g'}`}>{s.score}%</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 text-xs py-6 text-center">
                        No students enrolled in this course yet.
                      </p>
                    )}
                  </section>
                </div>
              ) : (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                  <span className="text-3xl block mb-2">📚</span>
                  <h3 className="font-semibold text-slate-800 text-base">No Published Classes Yet</h3>
                  <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                    You have not published any courses or classes yet. Launch new curriculum using the Course Studio.
                  </p>
                  <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-2 bg-studio-ink text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:opacity-90 transition-opacity"
                    onClick={openCreateCourseModal}
                  >
                    <span>Create Course</span>
                    <span>+</span>
                  </button>
                </div>
              )
            ) : (
              /* Draft Curricula List */
              draftCourses.length > 0 ? (
                <div className="space-y-3">
                  {draftCourses.map((draft) => (
                    <div key={draft.id} className="dash-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="mono font-bold text-xs text-studio-blue">{draft.code}</span>
                          <span className="dash-tag r">{draft.status}</span>
                          <span className="dash-tag">{draft.level}</span>
                        </div>
                        <h3 className="font-bold text-base text-slate-900">{draft.title}</h3>
                        <p className="text-xs text-slate-500">
                          {draft.category} &bull; {draft.modulesCount} Modules Drafted &bull; Last edited {draft.lastEdited}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCurriculumModalCourse({
                              id: draft.id,
                              code: draft.code,
                              title: draft.title,
                              category: draft.category,
                            })
                          }
                          className="dash-mini inline-flex items-center gap-1.5 font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3 text-blue-600" />
                          <span>Modules &amp; Gemini Quiz</span>
                        </button>
                        <Link
                          to="/instructor/media-studio"
                          className="dash-mini inline-flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-studio-lime" />
                          <span>AI Studio</span>
                        </Link>
                        <button
                          type="button"
                          className="dash-mini"
                          onClick={() =>
                            openEditInstructorCourse(draft.id, {
                              code: draft.code,
                              title: draft.title,
                              category: draft.category,
                              level: draft.level,
                              thumbnailUrl: draft.thumbnailUrl,
                              status: 'draft',
                            })
                          }
                        >
                          <Edit3 className="w-3 h-3 inline mr-1 text-slate-500" />
                          <span>Edit Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(draft.id, draft.title)}
                          disabled={deletingCourseId === draft.id}
                          className="dash-mini text-rose-600 hover:text-rose-800 hover:bg-rose-50 border border-rose-200 cursor-pointer disabled:opacity-50"
                          title="Delete Draft Course"
                        >
                          {deletingCourseId === draft.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                  <span className="text-3xl block mb-2">✏️</span>
                  <h3 className="font-semibold text-slate-800 text-base">No Draft Curricula</h3>
                  <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                    You have no drafts in progress. Use 'Create Course' to start building new lessons and modules.
                  </p>
                  <button
                    type="button"
                    className="mt-4 inline-flex items-center gap-2 bg-studio-ink text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:opacity-90 transition-opacity"
                    onClick={openCreateCourseModal}
                  >
                    <span>Create Course</span>
                    <span>+</span>
                  </button>
                </div>
              )
            )}
          </div>
        )}

        {/* ====================================================================
         * VIEW 3: STUDENTS
         * ==================================================================== */}
        {activeView === 'students' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">Students</h1>
              <p className="text-slate-500 text-xs mt-1">Everyone enrolled across your teaching and laboratory groups.</p>
            </div>

            <div className="dash-tabs">
              <button
                type="button"
                aria-pressed={studentFilter === 'all'}
                onClick={() => setStudentFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                aria-pressed={studentFilter === 'risk'}
                onClick={() => setStudentFilter('risk')}
              >
                At risk
              </button>
              <button
                type="button"
                aria-pressed={studentFilter === 'top'}
                onClick={() => setStudentFilter('top')}
              >
                Top performers
              </button>
            </div>

            <section className="dash-panel">
              {filteredStudents.length > 0 ? (
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Class</th>
                      <th>Score</th>
                      <th>Progress</th>
                      <th>Attendance</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((s, idx) => (
                      <tr key={idx}>
                        <td>
                          <b className="font-semibold text-slate-800">{s.name}</b>
                        </td>
                        <td>{classesData[s.classIdx]?.code || '—'}</td>
                        <td className="font-semibold">{s.score}%</td>
                        <td>
                          <div className="dash-pb" style={{ width: '100px' }}>
                            <i
                              style={{
                                width: `${s.score}%`,
                                background: s.risk ? 'var(--err)' : 'var(--ink)',
                              }}
                            ></i>
                          </div>
                        </td>
                        <td>{s.attendance}%</td>
                        <td>
                          <span className={`dash-tag ${s.risk ? 'r' : 'g'}`}>
                            {s.risk ? 'At risk' : 'On track'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-slate-400 text-xs py-8 text-center">
                  {students.length === 0 ? 'No enrolled students yet.' : 'No students match current search or filter query.'}
                </p>
              )}
            </section>
          </div>
        )}

        {/* ====================================================================
         * VIEW 4: GRADING
         * ==================================================================== */}
        {activeView === 'grading' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-studio-ink">Grading</h1>
              <p className="text-slate-500 text-xs mt-1">Enter a score out of 100 and optional technical feedback.</p>
            </div>

            <div className="dash-tabs">
              <button
                type="button"
                aria-pressed={gradingFilter === 'pending'}
                onClick={() => setGradingFilter('pending')}
              >
                To grade ({submissions.filter((s) => s.grade === null).length})
              </button>
              <button
                type="button"
                aria-pressed={gradingFilter === 'done'}
                onClick={() => setGradingFilter('done')}
              >
                Graded ({submissions.filter((s) => s.grade !== null).length})
              </button>
            </div>

            <div className="space-y-3">
              {submissions.filter((s) => (gradingFilter === 'pending' ? s.grade === null : s.grade !== null)).length > 0 ? (
                submissions
                  .filter((s) => (gradingFilter === 'pending' ? s.grade === null : s.grade !== null))
                  .map((p) => (
                  <div key={p.id} className="dash-gc">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <div className="dash-ic bg-slate-100 text-slate-800">
                          {p.student
                            .split(' ')
                            .map((w) => w[0])
                            .join('')}
                        </div>
                        <div>
                          <b className="font-semibold text-slate-800 text-sm block">{p.student}</b>
                          <small className="text-slate-500 text-xs">
                            {p.assignment} &bull; {classesData[p.classIdx]?.code || '—'}
                          </small>
                        </div>
                      </div>

                      {p.grade === null ? (
                        <span className="dash-tag">Submitted</span>
                      ) : (
                        <span className="dash-tag g font-bold">{p.grade} / 100</span>
                      )}
                    </div>

                    {p.grade === null ? (
                      <div className="mt-3">
                        <textarea
                          placeholder="Feedback for the student (optional rubric notes)"
                          aria-label="Feedback"
                          value={feedbackInput[p.id] || ''}
                          onChange={(e) =>
                            setFeedbackInput({ ...feedbackInput, [p.id]: e.target.value })
                          }
                        />
                        <div className="flex items-center gap-3 mt-2">
                          <input
                            className="dash-num"
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0–100"
                            aria-label="Score out of 100"
                            value={scoresInput[p.id] || ''}
                            onChange={(e) =>
                              setScoresInput({ ...scoresInput, [p.id]: e.target.value })
                            }
                          />
                          <button
                            type="button"
                            className="dash-mini"
                            onClick={() => handleSaveGrade(p.id, p.student)}
                          >
                            Save grade
                          </button>
                        </div>
                      </div>
                    ) : (
                      p.feedback && (
                        <p className="mt-3 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          {p.feedback}
                        </p>
                      )
                    )}
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-xs py-6 text-center">
                  {gradingFilter === 'pending'
                    ? 'The grading queue is clear. All lab submissions evaluated.'
                    : 'Nothing graded yet.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
         * VIEW 5: MEDIA LIBRARY & ASSET REGISTRY
         * ==================================================================== */}
        {activeView === 'media' && (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
            <MediaLibrarySection />
          </div>
        )}
      </main>

      {/* Course Curriculum, Video/Document Upload & Gemini AI Quiz Modal */}
      {curriculumModalCourse && (
        <CourseCurriculumModal
          isOpen={Boolean(curriculumModalCourse)}
          onClose={() => setCurriculumModalCourse(null)}
          course={curriculumModalCourse}
          onModulesUpdated={() => {
            loadInstructorData();
          }}
        />
      )}

      {/* Toast Alert Feedback */}
      {toastMessage && (
        <div className="dash-toast" role="status">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default InstructorDashboardPage;
