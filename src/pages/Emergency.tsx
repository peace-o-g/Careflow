import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Siren, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmergencyCard from '../components/emergency/EmergencyCard';
import EmergencyModal from '../components/emergency/EmergencyModal';
import { AssignDoctorModal, AssignFacilityModal } from '../components/patients/AssignmentModals';
import type { EmergencyRecord } from '../types';

export default function Emergency() {
  const { emergencies, getPatient, getDoctor, getFacility, resolveEmergency, escalateEmergency, pushToast } = useApp();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [assignDoctorFor, setAssignDoctorFor] = useState<EmergencyRecord | null>(null);
  const [assignFacilityFor, setAssignFacilityFor] = useState<EmergencyRecord | null>(null);
  const [resolveTarget, setResolveTarget] = useState<EmergencyRecord | null>(null);

  const active = emergencies.filter((e) => e.status !== 'Resolved');
  const critical = emergencies.filter((e) => e.severity === 'Critical' && e.status !== 'Resolved');

  const visible = useMemo(() => {
    const sorted = [...emergencies].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    if (statusFilter === 'active') return sorted.filter((e) => e.status !== 'Resolved');
    if (statusFilter === 'resolved') return sorted.filter((e) => e.status === 'Resolved');
    return sorted;
  }, [emergencies, statusFilter]);

  const filterTabs: { key: typeof statusFilter; label: string }[] = [
    { key: 'active', label: `Active (${active.length})` },
    { key: 'resolved', label: 'Resolved' },
    { key: 'all', label: 'All' },
  ];

  return (
    <div>
      <PageHeader
        title="Emergency Center"
        description="Live and recent emergency escalations"
        actions={
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-md bg-critical px-4 py-2 text-sm font-semibold text-white hover:bg-critical/90"
          >
            <Plus size={16} />
            New Emergency Alert
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Active Emergencies" value={active.length} icon={Siren} tone="critical" />
        <StatCard label="Critical Severity" value={critical.length} icon={AlertTriangle} tone="warning" />
        <StatCard label="Resolved (all time)" value={emergencies.filter((e) => e.status === 'Resolved').length} icon={CheckCircle2} tone="success" />
      </div>

      <div className="mt-5 flex gap-2">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium ${
              statusFilter === tab.key ? 'bg-brand-700 text-white' : 'border border-line text-ink-700 hover:bg-line-soft'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        {visible.length === 0 ? (
          <EmptyState icon={Siren} title="No emergencies here" description="There are no emergency records matching this filter." />
        ) : (
          visible.map((record) => (
            <EmergencyCard
              key={record.id}
              record={record}
              patient={getPatient(record.patientId)}
              doctor={getDoctor(record.assignedDoctorId)}
              facility={getFacility(record.facilityId)}
              onViewPatient={() => navigate(`/patients/${record.patientId}`)}
              onAssignDoctor={() => setAssignDoctorFor(record)}
              onAssignFacility={() => setAssignFacilityFor(record)}
              onEscalate={() => escalateEmergency(record.id).catch(err => pushToast('error', err.message))}
              onResolve={() => setResolveTarget(record)}
            />
          ))
        )}
      </div>

      <EmergencyModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <AssignDoctorModal
        open={!!assignDoctorFor}
        onClose={() => setAssignDoctorFor(null)}
        patient={assignDoctorFor ? getPatient(assignDoctorFor.patientId) ?? null : null}
      />
      <AssignFacilityModal
        open={!!assignFacilityFor}
        onClose={() => setAssignFacilityFor(null)}
        patient={assignFacilityFor ? getPatient(assignFacilityFor.patientId) ?? null : null}
      />

      <ConfirmDialog
        open={!!resolveTarget}
        onCancel={() => setResolveTarget(null)}
        onConfirm={async () => {
          try { if (resolveTarget) await resolveEmergency(resolveTarget.id); }
          catch (err) { pushToast('error', err instanceof Error ? err.message : 'Save failed.'); return; }
          setResolveTarget(null);
        }}
        title="Mark emergency as resolved?"
        description={`This will close the emergency record for ${resolveTarget ? getPatient(resolveTarget.patientId)?.name ?? 'this patient' : ''}.`}
        confirmLabel="Mark as Resolved"
        tone="brand"
      />
    </div>
  );
}
