import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, ExternalLink, CheckCircle2 } from 'lucide-react';
import { Course } from '../../types/course';

export interface CourseCardProps {
  course: Course;
  className?: string;
  to?: string;
  onSelect?: () => void;
  onAction?: (e: React.MouseEvent) => void;
  isEnrolled?: boolean;
  progress?: number;
  priceLabel?: string;
  actionLabel?: string;
}

const SAVED_COURSES_KEY = 'gloria_saved_courses';

function getSavedCourses(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_COURSES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const PASTEL_PALETTES = [
  'from-[#FFDCE4] via-[#FFE9EE] to-[#FFF2F5]',
  'from-[#FDE0DC] via-[#FFEBE8] to-[#FFF5F3]',
  'from-[#FFE3D8] via-[#FFEDE6] to-[#FFF6F2]',
  'from-[#FCE1EE] via-[#FDECF4] to-[#FFF5FA]',
];

function getPaletteForCourse(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % PASTEL_PALETTES.length;
  }
  return PASTEL_PALETTES[Math.abs(hash) % PASTEL_PALETTES.length];
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  className = '',
  to,
  onSelect,
  onAction,
  isEnrolled: isEnrolledProp,
  progress: progressProp,
  priceLabel,
  actionLabel,
}) => {
  const targetPath = to || `/courses/${course.id}`;
  const isEnrolled = isEnrolledProp ?? course.isEnrolled ?? false;
  const progress = progressProp ?? course.progress ?? 0;

  const [imgFailed, setImgFailed] = useState(false);
  const [isSaved, setIsSaved] = useState<boolean>(() =>
    getSavedCourses().includes(course.id)
  );

  const toggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsSaved((prev) => {
      const next = !prev;
      try {
        const current = getSavedCourses();
        const updated = next
          ? Array.from(new Set([...current, course.id]))
          : current.filter((cid) => cid !== course.id);
        window.localStorage.setItem(SAVED_COURSES_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage failures
      }
      return next;
    });
  };

  const ratingVal = Number(course.rating ?? 4.8).toFixed(1);
  const rawPrice = (course as any).price;
  const formattedPrice =
    priceLabel ??
    (typeof rawPrice === 'number' && rawPrice > 0
      ? `$${rawPrice.toLocaleString()}`
      : 'Free');

  const ctaText =
    actionLabel ||
    (isEnrolled ? (progress >= 100 ? 'Completed' : 'Continue') : 'Enroll Now');

  const descriptionText =
    course.tagline ||
    course.overview ||
    'Master core studio workflows, hands-on architecture, and production deliverables.';

  const paletteGradient = getPaletteForCourse(String(course.id || course.title));
  const showImage = Boolean(course.thumbnailUrl) && !imgFailed;

  const handleCardSurfaceClick = (e: React.MouseEvent) => {
    if (onSelect) {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <article
      className={`group relative bg-white rounded-[28px] p-2.5 border border-slate-100 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] hover:shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18)] hover:-translate-y-1 transition-all duration-300 flex flex-col ${
        onSelect ? 'cursor-pointer' : ''
      } ${className}`}
      onClick={onSelect ? handleCardSurfaceClick : undefined}
    >
      {/* Top Artwork Container with Slanted Stepped Cutout */}
      <div
        className={`relative h-48 sm:h-52 w-full rounded-[22px] overflow-hidden bg-gradient-to-br ${paletteGradient} shrink-0`}
      >
        {onSelect ? (
          <div className="w-full h-full">
            {showImage ? (
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <FallbackStudioArtwork />
            )}
          </div>
        ) : (
          <Link to={targetPath} className="block w-full h-full" aria-label={course.title}>
            {showImage ? (
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <FallbackStudioArtwork />
            )}
          </Link>
        )}

        {/* Top-Right Heart Button */}
        <button
          type="button"
          onClick={toggleSave}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${course.title} from saved courses` : `Save ${course.title}`}
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white shadow-[0_6px_16px_rgba(15,23,42,0.12)] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isSaved
                ? 'text-[#F25C54] fill-[#F25C54]'
                : 'text-[#F25C54] fill-[#F25C54]/20 hover:fill-[#F25C54]/45'
            }`}
          />
        </button>

        {/* Bottom-Left Floating Rating Pill */}
        <div className="absolute bottom-2.5 left-3 z-20 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 shadow-[0_6px_16px_rgba(15,23,42,0.1)]">
          <span className="text-[12px] font-bold text-slate-900 leading-none">
            {ratingVal}
          </span>
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
        </div>

        {/* Signature Diagonal Stepped White Shelf */}
        <svg
          viewBox="0 0 400 46"
          preserveAspectRatio="none"
          className="absolute -bottom-px left-0 right-0 w-full h-[46px] pointer-events-none z-10"
          aria-hidden="true"
        >
          <path
            d="M0,46 L0,45 L118,45 C130,45 137,40 144,32 L162,14 C169,6 176,2 188,2 L400,2 L400,46 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {/* Card Body */}
      <div className="flex-1 flex flex-col px-3.5 sm:px-4 pt-1 pb-3.5 sm:pb-4">
        {onSelect ? (
          <h3 className="text-[17px] sm:text-[18px] font-bold text-[#EE723F] group-hover:text-[#DC5F2C] transition-colors leading-snug line-clamp-2">
            {course.title}
          </h3>
        ) : (
          <h3 className="text-[17px] sm:text-[18px] font-bold text-[#EE723F] group-hover:text-[#DC5F2C] transition-colors leading-snug line-clamp-2">
            <Link to={targetPath}>{course.title}</Link>
          </h3>
        )}

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-slate-600">
            {course.level}
          </span>
          {isEnrolled && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                progress >= 100
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-orange-50 text-[#EE723F] border border-orange-200'
              }`}
            >
              {progress >= 100 ? 'Completed' : `${progress}% Complete`}
            </span>
          )}
        </div>

        <p className="mt-2 text-xs sm:text-[13px] text-slate-500 leading-relaxed line-clamp-3">
          {descriptionText}
        </p>

        {isEnrolled && (
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progress >= 100 ? 'bg-emerald-500' : 'bg-[#F47340]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}

        {/* Footer: Price + Pill CTA */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <span className="text-xl sm:text-[22px] font-bold text-slate-950 tracking-tight leading-none">
            {formattedPrice}
          </span>

          {onAction ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAction(e);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F47340] hover:bg-[#E5622F] text-white font-semibold text-xs sm:text-[13px] px-4 sm:px-5 py-2 sm:py-2.5 shadow-[0_8px_20px_-6px_rgba(244,115,64,0.55)] hover:shadow-[0_12px_24px_-6px_rgba(244,115,64,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{ctaText}</span>
              {isEnrolled && progress >= 100 ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ExternalLink className="w-3.5 h-3.5 shrink-0 stroke-[2.2]" />
              )}
            </button>
          ) : onSelect ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F47340] hover:bg-[#E5622F] text-white font-semibold text-xs sm:text-[13px] px-4 sm:px-5 py-2 sm:py-2.5 shadow-[0_8px_20px_-6px_rgba(244,115,64,0.55)] hover:shadow-[0_12px_24px_-6px_rgba(244,115,64,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{ctaText}</span>
              {isEnrolled && progress >= 100 ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ExternalLink className="w-3.5 h-3.5 shrink-0 stroke-[2.2]" />
              )}
            </button>
          ) : (
            <Link
              to={targetPath}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F47340] hover:bg-[#E5622F] text-white font-semibold text-xs sm:text-[13px] px-4 sm:px-5 py-2 sm:py-2.5 shadow-[0_8px_20px_-6px_rgba(244,115,64,0.55)] hover:shadow-[0_12px_24px_-6px_rgba(244,115,64,0.65)] transition-all whitespace-nowrap shrink-0"
            >
              <span>{ctaText}</span>
              {isEnrolled && progress >= 100 ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ExternalLink className="w-3.5 h-3.5 shrink-0 stroke-[2.2]" />
              )}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

const FallbackStudioArtwork: React.FC = () => (
  <div className="w-full h-full flex items-center justify-center p-4 pb-8 select-none pointer-events-none">
    <svg
      viewBox="0 0 280 160"
      className="w-full max-w-[230px] h-auto drop-shadow-[0_12px_18px_rgba(99,102,241,0.16)]"
      aria-hidden="true"
    >
      {/* Curved Bezier Arch */}
      <path
        d="M84,64 C94,20 186,20 196,64"
        fill="none"
        stroke="#6BC17B"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="84" cy="64" r="5" fill="#635BFF" />
      <circle cx="140" cy="30" r="5" fill="#635BFF" />
      <circle cx="196" cy="64" r="5" fill="#635BFF" />

      {/* Left Floating Tool Dock */}
      <rect x="44" y="24" width="20" height="84" rx="7" fill="#FFFFFF" opacity="0.95" />
      <rect x="50" y="34" width="8" height="8" rx="2.5" fill="#635BFF" />
      <text x="54" y="59" textAnchor="middle" fontSize="11" fontWeight="700" fill="#3B368F">
        T
      </text>
      <circle cx="54" cy="74" r="4" fill="#4B4DED" />
      <rect x="49" y="88" width="10" height="2" rx="1" fill="#A5B4FC" />
      <rect x="49" y="94" width="10" height="2" rx="1" fill="#A5B4FC" />

      {/* Center Pen Nib */}
      <path d="M140,36 L154,60 L147,74 L133,74 L126,60 Z" fill="#F8FAFC" />
      <circle cx="140" cy="59" r="3.2" fill="#4F46E5" />
      <line x1="140" y1="36" x2="140" y2="56" stroke="#6366F1" strokeWidth="1.5" />
      <rect x="131" y="75" width="18" height="10" rx="3" fill="#6C63FF" />

      {/* Violet Cushion Base + Studio Laptop */}
      <ellipse cx="140" cy="128" rx="34" ry="15" fill="#816BFF" />
      <rect x="122" y="90" width="44" height="30" rx="5" fill="#EEF2FF" stroke="#635BFF" strokeWidth="2.5" />
      <rect x="127" y="96" width="22" height="5" rx="2.5" fill="#A5B4FC" />
      <rect x="151" y="96" width="10" height="5" rx="2.5" fill="#635BFF" />
      <rect x="127" y="105" width="34" height="4" rx="2" fill="#CBD5E1" />
      <rect x="127" y="112" width="24" height="4" rx="2" fill="#CBD5E1" />
      <path d="M116,120 L164,120 L170,130 L110,130 Z" fill="#A594FF" />

      {/* Right Orange Pointer & Wave */}
      <path
        d="M158,76 Q178,66 196,79 T228,82"
        fill="none"
        stroke="#6366F1"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M196,98 L222,114 L210,118 L206,130 Z" fill="#F47340" />

      {/* Dashed Trail + Small Cursor */}
      <path
        d="M84,74 Q102,88 98,108"
        fill="none"
        stroke="#6366F1"
        strokeWidth="2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <path d="M84,96 L98,106 L89,109 L85,118 Z" fill="#334155" />
    </svg>
  </div>
);
