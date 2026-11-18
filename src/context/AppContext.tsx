import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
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
import * as api from '../services/api';

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------
export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 10000)}`;
}

// Demo accounts — for the login page's "demo login" buttons and manual entry.
export const DEMO_ACCOUNTS: { email: string; password: string; role: Role; name: string }[] = [
  { email: 'admin@careflow.demo', password: 'admin123', role: 'Admin', name: 'Ishaan Verma' },
  { email: 'doctor@careflow.demo', password: 'doctor123', role: 'Doctor', name: 'Dr. Anjali Mehta' },
  { email: 'nurse@careflow.demo', password: 'nurse123', role: 'Nurse', name: 'Priyanka Das' },
];

interface AppContextValue {
  // auth
  currentUser: AuthUser | null;
  login: (email: string, password: string, role: Role) => { ok: boolean; error?: string };
  loginAsDemo: (role: Role) => void;
  logout: () => void;

  // data
  loading: boolean;
  patients: Patient[];
  doctors: Doctor[];
  facilities: Facility[];
  dietPlans: DietPlan[];
  progress: ProgressEntry[];
  emergencies: EmergencyRecord[];
  notifications: AppNotification[];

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
  pushNotification: (n: Omit<AppNotification, 'id' | 'time' | 'read'>) => void;

  // toasts
  toasts: ToastMessage[];
  pushToast: (tone: ToastMessage['tone'], message: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [dietPlans, setDietPlans] = useState<DietPlan[]>([]);
  const [progress, setProgress] = useState<ProgressEntry[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.getPatients(),
      api.getDoctors(),
      api.getFacilities(),
      api.getDietPlans(),
      api.getPatientProgress(),
      api.getEmergencies(),
      api.getNotifications(),
    ]).then(([p, d, f, dp, pr, em, notif]) => {
      if (cancelled) return;
      setPatients(p);
      setDoctors(d);
      setFacilities(f);
      setDietPlans(dp);
      setProgress(pr);
      setEmergencies(em);
      setNotifications(notif);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pushToast = useCallback((tone: ToastMessage['tone'], message: string) => {
    const toast: ToastMessage = { id: makeId('T'), tone, message };
    setToasts((prev) => [...prev, toast]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'time' | 'read'>) => {
      const notification: AppNotification = {
        ...n,
        id: makeId('N'),
        time: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [notification, ...prev]);
    },
    []
  );

  // -------------------------------------------------------------------
  // Auth
  // -------------------------------------------------------------------
  const login: AppContextValue['login'] = (email, password, role) => {
    const account = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
    );
    if (!account) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (account.role !== role) {
      return { ok: false, error: `That account is registered as ${account.role}, not ${role}.` };
    }
    setCurrentUser({
      id: makeId('U'),
      name: account.name,
      email: account.email,
      role: account.role,
      avatarInitials: account.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase(),
    });
    return { ok: true };
  };

  const loginAsDemo = (role: Role) => {
    const account = DEMO_ACCOUNTS.find((a) => a.role === role)!;
    setCurrentUser({
      id: makeId('U'),
      name: account.name,
      email: account.email,
      role: account.role,
      avatarInitials: account.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase(),
    });
  };

  const logout = () => setCurrentUser(null);

  // -------------------------------------------------------------------
  // Lookups
  // -------------------------------------------------------------------
  const getDoctor = useCallback((id: string | null) => doctors.find((d) => d.id === id), [doctors]);
  const getFacility = useCallback((id: string | null) => facilities.find((f) => f.id === id), [facilities]);
  const getPatient = useCallback((id: string | null) => patients.find((p) => p.id === id), [patients]);
  const getDietPlan = useCallback((id: string | null) => dietPlans.find((d) => d.id === id), [dietPlans]);

  // -------------------------------------------------------------------
  // Patients
  // -------------------------------------------------------------------
  const addPatient: AppContextValue['addPatient'] = async (data) => {
    const patient = await api.createPatient(data);
    setPatients((prev) => [patient, ...prev]);
    pushNotification({
      type: 'Progress Update',
      title: `New patient admitted — ${patient.name}`,
      message: `${patient.name} has been added to the patient list.`,
      patientId: patient.id,
    });
    pushToast('success', `${patient.name} was added to Patients.`);
    return patient;
  };

  const editPatient: AppContextValue['editPatient'] = async (patient) => {
    const updated = await api.updatePatient(patient);
    setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    pushToast('success', `${updated.name}'s record was updated.`);
  };

  const removePatient: AppContextValue['removePatient'] = async (id) => {
    const target = patients.find((p) => p.id === id);
    await api.deletePatient(id);
    setPatients((prev) => prev.filter((p) => p.id !== id));
    pushToast('info', `${target ? target.name : 'Patient'} was removed.`);
  };

  const assignDoctorToPatient: AppContextValue['assignDoctorToPatient'] = async (patientId, doctorId) => {
    await api.assignDoctor(patientId, doctorId);
    const doctor = doctors.find((d) => d.id === doctorId);
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId ? { ...p, assignedDoctorId: doctorId, lastUpdate: new Date().toISOString() } : p
      )
    );
    const patient = patients.find((p) => p.id === patientId);
    if (patient && doctor) {
      pushNotification({
        type: 'Doctor Assignment',
        title: `Doctor assigned — ${patient.name}`,
        message: `${doctor.name} has been assigned to ${patient.name}.`,
        patientId,
      });
    }
    pushToast('success', `${doctor ? doctor.name : 'Doctor'} assigned successfully.`);
  };

  const assignFacilityToPatient: AppContextValue['assignFacilityToPatient'] = async (patientId, facilityId) => {
    await api.assignFacility(patientId, facilityId);
    const facility = facilities.find((f) => f.id === facilityId);
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId ? { ...p, facilityId, lastUpdate: new Date().toISOString() } : p
      )
    );
    pushToast('success', `${facility ? facility.name : 'Facility'} assigned successfully.`);
  };

  const assignDietToPatient: AppContextValue['assignDietToPatient'] = async (patientId, dietPlanId) => {
    await api.assignDiet(patientId, dietPlanId);
    setPatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, dietPlanId, lastUpdate: new Date().toISOString() } : p))
    );
    setDietPlans((prev) => prev.map((d) => (d.id === dietPlanId ? { ...d, patientId } : d)));
    pushToast('success', 'Diet plan assigned successfully.');
  };

  // -------------------------------------------------------------------
  // Doctors
  // -------------------------------------------------------------------
  const editDoctor: AppContextValue['editDoctor'] = async (doctor) => {
    const updated = await api.updateDoctor(doctor);
    setDoctors((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    pushToast('success', `${updated.name}'s record was updated.`);
  };

  // -------------------------------------------------------------------
  // Diet plans
  // -------------------------------------------------------------------
  const addDietPlan: AppContextValue['addDietPlan'] = async (data) => {
    const plan = await api.createDietPlan(data);
    setDietPlans((prev) => [plan, ...prev]);
    if (plan.patientId) {
      setPatients((prev) =>
        prev.map((p) => (p.id === plan.patientId ? { ...p, dietPlanId: plan.id } : p))
      );
    }
    pushToast('success', `Diet plan "${plan.name}" created.`);
    return plan;
  };

  const editDietPlan: AppContextValue['editDietPlan'] = async (plan) => {
    const updated = await api.updateDietPlan(plan);
    setDietPlans((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    pushToast('success', `Diet plan "${updated.name}" updated.`);
  };

  // -------------------------------------------------------------------
  // Progress
  // -------------------------------------------------------------------
  const addProgress: AppContextValue['addProgress'] = async (data) => {
    const entry = await api.addProgressUpdate(data);
    setProgress((prev) => [entry, ...prev]);
    const patient = patients.find((p) => p.id === data.patientId);
    setPatients((prev) =>
      prev.map((p) => (p.id === data.patientId ? { ...p, lastUpdate: new Date().toISOString() } : p))
    );
    if (patient) {
      pushNotification({
        type: 'Progress Update',
        title: `Progress logged — ${patient.name}`,
        message: `${data.parameter}: ${data.value} (${data.status}).`,
        patientId: patient.id,
      });
    }
    pushToast('success', 'Progress update added.');
  };

  // -------------------------------------------------------------------
  // Emergencies
  // -------------------------------------------------------------------
  const addEmergency: AppContextValue['addEmergency'] = async (data) => {
    const created = await api.createEmergency({ ...data, time: new Date().toISOString(), status: 'Active' });
    setEmergencies((prev) => [created, ...prev]);
    setPatients((prev) =>
      prev.map((p) =>
        p.id === data.patientId
          ? { ...p, requiresAttention: true, status: 'Critical', lastUpdate: new Date().toISOString() }
          : p
      )
    );
    const patient = patients.find((p) => p.id === data.patientId);
    pushNotification({
      type: 'Emergency Alert',
      title: `${data.severity} alert — ${patient ? patient.name : 'Patient'}`,
      message: data.reason,
      patientId: data.patientId,
    });
    pushToast('error', `Emergency created for ${patient ? patient.name : 'patient'}.`);
  };

  const resolveEmergency: AppContextValue['resolveEmergency'] = async (id) => {
    await api.resolveEmergency(id);
    setEmergencies((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'Resolved' } : e)));
    pushToast('success', 'Emergency marked as resolved.');
  };

  const escalateEmergency: AppContextValue['escalateEmergency'] = async (id) => {
    await api.escalateEmergency(id);
    setEmergencies((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, severity: 'Critical', status: 'Being Handled' } : e
      )
    );
    pushToast('warning', 'Emergency escalated to Critical.');
  };

  // -------------------------------------------------------------------
  // Notifications
  // -------------------------------------------------------------------
  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const value = useMemo<AppContextValue>(
    () => ({
      currentUser,
      login,
      loginAsDemo,
      logout,
      loading,
      patients,
      doctors,
      facilities,
      dietPlans,
      progress,
      emergencies,
      notifications,
      getDoctor,
      getFacility,
      getPatient,
      getDietPlan,
      addPatient,
      editPatient,
      removePatient,
      assignDoctorToPatient,
      assignFacilityToPatient,
      assignDietToPatient,
      editDoctor,
      addDietPlan,
      editDietPlan,
      addProgress,
      addEmergency,
      resolveEmergency,
      escalateEmergency,
      markNotificationRead,
      markAllNotificationsRead,
      removeNotification,
      pushNotification,
      toasts,
      pushToast,
      dismissToast,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentUser, loading, patients, doctors, facilities, dietPlans, progress, emergencies, notifications, toasts]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
