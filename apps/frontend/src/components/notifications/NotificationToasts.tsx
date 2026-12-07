import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Award,
  Sparkles,
  ClipboardCheck,
  Megaphone,
  X,
  ExternalLink,
} from 'lucide-react';
import { useNotification, ToastItem } from '../../context/NotificationContext';
import { AuthContext } from '../../context/AuthContext';
import { toStudentPortalUrl } from '../../utils/portalPaths';

export const NotificationToasts: React.FC = () => {
  const { toasts, dismissToast, markAsRead } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useContext(AuthContext);
  const userRole = auth?.user?.role;

  if (toasts.length === 0) return null;

  const getCategoryIcon = (category: ToastItem['category']) => {
    switch (category) {
      case 'course':
        return <BookOpen className="w-4 h-4 text-studio-blue" />;
      case 'grade':
        return <Award className="w-4 h-4 text-emerald-600" />;
      case 'assignment':
        return <ClipboardCheck className="w-4 h-4 text-purple-600" />;
      case 'announcement':
        return <Megaphone className="w-4 h-4 text-amber-500" />;
      case 'quiz':
        return <Sparkles className="w-4 h-4 text-violet-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600" />;
    }
  };

  const getCategoryBadgeClass = (category: ToastItem['category']) => {
    switch (category) {
      case 'course':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'grade':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'assignment':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'announcement':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'quiz':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div
      aria-live="polite"
      aria-label="Real-time notifications"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-4 transition-all animate-in slide-in-from-top-2 duration-200 flex flex-col gap-2 font-tight"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100 shrink-0">
                {getCategoryIcon(toast.category)}
              </div>
              <span
                className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full border ${getCategoryBadgeClass(
                  toast.category
                )}`}
              >
                {toast.category}
              </span>
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-700 transition p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-900">{toast.title}</h4>
            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
              {toast.message}
            </p>
          </div>

          {toast.actionUrl && (
            <div className="pt-1 flex items-center justify-end">
              <button
                onClick={() => {
                  dismissToast(toast.id);
                  if (toast.actionUrl) {
                    navigate(toStudentPortalUrl(toast.actionUrl, userRole, location.pathname));
                  }
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 bg-studio-lime/40 hover:bg-studio-lime px-3 py-1.5 rounded-lg border border-studio-lime transition-all cursor-pointer"
              >
                <span>{toast.actionLabel || 'View Details'}</span>
                <ExternalLink className="w-3 h-3 text-slate-700" />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

