import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  Compass,
  Code2,
  Video,
  Bot,
  Award,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  User,
  Sliders,
  ExternalLink,
  Info,
} from 'lucide-react';
import { Breadcrumbs, BreadcrumbItem } from '../ui/Breadcrumbs';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../context/AuthContext';

export interface DashboardLayoutProps {
  role: 'student' | 'instructor';
  breadcrumbs?: BreadcrumbItem[];
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  role,
  breadcrumbs = [],
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [previewModalFeature, setPreviewModalFeature] = useState<{
    title: string;
    phase: string;
    description: string;
  } | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/login');
    }
  };

  const isStudent = role === 'student';

  const mainNavItems = isStudent
    ? [
        {
          label: 'Overview',
          href: '/student/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
          isReady: true,
        },
        {
          label: 'Course Catalogue',
          href: '/courses',
          icon: <Compass className="w-4 h-4" />,
          isReady: true,
        },
        {
          label: 'Interactive Labs',
          href: '#',
          icon: <Code2 className="w-4 h-4" />,
          isReady: false,
          phase: 'Phase 4 (Sandboxed Code Runner)',
          desc: 'The browser-based code execution sandbox with containerised Node.js & Python environments will be connected in Phase 4.',
        },
        {
          label: 'Media Studio',
          href: '#',
          icon: <Video className="w-4 h-4" />,
          isReady: false,
          phase: 'Phase 4 (Interactive Media Studio)',
          desc: 'The adaptive HLS video player, video branching editor, and audio processing studio will be connected in Phase 4.',
        },
        {
          label: 'AI Learning Tutor',
          href: '#',
          icon: <Bot className="w-4 h-4" />,
          isReady: false,
          phase: 'Phase 4 (AI Tutor Integration)',
          desc: 'The Gemini-powered contextual tutoring assistant with code explanation and curriculum guidance will be activated in Phase 4.',
        },
        {
          label: 'Certificates & Portfolio',
          href: '#',
          icon: <Award className="w-4 h-4" />,
          isReady: false,
          phase: 'Phase 5 (Cryptographic Credentialing)',
          desc: 'Tamper-evident course certificates with public verification hashes will be generated upon capstone project completion.',
        },
      ]
    : [
        {
          label: 'Instructor Overview',
          href: '/instructor/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
          isReady: true,
        },
        {
          label: 'Curriculum & Courses',
          href: '/courses',
          icon: <BookOpen className="w-4 h-4" />,
          isReady: true,
        },
        {
          label: 'Course Studio Authoring',
          href: '#',
          icon: <Sliders className="w-4 h-4" />,
          isReady: false,
          phase: 'Phase 3 (Instructor CMS)',
          desc: 'Course creation, syllabus builder, and video asset management will connect to backend authoring endpoints in Phase 3.',
        },
        {
          label: 'Grading & Submissions',
          href: '#',
          icon: <Award className="w-4 h-4" />,
          isReady: false,
          phase: 'Phase 3 (Assessment Service)',
          desc: 'Manual student submission reviews, rubric evaluation, and automated test scoring will be integrated in Phase 3.',
        },
      ];

  const handleNavClick = (item: (typeof mainNavItems)[0]) => {
    if (!item.isReady) {
      setPreviewModalFeature({
        title: item.label,
        phase: item.phase || 'Future Phase',
        description: item.desc || 'This feature is scheduled for an upcoming project phase.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 text-slate-100 flex antialiased">
      {/* Feature Preview Modal for Unimplemented Modules */}
      {previewModalFeature && (
        <Modal
          isOpen={Boolean(previewModalFeature)}
          onClose={() => setPreviewModalFeature(null)}
          title={`Planned Module: ${previewModalFeature.title}`}
          description={`Scheduled Implementation: ${previewModalFeature.phase}`}
          primaryAction={{
            label: 'Understood',
            onClick: () => setPreviewModalFeature(null),
          }}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-surface-800/80 border border-surface-700 text-xs sm:text-sm text-slate-300 space-y-2">
              <div className="flex items-center space-x-2 text-electric-400 font-semibold">
                <Info className="w-4 h-4 shrink-0" />
                <span>Phase Boundary Notice</span>
              </div>
              <p>{previewModalFeature.description}</p>
            </div>
            <p className="text-xs text-slate-400">
              In accordance with project constraints, mock functionality is not simulated. This button serves as a navigation placeholder until backend API endpoints and engine runtimes are established.
            </p>
          </div>
        </Modal>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-surface-900 border-r border-surface-800/80 shrink-0">
        {/* Sidebar Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-surface-800/80">
          <Link to="/" className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-electric-600/10 border border-electric-500/20 text-electric-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-tight text-white block">
                GLORIA STUDIO
              </span>
              <span className="text-[10px] text-slate-400 block -mt-0.5">
                {isStudent ? 'Learner Workspace' : 'Instructor Console'}
              </span>
            </div>
          </Link>
        </div>

        {/* Sidebar Role Switcher / Indicator */}
        <div className="p-4 border-b border-surface-800/80">
          <div className="p-3 rounded-xl bg-surface-950/70 border border-surface-800 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                  isStudent
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}
              >
                {isStudent ? 'S' : 'I'}
              </div>
              <div>
                <p className="text-xs font-semibold text-white leading-tight">
                  {isStudent ? 'Student Account' : 'Instructor Account'}
                </p>
                <p className="text-[10px] text-slate-400">
                  {isStudent ? 'Active Enrollment' : 'Curriculum Governance'}
                </p>
              </div>
            </div>

            <Link
              to={isStudent ? '/instructor/dashboard' : '/student/dashboard'}
              title="Switch between student and instructor preview"
              className="text-[10px] text-slate-400 hover:text-white px-2 py-1 rounded bg-surface-800 border border-surface-700 transition-colors"
            >
              Switch
            </Link>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2">
            Main Navigation
          </div>

          {mainNavItems.map((item) => {
            const isActive = location.pathname === item.href && item.isReady;

            if (item.isReady) {
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-electric-600/15 text-electric-300 border border-electric-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-surface-800/70'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span className={isActive ? 'text-electric-400' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-electric-400" />}
                </Link>
              );
            }

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-surface-800/40 transition-all text-left"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="text-slate-500">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                <span className="text-[9px] uppercase tracking-wider font-mono text-slate-500 bg-surface-950 px-1.5 py-0.5 rounded border border-surface-800">
                  Phase 4
                </span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-surface-800/80 space-y-2">
          <Link
            to="/health"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-surface-800/50"
          >
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Backend Telemetry</span>
            </div>
            <ExternalLink className="w-3 h-3 text-slate-500" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-16 bg-surface-900/90 backdrop-blur border-b border-surface-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-surface-800 focus:outline-none"
              aria-label="Open sidebar navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
          </div>

          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-2 bg-surface-950 px-2.5 py-1 rounded-full border border-surface-800 text-[11px] text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>RBAC Protected</span>
            </div>

            <Link
              to="/courses"
              className="text-xs text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-surface-800 hover:bg-surface-700 border border-surface-700 hidden md:inline-flex items-center space-x-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-electric-400" />
              <span>Catalogue</span>
            </Link>

            {/* Profile Avatar Placeholder */}
            <div className="flex items-center space-x-2 pl-2 border-l border-surface-800">
              <span className="hidden sm:inline-block text-xs font-medium text-slate-300">
                {user?.fullName || 'User'}
              </span>
              <div className="w-8 h-8 rounded-full bg-electric-600/20 border border-electric-500/30 flex items-center justify-center text-xs font-bold text-electric-400">
                {user?.fullName ? user.fullName.charAt(0) : <User className="w-4 h-4" />}
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Sidebar Off-Canvas Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-surface-950/80 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />

            <div className="fixed inset-y-0 left-0 w-72 bg-surface-900 border-r border-surface-800 p-5 flex flex-col justify-between z-10">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-surface-800">
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-5 h-5 text-electric-400" />
                    <span className="font-bold text-sm text-white">GLORIA STUDIO</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-surface-950 border border-surface-800 text-xs">
                  <p className="font-semibold text-white">
                    {isStudent ? 'Student Dashboard' : 'Instructor Dashboard'}
                  </p>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Phase 2 UI Architecture Active
                  </p>
                </div>

                <nav className="mt-4 space-y-1">
                  {mainNavItems.map((item) => {
                    if (item.isReady) {
                      return (
                        <Link
                          key={item.label}
                          to={item.href}
                          onClick={() => setSidebarOpen(false)}
                          className="flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-surface-800"
                        >
                          <span className="text-electric-400">{item.icon}</span>
                          <span>{item.label}</span>
                        </Link>
                      );
                    }

                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setSidebarOpen(false);
                          handleNavClick(item);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-slate-200"
                      >
                        <div className="flex items-center space-x-3">
                          <span className="text-slate-500">{item.icon}</span>
                          <span>{item.label}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">Future</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-surface-800 space-y-2">
                <Link
                  to="/"
                  onClick={() => setSidebarOpen(false)}
                  className="block text-center py-2 text-xs text-slate-400 hover:text-white"
                >
                  Return to Public Homepage
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center justify-center space-x-2 py-2 text-xs text-rose-400 hover:text-rose-300"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
