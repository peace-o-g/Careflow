import type { Priority, PatientStatus } from '../types';

const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const timestamp = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
});

function display(value: string | null, formatter: Intl.DateTimeFormat) {
  if (!value) return "—";
  const parsed = new Date(value.length === 10 ? value + 'T00:00:00' : value);
  return Number.isNaN(parsed.getTime()) ? '—' : formatter.format(parsed);
}
export const formatDate = (value: string | null) => display(value, date);
export const formatDateTime = (value: string | null) => display(value, timestamp);

export function timeAgo(value: string) {
  const minutes = Math.round((Date.now() - Date.parse(value)) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return formatDateTime(value);
  if (minutes === 0) return 'Just now';
  if (minutes < 60) return minutes + 'm ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago';
  return formatDate(value);
}

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export const isValidPhone = (value: string) => /^\+?\d{7,15}$/.test(value.replace(/[\s()-]/g, ''));
export const priorityTone = (value: Priority) =>
  ({ Low: 'success', Medium: 'brand', High: 'warning', Critical: 'critical' } as const)[value];
export const severityTone = priorityTone;
export const statusTone = (value: PatientStatus) =>
  ({ Stable: 'success', Recovering: 'brand', Critical: 'critical', Discharged: 'neutral', 'Under Observation': 'warning' } as const)[value];
export function occupancyTone(occupied: number, capacity: number) {
  if (capacity <= 0) return 'neutral';
  const ratio = occupied / capacity;
  return ratio >= 0.9 ? 'critical' : ratio >= 0.75 ? 'warning' : 'success';
}
