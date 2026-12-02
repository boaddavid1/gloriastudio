import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AlertCircle,
  BookOpen,
  Clock,
  ExternalLink,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { UserRole } from '@elearning/shared';
import { useAuth } from '../context/AuthContext';
import { CourseService } from '../services/courseService';
import { Course } from '../types/course';
import { CourseCurriculumWorkspace } from '../components/instructor/CourseCurriculumWorkspace';
import { AdminPortalShell, AdminTab } from '../components/admin/AdminPortalShell';
import { InstructorPortalShell, InstructorView } from '../components/instructor/InstructorPortalShell';

export const CourseModulesPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [moduleCount, setModuleCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const isAdminRoute =
    location.pathname.startsWith('/admin') ||
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPER_ADMIN ||
    user?.email === 'dwamena@admin.com';

  const backPath = isAdminRoute
    ? '/admin/dashboard?tab=courses'
    : '/instructor/dashboard?view=classes';
  const backLabel = isAdminRoute ? 'Back to Course Catalog' : 'Back to My Classes';

  const loadCourse = async () => {
    if (!courseId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await CourseService.getCourse(courseId);
      setCourse(data);
      setModuleCount(Array.isArray(data.modules) ? data.modules.length : Number(data.totalModules || 0));
    } catch (err: any) {
      setError(err?.message || 'Unable to load course details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  const handleAdminTabSelect = (tab: AdminTab) => {
    navigate(`/admin/dashboard?tab=${tab}`);
  };

  const handleInstructorViewSelect = (view: InstructorView) => {
    navigate(`/instructor/dashboard?view=${view}`);
  };

  const pageBody = (
    <div className="space-y-5 max-w-6xl mx-auto w-full">
      {/* Breadcrumb & Context Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(backPath)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0 transition shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>

          {course && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 truncate">
              <span>/</span>
              <span className="font-mono font-bold text-slate-700">{course.code}</span>
              <span className="truncate font-medium text-slate-800">{course.title}</span>
              <span>/</span>
              <span className="font-semibold text-indigo-700">Modules</span>
            </div>
          )}
        </div>

        {course && (
          <Link
            to={`/courses/${course.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-semibold shrink-0 transition shadow-xs"
          >
            <span>View Live Course</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3 shadow-xs">
          <RefreshCw className="w-7 h-7 animate-spin text-slate-700 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">Loading course studio...</p>
          <p className="text-xs text-slate-500">Fetching syllabus structure, videos, and assessments.</p>
        </div>
      ) : error || !course ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-10 text-center space-y-4 shadow-xs">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <div>
            <h1 className="text-base font-bold text-slate-900">Course Not Found</h1>
            <p className="text-xs text-slate-500 mt-1">{error || 'The requested course could not be loaded.'}</p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadCourse}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-black cursor-pointer"
            >
              {backLabel}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          {/* Course Hero Header */}
          <div className="bg-slate-900 text-white px-6 py-6 sm:px-8 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              {course.thumbnailUrl ? (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-700 shrink-0 bg-slate-800"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 text-blue-300">
                  <BookOpen className="w-7 h-7" />
                </div>
              )}
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-500/20 text-blue-300 font-semibold uppercase">
                    {course.code}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300 uppercase">
                    {course.category}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/20 text-emerald-300 uppercase">
                    {(course as any).status || 'published'}
                  </span>
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight truncate">
                  {course.title} — Syllabus &amp; Modules
                </h1>
                <p className="text-xs text-slate-400">
                  Author curriculum modules, upload video &amp; Word/PDF documents, and generate Gemini assessments.
                </p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1 shrink-0 text-xs text-slate-300 font-mono">
              <div className="inline-flex items-center gap-1.5 bg-slate-800 px-3 py-1 rounded-full">
                <Layers className="w-3.5 h-3.5 text-studio-lime" />
                <span>{moduleCount} {moduleCount === 1 ? 'Module' : 'Modules'}</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="w-3 h-3" />
                <span>{course.durationHours || 24}h · {course.level || 'Beginner'}</span>
              </div>
            </div>
          </div>

          {/* Full-Page Curriculum Authoring Workspace */}
          <CourseCurriculumWorkspace
            course={{
              id: course.id,
              code: course.code,
              title: course.title,
              category: course.category,
            }}
            active={true}
            mode="page"
            onModulesUpdated={(count) => {
              if (typeof count === 'number') {
                setModuleCount(count);
              }
            }}
          />
        </div>
      )}
    </div>
  );

  if (isAdminRoute) {
    return (
      <AdminPortalShell
        activeTab="courses"
        onSelectTab={handleAdminTabSelect}
        isLoading={isLoading}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Modules Studio — use the sidebar to jump to any Admin tab"
      >
        {pageBody}
      </AdminPortalShell>
    );
  }

  return (
    <InstructorPortalShell
      activeView="classes"
      onSelectView={handleInstructorViewSelect}
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Search curriculum modules or jump via sidebar..."
    >
      <div className="p-2 sm:p-4">{pageBody}</div>
    </InstructorPortalShell>
  );
};

export default CourseModulesPage;
