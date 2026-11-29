import React from 'react';
import { Search } from 'lucide-react';
import type { Doctor, Facility } from '../../types';

export interface PatientFilterState {
  search: string;
  status: string;
  priority: string;
  doctorId: string;
  facilityId: string;
}

export default function PatientFilters({
  filters,
  onChange,
  doctors,
  facilities,
}: {
  filters: PatientFilterState;
  onChange: (next: PatientFilterState) => void;
  doctors: Doctor[];
  facilities: Facility[];
}) {
  const set = <K extends keyof PatientFilterState>(key: K, value: PatientFilterState[K]) =>
    onChange({ ...filters, [key]: value });

  const selectClass =
    'min-w-0 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-700 focus:border-brand-600 focus:ring-1 focus:ring-brand-600';

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-panel 2xl:flex-row 2xl:items-center">
      <div className="relative flex-1">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
        <input
          value={filters.search}
          onChange={(e) => set('search', e.target.value)}
          aria-label="Filter patients"
          placeholder="Search by name, ID, or condition…"
          className="w-full rounded-md border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-600 focus:bg-surface focus:ring-1 focus:ring-brand-600"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <select aria-label="Status" className={selectClass} value={filters.status} onChange={(e) => set('status', e.target.value)}>
          <option value="">All statuses</option>
          {['Stable', 'Under Observation', 'Critical', 'Recovering', 'Discharged'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select aria-label="Priority" className={selectClass} value={filters.priority} onChange={(e) => set('priority', e.target.value)}>
          <option value="">All priorities</option>
          {['Low', 'Medium', 'High', 'Critical'].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select aria-label="Doctor" className={selectClass} value={filters.doctorId} onChange={(e) => set('doctorId', e.target.value)}>
          <option value="">All doctors</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select aria-label="Facility" className={selectClass} value={filters.facilityId} onChange={(e) => set('facilityId', e.target.value)}>
          <option value="">All facilities</option>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
