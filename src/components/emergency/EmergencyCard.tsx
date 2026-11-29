import { useApp } from '../../context/AppContext';
import React from 'react';
import { Eye, Stethoscope, Building2, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
import type { Doctor, EmergencyRecord, Facility, Patient } from '../../types';
import Badge from '../common/Badge';
import { severityTone, formatDateTime } from '../../utils/helpers';

const statusTone: Record<EmergencyRecord['status'], 'critical' | 'warning' | 'success'> = {
  Active: 'critical',
  'Being Handled': 'warning',
  Resolved: 'success',
};

export default function EmergencyCard({
  record,
  patient,
  doctor,
  facility,
  onViewPatient,
  onAssignDoctor,
  onAssignFacility,
  onEscalate,
  onResolve,
}: {
  record: EmergencyRecord;
  patient?: Patient;
  doctor?: Doctor;
  facility?: Facility;
  onViewPatient: () => void;
  onAssignDoctor: () => void;
  onAssignFacility: () => void;
  onEscalate: () => void;
  onResolve: () => void;
}) {
  const { currentUser } = useApp();

  const resolved = record.status === 'Resolved';

  return (
    <div className={`rounded-card border p-5 shadow-panel ${resolved ? 'border-line bg-surface' : 'border-critical/30 bg-critical-100/30'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-ink-500">{record.id}</p>
          <button onClick={onViewPatient} className="text-sm font-semibold text-ink-900 hover:underline">
            {patient?.name ?? 'Unknown patient'}
          </button>
          <p className="mt-0.5 text-sm text-ink-700">{record.trigger}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Badge tone={severityTone(record.severity)}>{record.severity}</Badge>
          <Badge tone={statusTone[record.status]}>{record.status}</Badge>
        </div>
      </div>

      <p className="mt-3 text-sm text-ink-700">{record.reason}</p>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-500 sm:grid-cols-3">
        <div>
          <dt className="uppercase tracking-wide">Time</dt>
          <dd className="mt-0.5 text-ink-900">{formatDateTime(record.time)}</dd>
        </div>
        <div>
          <dt className="uppercase tracking-wide">Doctor</dt>
          <dd className="mt-0.5 text-ink-900">{doctor?.name ?? 'Unassigned'}</dd>
        </div>
        <div>
          <dt className="uppercase tracking-wide">Facility</dt>
          <dd className="mt-0.5 text-ink-900">{facility?.name ?? 'Unassigned'}</dd>
        </div>
      </dl>

      {record.notes && <p className="mt-3 rounded-md bg-surface/70 px-3 py-2 text-xs text-ink-500">{record.notes}</p>}

      {!resolved && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={onViewPatient} className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-line-soft">
            <Eye size={13} /> View Patient
          </button>
          {currentUser?.role !== 'Nurse' && <button onClick={onAssignDoctor} className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-line-soft">
            <Stethoscope size={13} /> Assign Doctor
          </button>}
          {currentUser?.role !== 'Nurse' && <button onClick={onAssignFacility} className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-line-soft">
            <Building2 size={13} /> Assign Facility
          </button>}
          {record.severity !== 'Critical' && (
            <button onClick={onEscalate} className="flex items-center gap-1.5 rounded-md border border-warning/40 bg-surface px-3 py-1.5 text-xs font-medium text-warning hover:bg-warning-100">
              <ArrowUpCircle size={13} /> Escalate
            </button>
          )}
          <button onClick={onResolve} className="flex items-center gap-1.5 rounded-md bg-success px-3 py-1.5 text-xs font-medium text-white hover:bg-success/90">
            <CheckCircle2 size={13} /> Mark as Resolved
          </button>
        </div>
      )}
    </div>
  );
}
