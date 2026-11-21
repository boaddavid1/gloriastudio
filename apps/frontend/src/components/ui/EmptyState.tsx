import React from 'react';
import { Button, ButtonProps } from './Button';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  actionProps?: Partial<ButtonProps>;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionText,
  onAction,
  actionProps,
  className = '',
}) => {
  return (
    <div
      className={`text-center py-12 px-6 rounded-2xl border border-dashed border-surface-700/80 bg-surface-900/40 flex flex-col items-center justify-center space-y-4 max-w-lg mx-auto ${className}`}
    >
      <div className="p-3.5 rounded-2xl bg-surface-800/80 text-slate-400 border border-surface-700">
        {icon}
      </div>
      <div className="space-y-1">
        <h4 className="text-base font-semibold text-white">{title}</h4>
        <p className="text-xs sm:text-sm text-slate-400 max-w-sm leading-relaxed">
          {description}
        </p>
      </div>
      {actionText && onAction && (
        <Button size="sm" variant="secondary" onClick={onAction} {...actionProps}>
          {actionText}
        </Button>
      )}
    </div>
  );
};

