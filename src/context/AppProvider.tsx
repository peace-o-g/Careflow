import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppContext } from './AppContext';
import type { AppContextValue, ToastMessage } from './AppContext';
import type { AuthUser, DietPlan, Patient } from '../types';
import { ApiError, loadWorkspace, request } from '../services/api';

const empty: Awaited<ReturnType<typeof loadWorkspace>> = {
  patients: [], doctors: [], facilities: [], dietPlans: [], progress: [], emergencies: [], notifications: [], handovers: [], staff: [],
};
const sessionKey = 'careflow.session';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const token = useRef(sessionStorage.getItem(sessionKey) || '');
  const revision = useRef(0);
  const [restoring, setRestoring] = useState(Boolean(token.current));
  const [connectionError, setConnectionError] = useState('');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [records, setRecords] = useState(empty);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const clear = useCallback(() => {
    token.current = '';
    sessionStorage.removeItem(sessionKey);
    setCurrentUser(null);
    setRecords(empty);
    setToasts([]);
    setConnectionError('');
  }, []);

  const sync = useCallback(async (key: string) => {
    const sequence = ++revision.current;
    const data = await loadWorkspace(key);
    if (key === token.current && sequence === revision.current) {
      setRecords(data);
      setConnectionError('');
    }
  }, []);

  const refresh = useCallback(async () => {
    const key = token.current;
    if (!key) return;
    try { await sync(key); }
    catch (err) {
      if (token.current !== key) return;
      if (err instanceof ApiError && err.status === 401) clear();
      else setConnectionError('Unable to refresh records. Check the server connection.');
    }
  }, [sync, clear]);

  useEffect(() => {
    let active = true;
    const key = token.current;
    async function restore() {
      if (!key) return;
      try {
        const user = await request<AuthUser>('/auth/me', key);
        await sync(key);
        if (active && key === token.current) setCurrentUser(user);
      } catch (err) {
        if (active && err instanceof ApiError && err.status === 401) clear();
        else if (active) setConnectionError('Connection unavailable. Restart the server and reload.');
      } finally { if (active) setRestoring(false); }
    }
    void restore();
    return () => { active = false; };
  }, [sync, clear]);

  useEffect(() => {
    if (!currentUser) return;
    const poll = () => { if (!document.hidden && !document.querySelector('dialog[open]')) void refresh(); };
    const timer = window.setInterval(poll, 30000);
    window.addEventListener('focus', poll);
    return () => { clearInterval(timer); window.removeEventListener('focus', poll); };
  }, [currentUser, refresh]);

  const login: AppContextValue['login'] = async (email, password, role) => {
    try {
      const result = await request<{token: string; user: AuthUser}>('/auth/login', '', 'POST', { email: email.trim(), password, role });
      const data = await loadWorkspace(result.token);
      token.current = result.token;
      sessionStorage.setItem(sessionKey, result.token);
      setRecords(data); setCurrentUser(result.user); setConnectionError('');
      return { ok: true };
    } catch (err) { return { ok: false, error: err instanceof Error ? err.message : 'Sign-in failed.' }; }
  };

  async function api<T>(path: string, method = 'GET', body?: unknown) {
    const key = token.current;
    try { return await request<T>(path, key, method, body); }
    catch (err) {
      if (token.current === key && err instanceof ApiError && err.status === 401) clear();
      throw err;
    }
  }

  const pushToast: AppContextValue['pushToast'] = (tone, message) => {
    const id = crypto.randomUUID();
    setToasts(items => [...items, { id, tone, message }]);
    window.setTimeout(() => setToasts(items => items.filter(t => t.id !== id)), 4500);
  };
  const dismissToast = (id: string) => setToasts(items => items.filter(t => t.id !== id));
  async function save<T = void>(path: string, method: string, body?: unknown) {
    const result = await api<T>(path, method, body);
    await refresh();
    pushToast('success', 'Saved to the database.');
    return result;
  }
  const noticeAction = (path: string, method: string) => {
    void save(path, method).catch(err => pushToast('error', err.message));
  };
  const value: AppContextValue = {
    currentUser, login, api, ...records, toasts, pushToast, dismissToast,
    logout: () => { void api('/auth/logout', 'POST').catch(() => {}); clear(); },
    getPatient: id => records.patients.find(p => p.id === id),
    getDoctor: id => records.doctors.find(d => d.id === id),
    getDietPlan: id => records.dietPlans.find(d => d.id === id),
    getFacility: id => records.facilities.find(f => f.id === id),
    createStaff: data => save('/auth/register', 'POST', data),
    addHandover: data => save('/handovers', 'POST', data),
    acknowledge: id => save('/handovers/' + id + '/acknowledge', 'PATCH'),
    addPatient: data => save<Patient>('/patients', 'POST', data),
    editPatient: p => save('/patients/' + p.id, 'PUT', p),
    removePatient: id => save('/patients/' + id, 'DELETE'),
    assignDoctorToPatient: (id, doctorId) => save('/patients/' + id + '/assign-doctor', 'PATCH', { doctorId }),
    assignFacilityToPatient: (id, facilityId) => save('/patients/' + id + '/assign-facility', 'PATCH', { facilityId }),
    assignDietToPatient: (id, dietPlanId) => save('/patients/' + id + '/assign-diet', 'PATCH', { dietPlanId }),
    editDoctor: d => save('/doctors/' + d.id, 'PUT', d),
    addDietPlan: d => save<DietPlan>('/diet-plans', 'POST', d),
    editDietPlan: d => save('/diet-plans/' + d.id, 'PUT', d),
    addProgress: data => save('/progress', 'POST', data),
    addEmergency: data => save('/emergencies', 'POST', data),
    resolveEmergency: id => save('/emergencies/' + id + '/resolve', 'PATCH'),
    escalateEmergency: id => save('/emergencies/' + id + '/escalate', 'PATCH'),
    markNotificationRead: id => noticeAction('/notifications/' + id + '/read', 'PATCH'),
    markAllNotificationsRead: () => noticeAction('/notifications/read-all', 'PATCH'),
    removeNotification: id => noticeAction('/notifications/' + id, 'DELETE'),
  };
  if (restoring) return <p role="status" className="p-8">Opening your workspace…</p>;
  return <AppContext.Provider value={value}>
    {connectionError && <div role="alert" className="bg-warning-100 p-3 text-center text-sm">{connectionError} <button className="underline" onClick={() => currentUser ? void refresh() : window.location.reload()}>Retry</button></div>}
    {children}
  </AppContext.Provider>;
}
