import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import type { Patient, EmergencyRecord } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  Stable: '#276B49',
  'Under Observation': '#A6701A',
  Critical: '#B3402C',
  Recovering: '#159AA6',
  Discharged: '#8FA3A6',
};

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#B3402C',
  High: '#A6701A',
  Medium: '#159AA6',
};

export function PatientOverviewChart({ patients }: { patients: Patient[] }) {
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    patients.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [patients]);

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <h3 className="text-sm font-semibold text-ink-900">Patient overview by status</h3>
      <p className="text-xs text-ink-500">Current patient count grouped by clinical status</p>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EAF0F0" vertical={false} />
            <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#5C7176' }} interval={0} angle={-12} textAnchor="end" height={50} />
            <YAxis tick={{ fontSize: 11, fill: '#5C7176' }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ borderRadius: 8, borderColor: '#DEE7E8', fontSize: 12 }}
              cursor={{ fill: '#F0FAFA' }}
            />
            <Bar isAnimationActive={false} dataKey="count" radius={[4, 4, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#159AA6'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ProgressOverviewChart({ patients }: { patients: Patient[] }) {
  const data = useMemo(
    () =>
      [...patients]
        .sort((a, b) => a.progressPercent - b.progressPercent)
        .slice(0, 8)
        .map((p) => ({ name: p.name.split(' ')[0], progress: p.progressPercent })),
    [patients]
  );

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <h3 className="text-sm font-semibold text-ink-900">Patient recovery progress</h3>
      <p className="text-xs text-ink-500">Demo recovery indicator, 0–100%, lowest first</p>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EAF0F0" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#5C7176' }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#5C7176' }} width={64} />
            <Tooltip
              contentStyle={{ borderRadius: 8, borderColor: '#DEE7E8', fontSize: 12 }}
              formatter={(value: number) => [`${value}%`, 'Progress']}
              cursor={{ fill: '#F0FAFA' }}
            />
            <Bar isAnimationActive={false} dataKey="progress" fill="#159AA6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function EmergencyBreakdownChart({ emergencies }: { emergencies: EmergencyRecord[] }) {
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    emergencies.forEach((e) => {
      counts[e.severity] = (counts[e.severity] || 0) + 1;
    });
    return Object.entries(counts).map(([severity, count]) => ({ severity, count }));
  }, [emergencies]);

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <h3 className="text-sm font-semibold text-ink-900">Emergency cases by severity</h3>
      <p className="text-xs text-ink-500">All logged emergency records, active and resolved</p>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie isAnimationActive={false} data={data} dataKey="count" nameKey="severity" innerRadius={50} outerRadius={78} paddingAngle={3}>
              {data.map((entry) => (
                <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] ?? '#159AA6'} />
              ))}
            </Pie>
            <Legend
              verticalAlign="bottom"
              height={28}
              iconType="circle"
              formatter={(value) => <span className="text-xs text-ink-700">{value}</span>}
            />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#DEE7E8', fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
