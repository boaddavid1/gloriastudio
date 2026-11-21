import React from 'react';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

const variantStyles: Record<
  AlertVariant,
  { container: string; icon: React.ReactNode; titleColor: string }
> = {
  info: {
    container: 'bg-blue-950/40 border-blue-800/60 text-blue-200',
    icon: <Info className="w-5 h-5 text-blue-400 shrink-0" />,
    titleColor: 'text-blue-300',
  },
  success: {
    container: 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200',
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
    titleColor: 'text-emerald-300',
  },
  warning: {
    container: 'bg-amber-950/40 border-amber-800/60 text-amber-200',
    icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
    titleColor: 'text-amber-300',
  },
  error: {
    container: 'bg-rose-950/40 border-rose-800/60 text-rose-200',
    icon: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
    titleColor: 'text-rose-300',
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  children,
  onClose,
  className = '',
}) => {
  const meta = variantStyles[variant];

  return (
    <div
      role="alert"
      className={`p-4 rounded-xl border flex items-start space-x-3 text-sm shadow-sm ${meta.container} ${className}`}
    >
      <div className="mt-0.5">{meta.icon}</div>
      <div className="flex-1">
        {title && <h5 className={`font-semibold mb-0.5 ${meta.titleColor}`}>{title}</h5>}
        <div className="text-xs sm:text-sm leading-relaxed opacity-90">{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss alert"
          className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

