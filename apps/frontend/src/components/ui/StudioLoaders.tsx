import React, { useEffect, useState, useRef } from 'react';

/**
 * ============================================================================
 * FULL-SCREEN STUDIO SCREEN LOADER (Aeline Learn / Vanguard Studio Loader)
 * ============================================================================
 */
export interface StudioScreenLoaderProps {
  isOpen?: boolean;
  title?: string;
  subtitle?: string;
  messages?: string[];
  durationMs?: number;
  controlledProgress?: number;
  onComplete?: () => void;
  showDismiss?: boolean;
}

const DEFAULT_MESSAGES = [
  'Preparing your classroom',
  'Syncing your courses',
  'Loading interactive sandboxes',
  'Checking your capstone tracks',
  'Almost there',
];

export const StudioScreenLoader: React.FC<StudioScreenLoaderProps> = ({
  isOpen = true,
  title = 'Vanguard Studio',
  subtitle = 'Getting your classroom ready',
  messages = DEFAULT_MESSAGES,
  durationMs = 2800,
  controlledProgress,
  onComplete,
  showDismiss = false,
}) => {
  const [progress, setProgress] = useState(0);
  const [currentMessage, setCurrentMessage] = useState(messages[0]);
  const [isSlidingOut, setIsSlidingOut] = useState(false);
  const [isMounted, setIsMounted] = useState(isOpen);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsMounted(false);
      return;
    }
    setIsMounted(true);
    setIsSlidingOut(false);
    setProgress(0);

    if (controlledProgress !== undefined) {
      setProgress(Math.min(100, Math.max(0, controlledProgress)));
      const msgIndex = Math.min(
        messages.length - 1,
        Math.floor((controlledProgress / 100) * messages.length)
      );
      setCurrentMessage(messages[msgIndex] || messages[0]);
      if (controlledProgress >= 100) {
        setIsSlidingOut(true);
        const timer = setTimeout(() => {
          setIsMounted(false);
          onComplete?.();
        }, 850);
        return () => clearTimeout(timer);
      }
      return;
    }

    const t0 = performance.now();
    const animate = (now: number) => {
      const t = Math.min(1, (now - t0) / durationMs);
      // Ease in-out quadratic easing curve
      const p = Math.round(100 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
      setProgress(p);

      const msgIndex = Math.min(messages.length - 1, Math.floor((p / 100) * messages.length));
      setCurrentMessage(messages[msgIndex] || messages[0]);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setIsSlidingOut(true);
        setTimeout(() => {
          setIsMounted(false);
          onComplete?.();
        }, 850);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen, durationMs, controlledProgress, messages, onComplete]);

  if (!isMounted) return null;

  return (
    <div
      id="ld"
      className={isSlidingOut ? 'out' : ''}
      role="progressbar"
      aria-label="Loading classroom workspace"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
    >
      {/* 4 Floating Cards */}
      <div className="fl a" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <div className="fl b" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <div className="fl c" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <div className="fl d" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>

      {/* Pulsing Studio Mark with Animated Vector Stroke */}
      <div className="mark-pulse" aria-hidden="true">
        <svg
          width="44"
          height="36"
          viewBox="0 0 22 18"
          fill="none"
          stroke="#0d0d0d"
          strokeWidth="1.6"
          strokeLinejoin="round"
        >
          <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
        </svg>
      </div>

      {/* Brand Header */}
      <div className="ld-brand">
        {title}
        <span>{subtitle}</span>
      </div>

      {/* Progress Track & Message */}
      <div className="pw">
        <div className="track">
          <div className="fill" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="pr">
          <span className="msg" role="status">
            {currentMessage}
          </span>
          <span className="pc mono">{progress}%</span>
        </div>
      </div>

      {showDismiss && (
        <button
          type="button"
          onClick={() => {
            setIsSlidingOut(true);
            setTimeout(() => {
              setIsMounted(false);
              onComplete?.();
            }, 600);
          }}
          className="mono text-[10px] text-white/80 hover:text-white underline mt-2 cursor-pointer z-10"
        >
          Skip preview ↗
        </button>
      )}
    </div>
  );
};

/**
 * ============================================================================
 * CIRCULAR SPINNER (StudioRing)
 * ============================================================================
 */
export interface StudioRingProps {
  size?: 'sm' | 'md' | 'lg' | 'default';
  color?: 'ink' | 'blue' | 'lime' | 'white';
  className?: string;
}

export const StudioRing: React.FC<StudioRingProps> = ({
  size = 'default',
  color = 'ink',
  className = '',
}) => {
  let sizeClass = '';
  if (size === 'sm') sizeClass = 'ring sm';
  else if (size === 'md') sizeClass = 'ring md';
  else sizeClass = 'ring';

  let colorClass = '';
  if (color === 'blue') colorClass = 'l';
  else if (color === 'lime') colorClass = 'lime';
  else if (color === 'white' && size === 'sm') colorClass = 'sm';
  else if (color === 'ink' && size === 'sm') colorClass = 'sm-ink';

  return (
    <span
      className={`${sizeClass} ${colorClass} ${className}`}
      aria-hidden="true"
    />
  );
};

/**
 * ============================================================================
 * 3 BOUNCING DOTS (StudioDots)
 * ============================================================================
 */
export interface StudioDotsProps {
  size?: 'sm' | 'default';
  className?: string;
}

export const StudioDots: React.FC<StudioDotsProps> = ({ size = 'default', className = '' }) => {
  return (
    <span className={`dots ${size === 'sm' ? 'sm' : ''} ${className}`} aria-hidden="true">
      <i></i>
      <i></i>
      <i></i>
    </span>
  );
};

/**
 * ============================================================================
 * SLIDING PROGRESS BAR (StudioBarLoader)
 * ============================================================================
 */
export interface StudioBarLoaderProps {
  color?: 'ink' | 'blue' | 'lime';
  className?: string;
}

export const StudioBarLoader: React.FC<StudioBarLoaderProps> = ({
  color = 'ink',
  className = '',
}) => {
  const colorClass = color === 'blue' ? 'blue' : color === 'lime' ? 'lime' : '';
  return <div className={`bar ${colorClass} ${className}`} aria-hidden="true" />;
};

/**
 * ============================================================================
 * SHIMMER SKELETON CARD (StudioSkeleton)
 * ============================================================================
 */
export interface StudioSkeletonProps {
  hasAvatar?: boolean;
  lines?: number;
  className?: string;
}

export const StudioSkeleton: React.FC<StudioSkeletonProps> = ({
  hasAvatar = true,
  lines = 3,
  className = '',
}) => {
  return (
    <div className={`sk ${className}`} aria-hidden="true">
      {hasAvatar && <i></i>}
      {Array.from({ length: lines }).map((_, i) => (
        <i key={i}></i>
      ))}
    </div>
  );
};

/**
 * ============================================================================
 * STUDIO BUTTON WITH LOADING SWAP (StudioButton)
 * ============================================================================
 */
export interface StudioButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  isSuccess?: boolean;
  loadingText?: string;
  successText?: string;
  variant?: 'lime' | 'dark' | 'outline' | 'buy';
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const StudioButton: React.FC<StudioButtonProps> = ({
  isLoading = false,
  isSuccess = false,
  loadingText,
  successText,
  variant = 'lime',
  icon = '↗',
  children,
  disabled,
  className = '',
  ...props
}) => {
  let variantClass = 'studio-btn';
  if (variant === 'dark') variantClass = 'studio-btn dark';
  else if (variant === 'buy') variantClass = 'studio-btn buy';
  else if (variant === 'outline') variantClass = 'studio-btn border border-slate-300 bg-white text-slate-800';

  return (
    <button
      {...props}
      disabled={disabled || isLoading}
      className={`${variantClass} ${className}`}
    >
      <span>
        {isLoading ? loadingText || children : isSuccess ? successText || children : children}
      </span>
      <i className="inline-grid place-items-center w-6 h-6 rounded-full bg-studio-ink text-white font-normal text-xs not-italic shrink-0">
        {isLoading ? (
          <span className="ring sm" />
        ) : isSuccess ? (
          '✓'
        ) : (
          icon
        )}
      </i>
    </button>
  );
};

