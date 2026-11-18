import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import { SelectField } from '../components/common/FormFields';
import EmptyState from '../components/common/EmptyState';
import ProgressChart from '../components/progress/ProgressChart';
import ProgressTimeline from '../components/progress/ProgressTimeline';
import AddProgressModal from '../components/progress/AddProgressModal';
import { formatDateTime } from '../utils/helpers';

const parameters = ['Heart Rate', 'Temperature', 'Blood Pressure', 'Oxygen Saturation'];

export default function Progress() {
  const { patients, progress } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [patientId, setPatientId] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    const preselected = searchParams.get('patient');
    if (preselected) {
      setPatientId(preselected);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const patient = patients.find((p) => p.id === patientId) ?? null;
  const patientProgress = useMemo(() => progress.filter((p) => p.patientId === patientId), [progress, patientId]);

  return (
    <div>
      <PageHeader
        title="Patient Progress"
        description="Example vitals history and recovery tracking — demo data for illustration"
        actions={
          patient && (
            <button
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-2 rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
            >
              <Plus size={16} />
              Add Progress Update
            </button>
          )
        }
      />

      <div className="max-w-sm">
        <SelectField
          label="Select Patient"
          value={patientId}
          onChange={setPatientId}
          options={patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
          placeholder="Choose a patient to view progress"
        />
      </div>

      {!patient ? (
        <div className="mt-6">
          <EmptyState icon={Activity} title="No patient selected" description="Choose a patient above to view their vitals history and progress timeline." />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="rounded-card border border-line bg-surface p-4 shadow-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink-900">{patient.name}</p>
                <p className="text-xs text-ink-500">{patient.condition}</p>
              </div>
              <p className="text-xs text-ink-500">Next follow-up: {formatDateTime(patient.nextFollowUp)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {parameters.map((param) => (
              <div key={param} className="rounded-card border border-line bg-surface p-5 shadow-panel">
                <h3 className="text-sm font-semibold text-ink-900">{param}</h3>
                <p className="text-xs text-ink-500">Example / demo parameter history</p>
                <div className="mt-3">
                  <ProgressChart entries={patientProgress} parameter={param} />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h3 className="text-sm font-semibold text-ink-900">Progress history</h3>
            <div className="mt-3">
              <ProgressTimeline entries={patientProgress} />
            </div>
          </div>
        </div>
      )}

      {patient && <AddProgressModal open={addOpen} onClose={() => setAddOpen(false)} patientId={patient.id} patientName={patient.name} />}
    </div>
  );
}
