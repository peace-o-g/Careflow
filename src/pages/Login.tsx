import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartPulse, Eye, EyeOff, ShieldCheck, Activity, Users } from 'lucide-react';
import { useApp, DEMO_ACCOUNTS } from '../context/AppContext';
import type { Role } from '../types';
import { TextField, SelectField } from '../components/common/FormFields';

const roleOptions = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Doctor', label: 'Doctor' },
  { value: 'Nurse', label: 'Nurse' },
];

export default function Login() {
  const { login, loginAsDemo, pushToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password || !role) {
      setError('Please fill in email, password, and role.');
      return;
    }
    const result = login(email, password, role as Role);
    if (!result.ok) {
      setError(result.error ?? 'Login failed.');
      return;
    }
    navigate('/dashboard');
  };

  const handleDemo = (r: Role) => {
    loginAsDemo(r);
    pushToast('info', `Signed in with the demo ${r} account.`);
    navigate('/dashboard');
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500/20">
            <HeartPulse size={22} />
          </div>
          <span className="text-lg font-semibold">CareFlow AI</span>
        </div>

        <div className="relative max-w-md">
          <p className="text-sm font-medium uppercase tracking-wide text-brand-100/70">
            Patient support &amp; healthcare management
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight">
            One workspace for patients, doctors, facilities, and follow-up.
          </h1>
          <p className="mt-4 text-sm leading-6 text-brand-100/80">
            CareFlow AI helps ward staff track patients end to end — assigning
            doctors and beds, logging vitals, managing diet plans, and
            escalating emergencies — with workflow-level AI support that
            never replaces a qualified clinician's judgment.
          </p>

          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-3">
              <Users size={18} className="mt-0.5 text-brand-100/70" />
              <p className="text-sm text-brand-100/80">
                Manage patients, doctors, and facility capacity from one dashboard.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Activity size={18} className="mt-0.5 text-brand-100/70" />
              <p className="text-sm text-brand-100/80">
                Track vitals and recovery progress with a clear visual history.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck size={18} className="mt-0.5 text-brand-100/70" />
              <p className="text-sm text-brand-100/80">
                AI-generated decision support — final calls stay with your care team.
              </p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-brand-100/50">
          Academic demonstration project · No real patient data is used.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-canvas px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-800 text-white">
              <HeartPulse size={20} />
            </div>
            <span className="text-lg font-semibold text-ink-900">CareFlow AI</span>
          </div>

          <h2 className="text-xl font-semibold text-ink-900">Sign in to your workspace</h2>
          <p className="mt-1 text-sm text-ink-500">Enter your credentials to continue.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <TextField label="Email" value={email} onChange={setEmail} type="email" placeholder="you@hospital.demo" required />

            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink-700">
                Password<span className="text-critical"> *</span>
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 pr-10 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-300 hover:text-ink-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <SelectField label="Role" value={role} onChange={(v) => setRole(v as Role)} options={roleOptions} required />

            {error && (
              <p className="rounded-md border border-critical/30 bg-critical-100 px-3 py-2 text-sm text-critical">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-ink-700">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-line text-brand-700 focus:ring-brand-600"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => pushToast('info', 'Password reset instructions would be emailed in a full deployment.')}
                className="font-medium text-brand-700 hover:text-brand-800"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-brand-700 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
            >
              Sign in
            </button>
          </form>

          <div className="mt-6">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="text-xs text-ink-500">or use a demo account</span>
              <div className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  onClick={() => handleDemo(acc.role)}
                  className="rounded-md border border-line px-2 py-2 text-xs font-medium text-ink-700 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-800"
                >
                  {acc.role}
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-xs text-ink-500">
              Demo credentials: admin@careflow.demo / admin123 (also doctor@… and nurse@…)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
