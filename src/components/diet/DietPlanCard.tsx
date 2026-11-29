import { useApp } from '../../context/AppContext';
import React from 'react';
import { Utensils, Pencil, UserPlus } from 'lucide-react';
import type { DietPlan } from '../../types';
import Badge from '../common/Badge';

export default function DietPlanCard({
  plan,
  patientName,
  onEdit,
  onAssign,
}: {
  plan: DietPlan;
  patientName: string | null;
  onEdit: () => void;
  onAssign: () => void;
}) {
  const { currentUser } = useApp();

  return (
    <div className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-panel">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Utensils size={19} />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink-900">{plan.name}</p>
            <p className="text-xs text-ink-500">{plan.dietaryRestrictions}</p>
          </div>
        </div>
        {patientName ? <Badge tone="brand">{patientName}</Badge> : <Badge tone="neutral">Unassigned</Badge>}
      </div>

      <dl className="mt-4 space-y-1.5 text-xs text-ink-700">
        <div>
          <span className="font-medium text-ink-900">Breakfast: </span>
          {plan.meals.breakfast}
        </div>
        <div>
          <span className="font-medium text-ink-900">Lunch: </span>
          {plan.meals.lunch}
        </div>
        <div>
          <span className="font-medium text-ink-900">Dinner: </span>
          {plan.meals.dinner}
        </div>
        <div>
          <span className="font-medium text-ink-900">Snacks: </span>
          {plan.meals.snacks}
        </div>
      </dl>

      {patientName && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Adherence</span>
            <span className="tabular-nums">{plan.adherencePercent}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line-soft">
            <div className="h-full rounded-full bg-brand-600" style={{ width: `${plan.adherencePercent}%` }} />
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        {currentUser?.role !== 'Nurse' && <button onClick={onEdit} className="flex items-center justify-center gap-1.5 rounded-md border border-line py-2 text-xs font-medium text-ink-700 hover:bg-line-soft">
          <Pencil size={13} /> Edit
        </button>}
        {currentUser?.role !== 'Nurse' && <button onClick={onAssign} className="flex items-center justify-center gap-1.5 rounded-md border border-line py-2 text-xs font-medium text-ink-700 hover:bg-line-soft">
          <UserPlus size={13} /> Assign
        </button>}
      </div>
    </div>
  );
}
