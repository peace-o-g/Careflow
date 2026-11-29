import { useApp } from '../../context/AppContext';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Stethoscope, Building2, Utensils, Siren } from 'lucide-react';

const actions = [
  { label: 'Add Patient', icon: UserPlus, to: '/patients?action=add' },
  { label: 'Assign Doctor', icon: Stethoscope, to: '/patients?highlight=assign-doctor' },
  { label: 'Assign Facility', icon: Building2, to: '/facilities' },
  { label: 'Create Diet Plan', icon: Utensils, to: '/diet-plans?action=add' },
  { label: 'View Emergency Cases', icon: Siren, to: '/emergency' },
];

export default function QuickActions() {
  const { currentUser } = useApp();
  const navigate = useNavigate();

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
      <h3 className="text-sm font-semibold text-ink-900">Quick actions</h3>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
        {actions.filter(action => currentUser?.role !== 'Nurse' || ['Add Patient', 'View Emergency Cases'].includes(action.label)).map(({ label, icon: Icon, to }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            className="flex items-center gap-2.5 rounded-md border border-line px-3 py-2.5 text-left text-sm font-medium text-ink-700 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-800"
          >
            <Icon size={17} className="shrink-0" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
