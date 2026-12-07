import React, { useState, useMemo, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Award,
  Sparkles,
  ClipboardCheck,
  Megaphone,
  Check,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  CheckCheck,
  ArrowLeft,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { NotificationDTO } from '@elearning/shared';
import { useNotification } from '../context/NotificationContext';
import { AuthContext } from '../context/AuthContext';
import { toStudentPortalUrl } from '../utils/portalPaths';

function formatFullDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  } catch {
    return 'Recently';
  }
}

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    unreadCount,
    isLoading,
    isConnected,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refreshNotifications,
  } = useNotification();

  const navigate = useNavigate();
  const location = useLocation();
  const auth = useContext(AuthContext);
  const userRole = auth?.user?.role;
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('all');

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      // Category filter
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }

      // Status filter
      if (statusFilter === 'unread' && item.isRead) return false;
      if (statusFilter === 'read' && !item.isRead) return false;

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesMessage = item.message.toLowerCase().includes(query);
        const matchesActor = item.actorName?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesMessage && !matchesActor) {
          return false;
        }
      }

      return true;
    });
  }, [notifications, categoryFilter, statusFilter, searchTerm]);

  const getCategoryMeta = (category: NotificationDTO['category']) => {
    switch (category) {
      case 'course':
        return {
          icon: BookOpen,
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          label: 'Course Update',
        };
      case 'grade':
        return {
          icon: Award,
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          label: 'Assessment Grade',
        };
      case 'assignment':
        return {
          icon: ClipboardCheck,
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          label: 'Assignment Task',
        };
      case 'announcement':
        return {
          icon: Megaphone,
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          label: 'Announcement',
        };
      case 'quiz':
        return {
          icon: Sparkles,
          bg: 'bg-violet-50 text-violet-700 border-violet-200',
          label: 'Interactive Quiz',
        };
      case 'system':
      default:
        return {
          icon: Bell,
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          label: 'Platform Notice',
        };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-tight text-slate-900 selection:bg-studio-lime selection:text-studio-ink pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  Notification Center
                </h1>
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 border border-slate-200 text-slate-700">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                    }`}
                  />
                  <span>{isConnected ? 'Realtime Connected' : 'Syncing'}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Real-time updates, course announcements, assessment grades, and assignments
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refreshNotifications()}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
              title="Refresh notifications"
              disabled={isLoading}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden xs:inline">Mark All Read</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
              Total Alerts
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">{notifications.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
              Unread
            </span>
            <div className="text-2xl font-bold text-blue-600 mt-1">{unreadCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
              Course Updates
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {notifications.filter((n) => n.category === 'course').length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
              Announcements
            </span>
            <div className="text-2xl font-bold text-amber-600 mt-1">
              {notifications.filter((n) => n.category === 'announcement').length}
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search notifications by title, details, or sender..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
              />
            </div>

            {/* Status Segmented Buttons */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto text-xs font-bold">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('unread')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  statusFilter === 'unread'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Unread</span>
                {unreadCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('read')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'read'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Read
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 text-xs font-bold">
            <span className="text-[11px] text-slate-400 font-medium mr-1 flex items-center gap-1 shrink-0">
              <Filter className="w-3.5 h-3.5" />
              <span>Category:</span>
            </span>
            {[
              { id: 'all', label: 'All Categories' },
              { id: 'course', label: 'Courses' },
              { id: 'assignment', label: 'Assignments' },
              { id: 'grade', label: 'Grades' },
              { id: 'announcement', label: 'Announcements' },
              { id: 'quiz', label: 'Quizzes' },
              { id: 'system', label: 'System' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-1 rounded-full text-xs transition-all shrink-0 cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#0d0d0d] text-[#d4fb52] shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {filteredNotifications.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">No notifications found</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  {searchTerm || categoryFilter !== 'all' || statusFilter !== 'all'
                    ? 'No notifications match your selected filters. Try clearing your search.'
                    : 'Your notification inbox is clean. You will receive real-time updates as curriculum and grading events happen.'}
                </p>
              </div>
              {(searchTerm || categoryFilter !== 'all' || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setCategoryFilter('all');
                    setStatusFilter('all');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            filteredNotifications.map((item) => {
              const meta = getCategoryMeta(item.category);
              const IconComponent = meta.icon;

              return (
                <article
                  key={item.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all duration-150 flex flex-col sm:flex-row items-start justify-between gap-4 ${
                    !item.isRead
                      ? 'bg-white border-blue-200/80 shadow-xs ring-1 ring-blue-500/10'
                      : 'bg-white/80 border-slate-200 shadow-2xs hover:bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3.5 sm:gap-4 flex-1 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.bg}`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${meta.bg}`}
                        >
                          {meta.label}
                        </span>
                        {item.actorName && (
                          <span className="text-xs font-semibold text-slate-700">
                            by {item.actorName}
                          </span>
                        )}
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-400 font-mono">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                        {!item.isRead && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                            <span>Unread</span>
                          </span>
                        )}
                      </div>

                      <h2 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.title}
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                        {item.message}
                      </p>

                      <div className="pt-1 text-[11px] text-slate-400 font-mono">
                        {formatFullDate(item.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Actions Buttons */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto justify-end">
                    {item.actionUrl && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!item.isRead) await markAsRead(item.id);
                          if (item.actionUrl) {
                            navigate(toStudentPortalUrl(item.actionUrl, userRole, location.pathname));
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-studio-lime/40 hover:bg-studio-lime text-slate-900 text-xs font-bold border border-studio-lime transition-all cursor-pointer"
                      >
                        <span>{item.actionLabel || 'View Target'}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-700" />
                      </button>
                    )}

                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => markAsRead(item.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 border border-slate-200 transition-colors cursor-pointer"
                        title="Mark as read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteNotification(item.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
                      title="Delete notification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default NotificationsPage;

