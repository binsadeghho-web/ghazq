import React from 'react';

interface SectionAlertBadgeProps {
  count?: number;
  show?: boolean;
  variant?: 'icon-corner' | 'inline-pill' | 'dot';
  className?: string;
}

const toFaDigits = (n: number) => n.toLocaleString('fa-IR');

export const SectionAlertBadge: React.FC<SectionAlertBadgeProps> = ({
  count = 0,
  show,
  variant = 'icon-corner',
  className = '',
}) => {
  const isVisible = typeof show === 'boolean' ? show : count > 0;
  if (!isVisible) return null;

  if (variant === 'dot') {
    return (
      <span
        aria-label="اعلان جدید"
        className={`relative inline-flex h-2.5 w-2.5 shrink-0 ${className}`}
      >
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600 ring-2 ring-white dark:ring-slate-900 shadow-sm" />
      </span>
    );
  }

  if (variant === 'inline-pill') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black shadow-sm shadow-rose-500/30 ${className}`}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
        </span>
        <span className="tabular-nums">{count > 0 ? `${toFaDigits(count)} جدید` : 'جدید'}</span>
      </span>
    );
  }

  // Default: 'icon-corner' — pulsing red badge anchored directly on section icon corner
  return (
    <span
      aria-label="هشدار اعلان بخش"
      className={`pointer-events-none absolute -top-1.5 -left-1.5 z-20 flex items-center justify-center ${className}`}
    >
      <span className="animate-ping absolute inline-flex h-5 w-5 rounded-full bg-rose-500 opacity-75" />
      <span className="relative inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none ring-2 ring-white dark:ring-slate-900 shadow-md shadow-rose-600/40 tabular-nums">
        {count > 0 ? (count > 9 ? '۹+' : toFaDigits(count)) : '!'}
      </span>
    </span>
  );
};
