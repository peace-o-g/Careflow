import React from 'react';

type Tone = 'brand' | 'success' | 'warning' | 'critical' | 'neutral';

const toneClasses: Record<Tone, string> = {
  brand: 'bg-brand-100 text-brand-800 border-brand-500/30',
  success: 'bg-success-100 text-success border-success/30',
  warning: 'bg-warning-100 text-warning border-warning/30',
  critical: 'bg-critical-100 text-critical border-critical/30',
  neutral: 'bg-line-soft text-ink-700 border-line',
};

export default function Badge({
  children,
  tone = 'neutral',
  dot = false,
}: {
  children: React.ReactNode;
  tone?: Tone;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${toneClasses[tone]}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
