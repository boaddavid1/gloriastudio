import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, BarChart3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NotificationDropdown } from '../notifications/NotificationDropdown';

export type InstructorView = 'overview' | 'classes' | 'students' | 'grading' | 'media';

interface InstructorPortalShellProps {
  activeView: InstructorView;
  onSelectView: (view: InstructorView) => void;
  pendingGradingCount?: number;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  toastMessage?: string | null;
  children: React.ReactNode;
}

export const InstructorPortalShell: React.FC<InstructorPortalShellProps> = ({
  activeView,
  onSelectView,
  pendingGradingCount = 0,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search student rosters, course grades, submissions...',
  toastMessage,
  children,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const instructorName = user?.fullName || 'Course Instructor';
  const instructorInitials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'CI';

  const navItems: Array<{ id: InstructorView; glyph: string; label: string }> = [
    { id: 'overview', glyph: '▦', label: 'Overview' },
    { id: 'classes', glyph: '▤', label: 'My classes' },
    { id: 'students', glyph: '◍', label: 'Students' },
    { id: 'grading', glyph: '✎', label: 'Grading' },
    { id: 'media', glyph: '☁', label: 'Media Library' },
  ];

  return (
    <div className="dash-app font-tight selection:bg-studio-lime selection:text-studio-ink">
      {/* Left Navigation Sidebar */}
      <nav className="dash-nav" aria-label="Main">
        <Link to="/" className="dash-logo">
          <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
            <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
          </svg>
          <span>VANGUARD STUDIO</span>
        </Link>
        <span className="dash-role mono">Tutor portal</span>

        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            data-v={item.id}
            aria-current={activeView === item.id ? 'page' : undefined}
            onClick={() => onSelectView(item.id)}
          >
            <span>{item.glyph}</span>
            <span>{item.label}</span>
          </button>
        ))}

        <Link
          to="/instructor/media-studio"
          className="flex items-center space-x-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 bg-studio-lime/40 hover:bg-studio-lime transition-all mt-2 border border-studio-lime shadow-xs group"
        >
          <span className="text-sm group-hover:rotate-12 transition-transform">✦</span>
          <span>AI Media Studio</span>
        </Link>

        <div className="dash-sp" />

        <div className="dash-up card">
          <b>{pendingGradingCount > 0 ? `${pendingGradingCount} Pending Submissions` : 'Academic Queue Up to Date'}</b>
          {pendingGradingCount > 0
            ? 'Review and grade student lab submissions.'
            : 'All submitted student assignments are evaluated.'}
        </div>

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
        <div className="dash-bar">
          <input
            className="dash-search"
            type="search"
            placeholder={searchPlaceholder}
            aria-label="Search tutor portal"
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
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
                  <b style={{ fontWeight: 600 }} className="group-hover:text-studio-blue transition-colors truncate max-w-[140px]">
                    {instructorName}
                  </b>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </div>
                <small style={{ color: 'var(--mute)' }}>Course Instructor</small>
              </div>
              <div className="dash-av" aria-hidden="true" style={{ background: '#6d5a7a', color: '#ffffff' }}>
                {instructorInitials}
              </div>
            </button>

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
                  <Link
                    to="/profile"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>My Profile &amp; Courses</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectView('overview');
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 text-left transition-colors font-medium cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Overview Metrics</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setIsUserMenuOpen(false);
                      await logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 text-left transition-colors font-medium border-t border-slate-100 mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {children}
      </main>

      {toastMessage && (
        <div className="dash-toast" role="status">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

