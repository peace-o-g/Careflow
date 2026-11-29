import React, { useState } from 'react';
import { TextField, SelectField } from '../components/common/FormFields';
import type { Role } from '../types';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';

export default function Settings() {
  const { currentUser, logout, createStaff } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('Nurse');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await createStaff({name: name.trim(), email: email.trim(), password, role});
      setName(''); setEmail(''); setPassword('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to create account.'); }
    finally { setBusy(false); }
  };
  return <div>
    <PageHeader title="Settings" description="Your signed-in staff account" />
    <section className="max-w-xl space-y-4 rounded-card border border-line bg-surface p-6 shadow-panel">
      <h2 className="text-lg font-semibold">{currentUser?.name}</h2>
      <dl className="grid grid-cols-[6rem_1fr] gap-2 text-sm">
        <dt className="text-ink-500">Email</dt><dd>{currentUser?.email}</dd>
        <dt className="text-ink-500">Role</dt><dd>{currentUser?.role}</dd>
      </dl>
      <button onClick={logout} className="primary-action">Sign out</button>
    </section>
    {currentUser?.role === 'Admin' && <section className="mt-5 max-w-xl rounded-card border border-line bg-surface p-6 shadow-panel">
      <h2 className="text-lg font-semibold">Create staff account</h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <TextField required label="Staff name" value={name} onChange={setName} />
        <TextField required label="Staff email" type="email" value={email} onChange={setEmail} />
        <TextField required label="Initial password" type="password" value={password} onChange={setPassword} />
        <SelectField required label="Staff role" value={role} onChange={v => setRole(v as Role)}
          options={['Nurse','Doctor','Admin'].map(v => ({ value:v, label:v }))} />
        {error && <p role="alert" className="text-sm text-critical">{error}</p>}
        <button disabled={busy} className="primary-action">{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </section>}
  </div>;
}
