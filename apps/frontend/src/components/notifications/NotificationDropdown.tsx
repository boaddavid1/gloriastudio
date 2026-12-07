import React, { useState, useEffect, useRef, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  Award,
  Sparkles,
  BookOpen,
  Check,
  Trash2,
  X,
  ChevronRight,
  ClipboardCheck,
  Megaphone,
} from 'lucide-react';
import { NotificationDTO } from '@elearning/shared';
import { useNotification } from '../../context/NotificationContext';
import { AuthContext } from '../../context/AuthContext';
import { getNotificationsPath, toStudentPortalUrl } from '../../utils/portalPaths';

interface NotificationDropdownProps {
  buttonClassName?: string;
  badgeClassName?: string;
  iconClassName?: string;
  align?: 'left' | 'right';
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

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  buttonClassName,
  badgeClassName,
  iconClassName,
  align = 'right',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread' | 'course' | 'announcement'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useContext(AuthContext);
  const userRole = auth?.user?.role;

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotification();

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleActionClick = async (item: NotificationDTO) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }
    setIsOpen(false);
    if (item.actionUrl) {
      navigate(toStudentPortalUrl(item.actionUrl, userRole, location.pathname));
    }
  };

  const handleToggleRead = async (item: NotificationDTO, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item.isRead) {
      await markAsRead(item.id);
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteNotification(id);
  };

  const filtered = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.isRead;
    if (activeTab === 'course') return n.category === 'course';
    if (activeTab === 'announcement') return n.category === 'announcement';
    return true;
  });

  const getCategoryMeta = (category: NotificationDTO['category']) => {
    switch (category) {
      case 'course':
        return {
          icon: BookOpen,
          color: 'text-sky-600 bg-sky-50 border-sky-200',
          label: 'Course',
        };
      case 'grade':
        return {
          icon: Award,
          color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
          label: 'Assessment',
        };
      case 'assignment':
        return {
          icon: ClipboardCheck,
          color: 'text-purple-600 bg-purple-50 border-purple-200',
          label: 'Assignment',
        };
      case 'announcement':
        return {
          icon: Megaphone,
          color: 'text-amber-700 bg-amber-50 border-amber-200',
          label: 'Notice',
        };
      case 'quiz':
        return {
          icon: Sparkles,
          color: 'text-violet-600 bg-violet-50 border-violet-200',
          label: 'Quiz',
        };
      case 'system':
      default:
        return {
          icon: Bell,
          color: 'text-slate-600 bg-slate-100 border-slate-200',
          label: 'System',
        };
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={
          buttonClassName ||
          'dash-bell relative group cursor-pointer p-2 rounded-xl hover:bg-slate-100 transition-colors'
        }
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title="Notifications"
      >
        <Bell
          className={
            iconClassName || 'w-4 h-4 text-slate-700 group-hover:text-slate-900 transition-colors'
          }
        />
        {unreadCount > 0 && (
          <span
            className={
              badgeClassName ||
              'absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#0d0d0d] text-[#d4fb52] text-[9px] font-mono font-bold flex items-center justify-center ring-2 ring-white shadow-xs'
            }
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden font-tight text-slate-900 animate-in fade-in slide-in-from-top-2 duration-150`}
        >
          {/* Header */}
          <div className="p-3.5 sm:p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Notifications</h3>
              {unreadCount > 0 ? (
                <span className="text-[10px] font-bold bg-[#0d0d0d] text-[#d4fb52] px-2 py-0.5 rounded-full">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded-full">
                  All caught up
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-slate-200/60 transition-colors flex items-center gap-1 cursor-pointer"
                  title="Mark all as read"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Filter Tabs */}
          <div className="px-3 pt-2 pb-1.5 border-b border-slate-100 flex items-center gap-1 text-[11px] font-semibold bg-white overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-[#0d0d0d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('unread')}
              className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                activeTab === 'unread'
                  ? 'bg-[#0d0d0d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('course')}
              className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                activeTab === 'course'
                  ? 'bg-[#0d0d0d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('announcement')}
              className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                activeTab === 'announcement'
                  ? 'bg-[#0d0d0d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Notices
            </button>
          </div>

          {/* Notification List Scroll Area */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
            {isLoading && notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading notifications...</div>
            ) : filtered.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-1">
                <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No notifications found</p>
                <p className="text-[11px] text-slate-400">
                  {activeTab === 'unread'
                    ? 'You have read all your recent notifications.'
                    : 'Check back later for course updates.'}
                </p>
              </div>
            ) : (
              filtered.map((item) => {
                const meta = getCategoryMeta(item.category);
                const IconComponent = meta.icon;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleActionClick(item)}
                    className={`p-3.5 transition-colors cursor-pointer group relative flex items-start gap-3 ${
                      !item.isRead ? 'bg-sky-50/30 hover:bg-sky-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Category Icon */}
                    <div
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.color}`}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {meta.label}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                        {!item.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2f8cf0] ml-auto shrink-0" />
                        )}
                      </div>

                      <h4
                        className={`text-xs font-bold leading-snug truncate ${
                          !item.isRead ? 'text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5 line-clamp-2">
                        {item.message}
                      </p>

                      {item.actionLabel && (
                        <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#2f8cf0] group-hover:text-blue-700">
                          <span>{item.actionLabel}</span>
                          <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      )}
                    </div>

                    {/* Quick item actions */}
                    <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/90 p-1 rounded-lg border border-slate-200/80 shadow-xs">
                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleRead(item, e)}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                          title="Mark as read"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleDelete(item.id, e)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <Link
              to={getNotificationsPath(userRole, location.pathname)}
              onClick={() => setIsOpen(false)}
              className="text-slate-900 hover:text-blue-600 font-bold px-2 py-1 rounded transition-colors flex items-center gap-1"
            >
              <span>View All Notifications</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
            <span className="text-[10px] text-slate-400 font-mono">
              Realtime Active
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
