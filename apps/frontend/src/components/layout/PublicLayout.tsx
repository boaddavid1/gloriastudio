import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Menu,
  X,
  Compass,
  Sparkles,
  LayoutDashboard,
  ShieldCheck,
  Activity,
  Layers,
  LogOut,
  User,
  Award,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '@elearning/shared';
import { NotificationDropdown } from '../notifications/NotificationDropdown';

export interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/forgot-password' ||
    location.pathname === '/reset-password';
  const isHomePage = location.pathname === '/';
  const isCoursesPage = location.pathname.startsWith('/courses') || location.pathname.startsWith('/student/courses');
  const isPlaygroundPage = location.pathname === '/playground' || location.pathname === '/student/playground';

  if (isAuthPage || isCoursesPage || isHomePage || isPlaygroundPage) {
    return <>{children}</>;
  }

  const navLinks = [
    { label: 'Curriculum', href: '/courses', icon: <Compass className="w-4 h-4" /> },
    { label: 'Interactive Sandbox', href: '/playground', icon: <Layers className="w-4 h-4" /> },
    { label: 'Verify Credentials', href: '/verify', icon: <Award className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-surface-950 text-slate-100 flex flex-col antialiased selection:bg-electric-500/30 selection:text-white">
      {/* Top Banner Notice */}
      {!isHomePage && (
        <div className="bg-surface-900 border-b border-surface-800/80 px-4 py-1.5 text-center text-xs text-slate-400">
          <span className="inline-flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Phase 4 Active: Interactive Learning Workspace, Video Studio &amp; Code Sandbox</span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="hidden sm:inline text-slate-400">Client-Isolated Sandbox &bull; MySQL Progress Tracking</span>
          </span>
        </div>
      )}

      {/* Main Header */}
      {!isHomePage && (
        <header className="sticky top-0 z-40 bg-surface-900/90 backdrop-blur-md border-b border-surface-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Brand Logo & Name */}
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="p-2.5 rounded-xl bg-electric-600/10 border border-electric-500/30 text-electric-400 group-hover:bg-electric-600/20 group-hover:border-electric-400 transition-colors">
                <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <span className="text-base sm:text-xl font-extrabold tracking-tight text-white flex flex-col items-start sm:flex-row sm:items-center sm:space-x-1.5 leading-none">
                  <span>VANGUARD</span>
                  <span className="text-electric-400 font-medium text-[9px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded bg-surface-800 border border-surface-700 mt-0.5 sm:mt-0">
                    STUDIO
                  </span>
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:block tracking-wide">
                  Interactive E-Learning &amp; Media Foundation
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-slate-300">
              <Link
                to="/courses"
                className={`transition-colors hover:text-white flex items-center space-x-1.5 ${
                  location.pathname === '/courses' ? 'text-electric-400 font-semibold' : ''
                }`}
              >
                <Compass className="w-4 h-4 text-electric-400" />
                <span>Curriculum</span>
              </Link>

              <Link
                to="/verify"
                className={`transition-colors hover:text-white flex items-center space-x-1.5 ${
                  location.pathname === '/verify' ? 'text-electric-400 font-semibold' : ''
                }`}
              >
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Verify Honors</span>
              </Link>

              <div className="h-5 w-px bg-surface-800" aria-hidden="true" />

              <div className="flex items-center space-x-2">
                {isAuthenticated && user && (
                  <>
                    {(user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) ? (
                      <Link to="/admin/dashboard">
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-studio-lime text-studio-ink font-bold transition-colors flex items-center space-x-1 shadow-sm">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Admin Portal</span>
                        </span>
                      </Link>
                    ) : user.role === UserRole.INSTRUCTOR ? (
                      <Link to="/instructor/dashboard">
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-surface-800 hover:bg-surface-700 text-slate-300 transition-colors border border-surface-700 flex items-center space-x-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Instructor Portal</span>
                        </span>
                      </Link>
                    ) : (
                      <Link to="/student/dashboard">
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-surface-800 hover:bg-surface-700 text-slate-300 transition-colors border border-surface-700 flex items-center space-x-1">
                          <LayoutDashboard className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Student Portal</span>
                        </span>
                      </Link>
                    )}
                  </>
                )}
              </div>
            </nav>

            {/* Desktop Auth CTAs */}
            <div className="hidden md:flex items-center space-x-3">
              {isAuthenticated && user ? (
                <>
                  <NotificationDropdown
                    buttonClassName="relative p-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-slate-300 hover:text-white transition-colors border border-surface-700 cursor-pointer"
                    iconClassName="w-4 h-4 text-violet-400"
                    badgeClassName="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-500 ring-2 ring-surface-900"
                  />

                  <Link
                    to="/profile"
                    className="flex items-center space-x-2 py-1 px-3 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 text-white transition-colors"
                  >
                    <div className="w-6 h-6 rounded-lg bg-violet-600 text-[11px] font-bold flex items-center justify-center text-white">
                      {user.fullName
                        ? user.fullName
                            .split(' ')
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2)
                        : 'U'}
                    </div>
                    <span className="text-xs font-semibold text-slate-200 truncate max-w-[140px]">
                      {user.fullName}
                    </span>
                  </Link>

                  <button
                    onClick={() => logout()}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-950/30 hover:bg-rose-900/40 border border-rose-800/50 text-xs font-medium text-rose-300 hover:text-white transition"
                    title="Log Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login">
                    <Button size="sm" variant="ghost">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button size="sm" variant="primary">
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle navigation"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-surface-800 focus:outline-none"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-surface-900 border-b border-surface-800 px-4 pt-3 pb-6 space-y-4">
            <nav className="space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-surface-800"
                >
                  <span className="text-electric-400">{link.icon}</span>
                  <span>{link.label}</span>
                </Link>
              ))}
            </nav>

            {isAuthenticated && user && (
              <div className="pt-3 border-t border-surface-800 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-3">
                  Your Portal
                </p>
                {(user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) ? (
                  <Link
                    to="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 text-sm text-studio-lime hover:text-white font-bold"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Super Admin Portal</span>
                  </Link>
                ) : user.role === UserRole.INSTRUCTOR ? (
                  <Link
                    to="/instructor/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 text-sm text-slate-300 hover:text-white"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Instructor Dashboard</span>
                  </Link>
                ) : (
                  <Link
                    to="/student/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 text-sm text-slate-300 hover:text-white"
                  >
                    <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                    <span>Student Dashboard</span>
                  </Link>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-surface-800 flex flex-col space-y-2">
              {isAuthenticated && user ? (
                <>
                  <div className="px-3 py-1.5 text-xs text-slate-400">
                    Signed in as <strong className="text-white">{user.fullName}</strong>
                  </div>
                  <div className="px-3 py-1 flex items-center justify-between">
                    <span className="text-sm text-slate-300">Notifications</span>
                    <NotificationDropdown
                      buttonClassName="relative p-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-slate-300 hover:text-white transition-colors border border-surface-700 cursor-pointer"
                      iconClassName="w-4 h-4 text-violet-400"
                      badgeClassName="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-500 ring-2 ring-surface-900"
                    />
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 text-sm text-slate-300 hover:text-white"
                  >
                    <User className="w-4 h-4 text-violet-400" />
                    <span>My Profile</span>
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    className="flex items-center space-x-2 px-3 py-2 text-sm text-rose-400 hover:text-rose-300 w-full text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button size="md" variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button size="md" variant="primary" className="w-full">
                      Create Student Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      )}

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Public Footer */}
      <footer className="bg-surface-900/95 border-t border-surface-800/80 pt-12 pb-8 mt-16 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-surface-800">
            {/* Column 1: Brand & Regional Mission */}
            <div className="space-y-3 md:col-span-1">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-electric-600/10 border border-electric-500/20 text-electric-400">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="font-bold text-white text-base">VANGUARD STUDIO</span>
              </div>
              <p className="text-slate-400 leading-relaxed text-xs">
                A purpose-built education and media technology studio equipping developers, researchers, and creators with practical engineering competencies across Africa.
              </p>
              <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                <Sparkles className="w-3.5 h-3.5 text-electric-400" />
                <span>Original Final-Year Academic Project</span>
              </div>
            </div>

            {/* Column 2: Academic Disciplines */}
            <div className="space-y-2">
              <h4 className="font-semibold text-white text-xs tracking-wider uppercase">
                Curriculum Areas
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li><Link to="/courses" className="hover:text-slate-200 transition-colors">Distributed Web Systems</Link></li>
                <li><Link to="/courses" className="hover:text-slate-200 transition-colors">Indigenous NLP &amp; Speech</Link></li>
                <li><Link to="/courses" className="hover:text-slate-200 transition-colors">Interactive Media Storytelling</Link></li>
                <li><Link to="/courses" className="hover:text-slate-200 transition-colors">Defensive Cloud Architecture</Link></li>
              </ul>
            </div>

            {/* Column 3: Platform Architecture */}
            <div className="space-y-2">
              <h4 className="font-semibold text-white text-xs tracking-wider uppercase">
                Architecture &amp; Proofs
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li><Link to="/courses" className="hover:text-slate-200 transition-colors">Course Catalog &amp; Labs</Link></li>
                <li><Link to="/playground" className="hover:text-slate-200 transition-colors">Client Code Sandbox</Link></li>
                <li><Link to="/verify" className="hover:text-slate-200 transition-colors">Cryptographic Verification</Link></li>
                <li><span className="text-slate-500">Tier-3 Relational Architecture</span></li>
              </ul>
            </div>

            {/* Column 4: Governance */}
            <div className="space-y-2">
              <h4 className="font-semibold text-white text-xs tracking-wider uppercase">
                Academic Integrity
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Independent platform design. No proprietary third-party templates, copyrighted branding, or mock AI endpoints. Built with standard React, Express, MySQL, and Zod.
              </p>
              <div className="pt-1 text-[11px] text-slate-500 font-mono">
                Build: v0.2.0-phase2
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-slate-500 text-[11px] gap-3">
            <p>&copy; {new Date().getFullYear()} Vanguard Studio E-Learning &amp; Media Studio. All rights reserved.</p>
            <div className="flex space-x-4">
              <span className="hover:text-slate-400 cursor-pointer">Privacy Charter</span>
              <span>&bull;</span>
              <span className="hover:text-slate-400 cursor-pointer">Terms of Participation</span>
              <span>&bull;</span>
              <span className="hover:text-slate-400 cursor-pointer">Accessibility Statement</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

