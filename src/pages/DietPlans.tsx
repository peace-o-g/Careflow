import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import DietPlanCard from '../components/diet/DietPlanCard';
import DietPlanFormModal from '../components/diet/DietPlanFormModal';
import AssignPlanToPatientModal from '../components/diet/AssignPlanToPatientModal';
import type { DietPlan } from '../types';

export default function DietPlans() {
  const { currentUser, dietPlans, getPatient } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<DietPlan | null>(null);
  const [assignPlan, setAssignPlan] = useState<DietPlan | null>(null);

  useEffect(() => {
    if (currentUser?.role !== 'Nurse' && searchParams.get('action') === 'add') {
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, currentUser]);

  return (
    <div>
      <PageHeader
        title="Diet Plans"
        description={`${dietPlans.length} diet plans on record`}
        actions={currentUser?.role !== 'Nurse' &&
          <button
            onClick={() => {
              setEditingPlan(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-2 rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            <Plus size={16} />
            Create Diet Plan
          </button>
        }
      />

      <p className="mb-4 rounded-md border border-line bg-surface px-4 py-2.5 text-sm text-ink-500">
        Final dietary recommendations should be reviewed and approved by a qualified healthcare professional.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {dietPlans.map((plan) => (
          <DietPlanCard
            key={plan.id}
            plan={plan}
            patientName={plan.patientId ? getPatient(plan.patientId)?.name ?? null : null}
            onEdit={() => {
              setEditingPlan(plan);
              setFormOpen(true);
            }}
            onAssign={() => setAssignPlan(plan)}
          />
        ))}
      </div>

      <DietPlanFormModal open={formOpen} onClose={() => setFormOpen(false)} plan={editingPlan} />
      <AssignPlanToPatientModal open={!!assignPlan} onClose={() => setAssignPlan(null)} plan={assignPlan} />
    </div>
  );
}
