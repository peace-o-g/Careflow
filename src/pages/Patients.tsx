import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import PatientFilters from '../components/patients/PatientFilters';
import type { PatientFilterState } from '../components/patients/PatientFilters';
import PatientTable from '../components/patients/PatientTable';
import PatientFormModal from '../components/patients/PatientFormModal';
import { AssignDoctorModal, AssignFacilityModal, AssignDietModal } from '../components/patients/AssignmentModals';
import type { Patient } from '../types';

const emptyFilters: PatientFilterState = { search: '', status: '', priority: '', doctorId: '', facilityId: '' };

export default function Patients() {
  const { patients, doctors, facilities, getDoctor, getFacility, removePatient, pushToast } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<PatientFilterState>(emptyFilters);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [assignDoctorPatient, setAssignDoctorPatient] = useState<Patient | null>(null);
  const [assignFacilityPatient, setAssignFacilityPatient] = useState<Patient | null>(null);
  const [assignDietPatient, setAssignDietPatient] = useState<Patient | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);

  useEffect(() => {
    if (searchParams.size === 0) return;
    const q = searchParams.get('q');
    if (q) setFilters((prev) => ({ ...prev, search: q }));
    if (searchParams.get('action') === 'add') {
      setFormOpen(true);
      setEditingPatient(null);
    }
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    return patients.filter((p) => {
      const q = filters.search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.condition.toLowerCase().includes(q);
      const matchesStatus = !filters.status || p.status === filters.status;
      const matchesPriority = !filters.priority || p.priority === filters.priority;
      const matchesDoctor = !filters.doctorId || p.assignedDoctorId === filters.doctorId;
      const matchesFacility = !filters.facilityId || p.facilityId === filters.facilityId;
      return matchesSearch && matchesStatus && matchesPriority && matchesDoctor && matchesFacility;
    });
  }, [patients, filters]);

  return (
    <div>
      <PageHeader
        title="Patients"
        description={`${patients.length} patients on record · ${filtered.length} shown`}
        actions={
          <button
            onClick={() => {
              setEditingPatient(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-2 rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            <UserPlus size={16} />
            Add Patient
          </button>
        }
      />

      <PatientFilters filters={filters} onChange={setFilters} doctors={doctors} facilities={facilities} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients match your filters"
          description="Try adjusting your search or clearing filters to see more patients."
          action={
            <button
              onClick={() => setFilters(emptyFilters)}
              className="rounded-md border border-line px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <PatientTable
          patients={filtered}
          getDoctor={getDoctor}
          getFacility={getFacility}
          onView={(p) => navigate(`/patients/${p.id}`)}
          onEdit={(p) => {
            setEditingPatient(p);
            setFormOpen(true);
          }}
          onAssignDoctor={setAssignDoctorPatient}
          onAssignFacility={setAssignFacilityPatient}
          onAssignDiet={setAssignDietPatient}
          onViewProgress={(p) => navigate(`/progress?patient=${p.id}`)}
          onDelete={setDeleteTarget}
        />
      )}

      <PatientFormModal open={formOpen} onClose={() => setFormOpen(false)} patient={editingPatient} />
      <AssignDoctorModal open={!!assignDoctorPatient} onClose={() => setAssignDoctorPatient(null)} patient={assignDoctorPatient} />
      <AssignFacilityModal open={!!assignFacilityPatient} onClose={() => setAssignFacilityPatient(null)} patient={assignFacilityPatient} />
      <AssignDietModal open={!!assignDietPatient} onClose={() => setAssignDietPatient(null)} patient={assignDietPatient} />
      <ConfirmDialog
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try { if (deleteTarget) await removePatient(deleteTarget.id); }
          catch (err) { pushToast('error', err instanceof Error ? err.message : 'Save failed.'); return; }
          setDeleteTarget(null);
        }}
        title="Remove this patient?"
        description={`This will remove ${deleteTarget?.name ?? 'this patient'} from the patient list. This cannot be undone.`}
        confirmLabel="Remove Patient"
        tone="critical"
      />
    </div>
  );
}
