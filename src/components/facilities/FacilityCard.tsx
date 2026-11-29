import { useApp } from '../../context/AppContext';
import React from 'react';
import { BedDouble, UserPlus } from 'lucide-react';
import type { Facility } from '../../types';
import Badge from '../common/Badge';
import { occupancyTone } from '../../utils/helpers';

export default function FacilityCard({ facility, onAssign }: { facility: Facility; onAssign: () => void }) {
  const { currentUser } = useApp();

  const tone = occupancyTone(facility.occupied, facility.totalCapacity);
  const ratio = facility.totalCapacity === 0 ? 0 : (facility.occupied / facility.totalCapacity) * 100;
  const available = facility.totalCapacity - facility.occupied;

  const barColor = { success: 'bg-success', warning: 'bg-warning', critical: 'bg-critical', brand: 'bg-brand-600', neutral: 'bg-ink-300' }[tone];
  const statusLabel = tone === 'critical' ? 'Nearly full' : tone === 'warning' ? 'Filling up' : 'Available';

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <BedDouble size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink-900">{facility.name}</p>
            <p className="text-xs text-ink-500">{facility.type}</p>
          </div>
        </div>
        <Badge tone={tone === 'neutral' ? 'neutral' : tone}>{statusLabel}</Badge>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-ink-500">
          <span>{facility.occupied} occupied</span>
          <span>{available} available</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line-soft">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${ratio}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-ink-500">
          {facility.occupied} / {facility.totalCapacity} total capacity
        </p>
      </div>

      {currentUser?.role !== 'Nurse' && <button
        onClick={onAssign}
        disabled={available <= 0}
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-md border border-line py-2 text-xs font-medium text-ink-700 hover:bg-line-soft disabled:cursor-not-allowed disabled:opacity-50"
      >
        <UserPlus size={13} /> Assign to Patient
      </button>}
    </div>
  );
}
