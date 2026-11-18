import React from 'react';
import { HeartPulse, Thermometer, Activity, Wind } from 'lucide-react';
import type { ProgressEntry } from '../../types';
import Badge from '../common/Badge';
import { formatDateTime } from '../../utils/helpers';

const paramIcon: Record<string, React.ElementType> = {
  'Heart Rate': HeartPulse,
  Temperature: Thermometer,
  'Blood Pressure': Activity,
  'Oxygen Saturation': Wind,
};

const statusTone: Record<string, 'success' | 'warning' | 'critical'> = {
  Normal: 'success',
  Watch: 'warning',
  Concerning: 'critical',
};

export default function ProgressTimeline({ entries }: { entries: ProgressEntry[] }) {
  const sorted = [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (sorted.length === 0) {
    return <p className="text-sm text-ink-500">No progress entries recorded yet.</p>;
  }

  return (
    <ol className="space-y-3">
      {sorted.map((entry) => {
        const Icon = paramIcon[entry.parameter] ?? Activity;
        return (
          <li key={entry.id} className="flex gap-3 rounded-md border border-line bg-surface p-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <Icon size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink-900">
                  {entry.parameter}: <span className="tabular-nums">{entry.value}</span>
                </p>
                <Badge tone={statusTone[entry.status]}>{entry.status}</Badge>
              </div>
              {entry.notes && <p className="mt-1 text-sm text-ink-700">{entry.notes}</p>}
              <p className="mt-1 text-xs text-ink-500">{formatDateTime(entry.date)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
