import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { SelectField } from '../common/FormFields';
import { useApp } from '../../context/AppContext';
import type { Patient } from '../../types';

export function AssignDoctorModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
}) {
  const { doctors, assignDoctorToPatient } = useApp();
  const [doctorId, setDoctorId] = useState('');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDoctorId(patient?.assignedDoctorId ?? '');
      setError('');
    }
  }, [open, patient]);

  if (!patient) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorId) {
      setError('Please select a doctor.');
      return;
    }
    setSaveError('');
    setSubmitting(true);
    try {
      await assignDoctorToPatient(patient.id, doctorId);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign Doctor" description={`Assign a doctor to ${patient.name}.`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <SelectField
          label="Doctor"
          value={doctorId}
          onChange={setDoctorId}
          options={doctors.map((d) => ({ value: d.id, label: `${d.name} — ${d.specialization} (${d.availability})` }))}
          error={error}
          required
        />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Assigning…' : 'Assign Doctor'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AssignFacilityModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
}) {
  const { facilities, assignFacilityToPatient } = useApp();
  const [facilityId, setFacilityId] = useState('');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFacilityId(patient?.facilityId ?? '');
      setError('');
    }
  }, [open, patient]);

  if (!patient) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facilityId) {
      setError('Please select a facility.');
      return;
    }
    const facility = facilities.find((f) => f.id === facilityId);
    if (facility && facility.occupied >= facility.totalCapacity && facility.id !== patient.facilityId) {
      setError('This facility is at full capacity. Choose another.');
      return;
    }
    setSaveError('');
    setSubmitting(true);
    try {
      await assignFacilityToPatient(patient.id, facilityId);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign Facility" description={`Assign a bed or unit to ${patient.name}.`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <SelectField
          label="Facility"
          value={facilityId}
          onChange={setFacilityId}
          options={facilities.map((f) => ({
            value: f.id,
            label: `${f.name} (${f.occupied}/${f.totalCapacity} occupied)`,
          }))}
          error={error}
          required
        />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Assigning…' : 'Assign Facility'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AssignDietModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
}) {
  const { dietPlans, assignDietToPatient } = useApp();
  const [dietPlanId, setDietPlanId] = useState('');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDietPlanId(patient?.dietPlanId ?? '');
      setError('');
    }
  }, [open, patient]);

  if (!patient) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dietPlanId) {
      setError('Please select a diet plan.');
      return;
    }
    setSaveError('');
    setSubmitting(true);
    try {
      await assignDietToPatient(patient.id, dietPlanId);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign Diet Plan" description={`Assign a diet plan to ${patient.name}.`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <SelectField
          label="Diet Plan"
          value={dietPlanId}
          onChange={setDietPlanId}
          options={dietPlans.map((d) => ({ value: d.id, label: d.name }))}
          error={error}
          required
        />
        <p className="text-xs text-ink-500">
          Final dietary recommendations should be reviewed and approved by a qualified healthcare professional.
        </p>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Assigning…' : 'Assign Diet Plan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
