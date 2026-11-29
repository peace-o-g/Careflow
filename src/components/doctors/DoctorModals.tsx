import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../common/Modal';
import { SelectField } from '../common/FormFields';
import Badge from '../common/Badge';
import { useApp } from '../../context/AppContext';
import type { Doctor, DoctorAvailability } from '../../types';
import { priorityTone, statusTone } from '../../utils/helpers';

export function DoctorDetailModal({ open, onClose, doctor }: { open: boolean; onClose: () => void; doctor: Doctor | null }) {
  const { patients } = useApp();
  const navigate = useNavigate();
  if (!doctor) return null;
  const assigned = patients.filter((p) => p.assignedDoctorId === doctor.id);

  return (
    <Modal open={open} onClose={onClose} title={doctor.name} description={`${doctor.specialization} · ${doctor.department}`} width="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-ink-500">Availability</p>
            <p className="font-medium text-ink-900">{doctor.availability}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Phone</p>
            <p className="font-medium text-ink-900">{doctor.contactPhone}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Email</p>
            <p className="font-medium text-ink-900">{doctor.contactEmail}</p>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink-900">Assigned patients ({assigned.length})</h3>
          {assigned.length === 0 ? (
            <p className="mt-2 text-sm text-ink-500">No patients currently assigned.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line-soft">
              {assigned.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => {
                      onClose();
                      navigate(`/patients/${p.id}`);
                    }}
                    className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:opacity-80"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink-900">{p.name}</p>
                      <p className="text-xs text-ink-500">{p.condition}</p>
                    </div>
                    <div className="flex gap-2">
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                      <Badge tone={priorityTone(p.priority)}>{p.priority}</Badge>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function AssignPatientToDoctorModal({ open, onClose, doctor }: { open: boolean; onClose: () => void; doctor: Doctor | null }) {
  const { patients, assignDoctorToPatient } = useApp();
  const [patientId, setPatientId] = useState('');
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setPatientId('');
      setError('');
    }
  }, [open]);

  if (!doctor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) {
      setError('Please select a patient.');
      return;
    }
    setSaveError('');
    setSubmitting(true);
    try {
      await assignDoctorToPatient(patientId, doctor.id);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign Patient" description={`Assign a patient to ${doctor.name}.`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <SelectField
          label="Patient"
          value={patientId}
          onChange={setPatientId}
          options={patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
          error={error}
          required
        />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Assigning…' : 'Assign Patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const availabilityOptions: { value: DoctorAvailability; label: string }[] = [
  { value: 'Available', label: 'Available' },
  { value: 'In Surgery', label: 'In Surgery' },
  { value: 'On Leave', label: 'On Leave' },
  { value: 'Off Duty', label: 'Off Duty' },
];

export function EditDoctorModal({ open, onClose, doctor }: { open: boolean; onClose: () => void; doctor: Doctor | null }) {
  const { editDoctor } = useApp();
  const [availability, setAvailability] = useState<DoctorAvailability | ''>('');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && doctor) setAvailability(doctor.availability);
  }, [open, doctor]);

  if (!doctor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!availability) return;
    setSaveError('');
    setSubmitting(true);
    try {
      await editDoctor({ ...doctor, availability });
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Doctor" description={doctor.name}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <SelectField label="Availability" value={availability} onChange={(v) => setAvailability(v as DoctorAvailability)} options={availabilityOptions} required />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
