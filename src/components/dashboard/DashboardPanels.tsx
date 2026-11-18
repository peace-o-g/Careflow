import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Siren, ArrowRight } from 'lucide-react';
import type { Patient, EmergencyRecord } from '../../types';
import Badge from '../common/Badge';
import { formatDateTime, timeAgo, priorityTone, severityTone } from '../../utils/helpers';

export function RecentUpdatesPanel({ patients }: { patients: Patient[] }) {
  const navigate = useNavigate();
  const recent = [...patients]
    .sort((a, b) => new Date(b.lastUpdate).getTime() - new Date(a.lastUpdate).getTime())
    .slice(0, 5);

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink-900">Recent patient updates</h3>
        <button onClick={() => navigate('/patients')} className="text-xs font-medium text-brand-700 hover:text-brand-800">
          View all
        </button>
      </div>
      <ul className="mt-3 divide-y divide-line-soft">
        {recent.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => navigate(`/patients/${p.id}`)}
              className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:opacity-80"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-900">{p.name}</p>
                <p className="text-xs text-ink-500">{p.condition}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={priorityTone(p.priority)}>{p.priority}</Badge>
                <span className="text-xs text-ink-500">{timeAgo(p.lastUpdate)}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FollowUpsPanel({ patients }: { patients: Patient[] }) {
  const navigate = useNavigate();
  const upcoming = patients
    .filter((p) => p.nextFollowUp)
    .sort((a, b) => new Date(a.nextFollowUp!).getTime() - new Date(b.nextFollowUp!).getTime())
    .slice(0, 5);

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <h3 className="text-sm font-semibold text-ink-900">Upcoming follow-ups</h3>
      <ul className="mt-3 space-y-2.5">
        {upcoming.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => navigate(`/patients/${p.id}`)}
              className="flex w-full items-center gap-3 rounded-md border border-line-soft px-3 py-2 text-left hover:border-brand-500 hover:bg-brand-50"
            >
              <Clock size={15} className="shrink-0 text-brand-700" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink-900">{p.name}</p>
                <p className="text-xs text-ink-500">{formatDateTime(p.nextFollowUp)}</p>
              </div>
            </button>
          </li>
        ))}
        {upcoming.length === 0 && <p className="text-sm text-ink-500">No follow-ups scheduled.</p>}
      </ul>
    </div>
  );
}

export function EmergencyAlertsPanel({
  emergencies,
  getPatientName,
}: {
  emergencies: EmergencyRecord[];
  getPatientName: (id: string) => string;
}) {
  const navigate = useNavigate();
  const active = emergencies.filter((e) => e.status !== 'Resolved').slice(0, 5);

  return (
    <div className="rounded-card border border-critical/30 bg-critical-100/40 p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-critical">
          <Siren size={16} />
          Emergency alerts
        </h3>
        <button
          onClick={() => navigate('/emergency')}
          className="flex items-center gap-1 text-xs font-medium text-critical hover:opacity-80"
        >
          Emergency Center <ArrowRight size={12} />
        </button>
      </div>
      <ul className="mt-3 space-y-2.5">
        {active.map((e) => (
          <li key={e.id}>
            <button
              onClick={() => navigate('/emergency')}
              className="flex w-full items-center justify-between gap-3 rounded-md border border-critical/20 bg-surface px-3 py-2.5 text-left hover:bg-critical-100"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-900">{getPatientName(e.patientId)}</p>
                <p className="truncate text-xs text-ink-500">{e.trigger}</p>
              </div>
              <Badge tone={severityTone(e.severity)}>{e.severity}</Badge>
            </button>
          </li>
        ))}
        {active.length === 0 && <p className="text-sm text-ink-700">No active emergencies right now.</p>}
      </ul>
    </div>
  );
}
