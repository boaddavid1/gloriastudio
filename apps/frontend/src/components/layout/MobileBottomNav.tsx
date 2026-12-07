import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Code2,
  Sparkles,
  User,
} from 'lucide-react';

export interface MobileBottomNavProps {
  onOpenAiTutor?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenAiTutor }) => {
  const location = useLocation();
  const pathname = location.pathname;

  const isDashboard = pathname.startsWith('/student/dashboard');
  const isCourses = pathname.startsWith('/student/courses') || pathname.startsWith('/courses');
  const isPlayground = pathname.startsWith('/student/playground') || pathname.startsWith('/playground');
  const isProfile = pathname.startsWith('/student/profile') || pathname.startsWith('/profile');

  return (
    <nav
      aria-label="Mobile Navigation"
      className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-2 py-1 flex items-center justify-around shadow-lg pb-[calc(4px+env(safe-area-inset-bottom,0px))]"
    >
      {/* 1. Dashboard */}
      <Link
        to="/student/dashboard"
        className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 rounded-xl transition-colors ${
          isDashboard
            ? 'text-[#0d0d0d] font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`p-1 rounded-lg ${
            isDashboard ? 'bg-[#d4fb52] text-[#0d0d0d]' : ''
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight">Overview</span>
      </Link>

      {/* 2. Courses */}
      <Link
        to="/student/courses"
        className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 rounded-xl transition-colors ${
          isCourses
            ? 'text-[#0d0d0d] font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`p-1 rounded-lg ${
            isCourses ? 'bg-[#d4fb52] text-[#0d0d0d]' : ''
          }`}
        >
          <Compass className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight">Courses</span>
      </Link>

      {/* 3. Code Playground */}
      <Link
        to="/student/playground"
        className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 rounded-xl transition-colors ${
          isPlayground
            ? 'text-[#0d0d0d] font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`p-1 rounded-lg ${
            isPlayground ? 'bg-[#d4fb52] text-[#0d0d0d]' : ''
          }`}
        >
          <Code2 className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight">Playground</span>
      </Link>

      {/* 4. AI Tutor */}
      {onOpenAiTutor ? (
        <button
          type="button"
          onClick={onOpenAiTutor}
          className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 rounded-xl text-slate-500 hover:text-slate-800 transition-colors"
          title="Open Vanguard Studio AI Tutor"
        >
          <div className="p-1 rounded-lg bg-violet-100 text-violet-700">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight text-violet-700 font-semibold">
            AI Tutor
          </span>
        </button>
      ) : (
        <Link
          to="/student/dashboard"
          className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 rounded-xl text-slate-500 hover:text-slate-800 transition-colors"
        >
          <div className="p-1 rounded-lg bg-violet-100 text-violet-700">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight text-violet-700 font-semibold">
            AI Tutor
          </span>
        </Link>
      )}

      {/* 5. Profile */}
      <Link
        to="/student/profile"
        className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1 rounded-xl transition-colors ${
          isProfile
            ? 'text-[#0d0d0d] font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`p-1 rounded-lg ${
            isProfile ? 'bg-[#d4fb52] text-[#0d0d0d]' : ''
          }`}
        >
          <User className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight">Profile</span>
      </Link>
    </nav>
  );
};

