import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import Toggle from '../components/common/Toggle';
import { TextField, SelectField } from '../components/common/FormFields';
import Badge from '../components/common/Badge';

export default function Settings() {
  const { currentUser, pushToast } = useApp();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [email] = useState(currentUser?.email ?? '');

  const [notifPrefs, setNotifPrefs] = useState({
    emergencyAlerts: true,
    followUpReminders: true,
    progressUpdates: true,
    facilityAvailability: false,
  });

  const [systemPrefs, setSystemPrefs] = useState({
    compactTables: false,
    autoRefresh: true,
    twoFactor: false,
  });

  const [timezone, setTimezone] = useState('Asia/Kolkata');

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    pushToast('success', 'Profile changes saved.');
  };

  return (
    <div>
      <PageHeader title="Settings" description="Manage your profile, account, and workspace preferences" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
          <h2 className="text-sm font-semibold text-ink-900">Profile</h2>
          <form onSubmit={saveProfile} className="mt-4 space-y-4">
            <TextField label="Full Name" value={name} onChange={setName} />
            <TextField label="Email" value={email} onChange={() => {}} type="email" />
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink-700">Role</span>
              <Badge tone="brand">{currentUser?.role}</Badge>
            </div>
            <button type="submit" className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800">
              Save Profile
            </button>
          </form>
        </section>

        <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
          <h2 className="text-sm font-semibold text-ink-900">Account</h2>
          <div className="mt-2 divide-y divide-line-soft">
            <Toggle
              checked={systemPrefs.twoFactor}
              onChange={(v) => setSystemPrefs((p) => ({ ...p, twoFactor: v }))}
              label="Two-factor authentication"
              description="Require an additional verification step at sign-in."
            />
            <div className="py-3">
              <SelectField
                label="Time zone"
                value={timezone}
                onChange={setTimezone}
                options={[
                  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
                  { value: 'UTC', label: 'UTC' },
                ]}
              />
            </div>
            <div className="pt-3">
              <button
                onClick={() => pushToast('info', 'Password reset instructions would be emailed in a full deployment.')}
                className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft"
              >
                Change Password
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
          <h2 className="text-sm font-semibold text-ink-900">Notification preferences</h2>
          <div className="mt-2 divide-y divide-line-soft">
            <Toggle
              checked={notifPrefs.emergencyAlerts}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, emergencyAlerts: v }))}
              label="Emergency alerts"
              description="Get notified immediately when an emergency is created."
            />
            <Toggle
              checked={notifPrefs.followUpReminders}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, followUpReminders: v }))}
              label="Follow-up reminders"
              description="Reminders for upcoming scheduled follow-ups."
            />
            <Toggle
              checked={notifPrefs.progressUpdates}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, progressUpdates: v }))}
              label="Progress updates"
              description="Notify when a new vitals entry is logged."
            />
            <Toggle
              checked={notifPrefs.facilityAvailability}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, facilityAvailability: v }))}
              label="Facility availability"
              description="Alerts when a unit nears full capacity."
            />
          </div>
        </section>

        <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
          <h2 className="text-sm font-semibold text-ink-900">System settings</h2>
          <div className="mt-2 divide-y divide-line-soft">
            <Toggle
              checked={systemPrefs.compactTables}
              onChange={(v) => setSystemPrefs((p) => ({ ...p, compactTables: v }))}
              label="Compact tables"
              description="Show more rows per screen in patient and record tables."
            />
            <Toggle
              checked={systemPrefs.autoRefresh}
              onChange={(v) => setSystemPrefs((p) => ({ ...p, autoRefresh: v }))}
              label="Auto-refresh dashboard"
              description="Refresh dashboard statistics automatically."
            />
          </div>
          <p className="mt-3 text-xs text-ink-500">
            This is a frontend demonstration project. Settings here are illustrative and are not persisted to a backend.
          </p>
        </section>
      </div>
    </div>
  );
}
