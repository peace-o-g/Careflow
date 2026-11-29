import { createContext, useContext } from 'react';
import type {
  AuthUser,
  Role,
  Patient,
  Doctor,
  Facility,
  DietPlan,
  ProgressEntry,
  EmergencyRecord,
  AppNotification,
  EmergencySeverity,
} from '../types';

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------
export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface AppContextValue {
  // auth
  currentUser: AuthUser | null;
  login: (email: string, password: string, role: Role) => Promise<{ ok: boolean; error?: string }>;
  api: <T>(path: string, method?: string, body?: unknown) => Promise<T>;
  logout: () => void;

  createStaff: (data: { name: string; email: string; password: string; role: Role }) => Promise<void>;

  // data
  patients: Patient[];
  doctors: Doctor[];
  facilities: Facility[];
  dietPlans: DietPlan[];
  progress: ProgressEntry[];
  emergencies: EmergencyRecord[];
  notifications: AppNotification[];

  handovers: import('../types').Handover[];
  staff: import('../types').StaffMember[];
  addHandover: (data: Pick<import('../types').Handover, 'patientId' | 'ownerId' | 'task' | 'dueAt'>) => Promise<void>;
  acknowledge: (id: number) => Promise<void>;

  // lookups
  getDoctor: (id: string | null) => Doctor | undefined;
  getFacility: (id: string | null) => Facility | undefined;
  getPatient: (id: string | null) => Patient | undefined;
  getDietPlan: (id: string | null) => DietPlan | undefined;

  // patient actions
  addPatient: (data: Omit<Patient, 'id' | 'lastUpdate'>) => Promise<Patient>;
  editPatient: (patient: Patient) => Promise<void>;
  removePatient: (id: string) => Promise<void>;
  assignDoctorToPatient: (patientId: string, doctorId: string) => Promise<void>;
  assignFacilityToPatient: (patientId: string, facilityId: string) => Promise<void>;
  assignDietToPatient: (patientId: string, dietPlanId: string) => Promise<void>;

  // doctor actions
  editDoctor: (doctor: Doctor) => Promise<void>;

  // diet actions
  addDietPlan: (data: Omit<DietPlan, 'id' | 'createdDate'>) => Promise<DietPlan>;
  editDietPlan: (plan: DietPlan) => Promise<void>;

  // progress actions
  addProgress: (data: Omit<ProgressEntry, 'id'>) => Promise<void>;

  // emergency actions
  addEmergency: (data: {
    patientId: string;
    severity: EmergencySeverity;
    reason: string;
    trigger: string;
    assignedDoctorId: string | null;
    facilityId: string | null;
    notes: string;
  }) => Promise<void>;
  resolveEmergency: (id: string) => Promise<void>;
  escalateEmergency: (id: string) => Promise<void>;

  // notification actions
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  removeNotification: (id: string) => void;
  // toasts
  toasts: ToastMessage[];
  pushToast: (tone: ToastMessage['tone'], message: string) => void;
  dismissToast: (id: string) => void;
}

export const AppContext = createContext<AppContextValue | undefined>(undefined);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
