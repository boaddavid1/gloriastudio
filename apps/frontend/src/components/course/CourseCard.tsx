import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, BookOpen, Star, ArrowRight, ShieldCheck } from 'lucide-react';
import { Course } from '../../types/course';
import { Badge } from '../ui/Badge';

export interface CourseCardProps {
  course: Course;
  className?: string;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, className = '' }) => {
  const levelVariantMap: Record<Course['level'], 'default' | 'primary' | 'warning'> = {
    Beginner: 'default',
    Intermediate: 'primary',
    Advanced: 'warning',
  };

  const instructorName =
    typeof course.instructor === 'object' && course.instructor?.name
      ? course.instructor.name
      : (course as any).instructorName ||
        (typeof course.instructor === 'string' ? course.instructor : 'Faculty Instructor');

  const instructorInitials = instructorName
    ? instructorName
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'FI';

  const ratingVal = Number(course.rating ?? 5.0).toFixed(1);

  return (
    <div
      className={`group bg-surface-900 border border-surface-700/80 hover:border-surface-600 rounded-2xl flex flex-col justify-between overflow-hidden shadow-card hover:shadow-elevation transition-all duration-200 ${className}`}
    >
      <div>
        {/* Course Thumbnail Image */}
        {course.thumbnailUrl && (
          <Link to={`/courses/${course.id}`} className="block relative aspect-video overflow-hidden bg-slate-950 border-b border-surface-800/80">
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-3 left-3">
              <span className="font-mono text-[10px] font-bold text-white bg-black/60 backdrop-blur-md px-2 py-0.5 rounded border border-white/20">
                {course.code}
              </span>
            </div>
            <div className="absolute top-3 right-3">
              <Badge size="sm" variant={levelVariantMap[course.level]}>
                {course.level}
              </Badge>
            </div>
          </Link>
        )}

        {/* Card Header Banner / Tag bar */}
        <div className="p-5 pb-4 border-b border-surface-800/80 bg-surface-950/40">
          {!course.thumbnailUrl && (
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[11px] font-bold text-electric-400 bg-electric-500/10 px-2 py-0.5 rounded border border-electric-500/20">
                {course.code}
              </span>
              <div className="flex items-center space-x-1.5">
                <Badge size="sm" variant={levelVariantMap[course.level]}>
                  {course.level}
                </Badge>
              </div>
            </div>
          )}

          <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-electric-300 transition-colors line-clamp-2 leading-snug">
            <Link to={`/courses/${course.id}`}>{course.title}</Link>
          </h3>
        </div>

        {/* Card Body */}
        <div className="p-5 space-y-3.5">
          <p className="text-xs sm:text-sm text-slate-400 line-clamp-2 leading-relaxed">
            {course.tagline}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-1">
            <div className="flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{course.durationHours} hrs total</span>
            </div>
            <div className="flex items-center space-x-1">
              <BookOpen className="w-3.5 h-3.5 text-slate-500" />
              <span>{course.totalModules} modules</span>
            </div>
            <div className="flex items-center space-x-1 text-amber-400 font-medium">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>{ratingVal}</span>
              <span className="text-slate-500 font-normal">({course.reviewCount || 0})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <div className="p-5 pt-3.5 border-t border-surface-800/80 bg-surface-950/30 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 rounded-full bg-surface-800 border border-surface-700 flex items-center justify-center text-[10px] font-semibold text-slate-300 uppercase">
            {instructorInitials}
          </div>
          <div className="truncate max-w-[130px] sm:max-w-[160px]">
            <span className="text-slate-300 font-medium truncate block">
              {instructorName}
            </span>
          </div>
          {(course.instructor?.verified ?? true) && (
            <ShieldCheck className="w-3.5 h-3.5 text-electric-400 shrink-0" aria-label="Verified Instructor" />
          )}
        </div>

        <Link
          to={`/courses/${course.id}`}
          className="inline-flex items-center space-x-1 text-xs font-semibold text-electric-400 hover:text-electric-300 transition-colors group-hover:translate-x-0.5"
        >
          <span>View Curriculum</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

