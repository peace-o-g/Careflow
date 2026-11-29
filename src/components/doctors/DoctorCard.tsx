import { useApp } from '../../context/AppContext';
import React from 'react';
import { Phone, Mail, Users, Eye, UserPlus, Pencil } from 'lucide-react';
import type { Doctor } from '../../types';
import Badge from '../common/Badge';

const availabilityTone: Record<Doctor['availability'], 'success' | 'warning' | 'neutral' | 'brand'> = {
  Available: 'success',
  'In Surgery': 'warning',
  'On Leave': 'neutral',
  'Off Duty': 'neutral',
};

export default function DoctorCard({
  doctor,
  patientCount,
  onView,
  onAssignPatient,
  onEdit,
}: {
  doctor: Doctor;
  patientCount: number;
  onView: () => void;
  onAssignPatient: () => void;
  onEdit: () => void;
}) {
  const { currentUser } = useApp();

  return (
    <div className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-panel">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
            {doctor.name
              .replace('Dr. ', '')
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink-900">{doctor.name}</p>
            <p className="text-xs text-ink-500">{doctor.specialization}</p>
          </div>
        </div>
        <Badge tone={availabilityTone[doctor.availability]}>{doctor.availability}</Badge>
      </div>

      <dl className="mt-4 space-y-1.5 text-sm text-ink-700">
        <div className="flex items-center gap-2">
          <Users size={14} className="text-ink-500" /> {doctor.department}
        </div>
        <div className="flex items-center gap-2">
          <Phone size={14} className="text-ink-500" /> {doctor.contactPhone}
        </div>
        <div className="flex items-center gap-2">
          <Mail size={14} className="text-ink-500" /> {doctor.contactEmail}
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between rounded-md bg-canvas px-3 py-2 text-xs text-ink-500">
        Current patients
        <span className="text-sm font-semibold tabular-nums text-ink-900">{patientCount}</span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <button onClick={onView} className="flex items-center justify-center gap-1.5 rounded-md border border-line py-2 text-xs font-medium text-ink-700 hover:bg-line-soft">
          <Eye size={13} /> View
        </button>
        {currentUser?.role !== 'Nurse' && <button onClick={onAssignPatient} className="flex items-center justify-center gap-1.5 rounded-md border border-line py-2 text-xs font-medium text-ink-700 hover:bg-line-soft">
          <UserPlus size={13} /> Assign
        </button>}
        {currentUser?.role !== 'Nurse' && <button onClick={onEdit} className="flex items-center justify-center gap-1.5 rounded-md border border-line py-2 text-xs font-medium text-ink-700 hover:bg-line-soft">
          <Pencil size={13} /> Edit
        </button>}
      </div>
    </div>
  );
}
