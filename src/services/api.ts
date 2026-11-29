import type { Handover, StaffMember, AppNotification, DietPlan, Doctor, EmergencyRecord, Facility, Patient, ProgressEntry } from '../types';

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function request<T>(path: string, token: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api' + path, {
    method, cache: 'no-store',
    headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => { throw new ApiError('Cannot reach CareFlow. Check that the server is running.', 0); });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(error.detail || 'The request failed. Check the server and try again.', response.status);
  }
  return response.status === 204 ? undefined as T : response.json();
}

interface Workspace {
  patients: Patient[]; doctors: Doctor[]; facilities: Facility[]; dietPlans: DietPlan[];
  progress: ProgressEntry[]; emergencies: EmergencyRecord[]; notifications: AppNotification[];
  handovers: Handover[]; staff: StaffMember[];
}

export const loadWorkspace = (token: string) => request<Workspace>('/workspace', token);
