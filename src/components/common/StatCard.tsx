import React from 'react';
import type { LucideIcon } from 'lucide-react';

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'brand',
  hint,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: 'brand' | 'success' | 'warning' | 'critical';
  hint?: string;
}) {
  const toneClasses = {
    brand: 'bg-brand-100 text-brand-800',
    success: 'bg-success-100 text-success',
    warning: 'bg-warning-100 text-warning',
    critical: 'bg-critical-100 text-critical',
  }[tone];

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-ink-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${toneClasses}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}
