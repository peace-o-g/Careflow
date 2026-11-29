import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { SelectField } from '../common/FormFields';
import { useApp } from '../../context/AppContext';
import type { Facility } from '../../types';

export default function AssignPatientToFacilityModal({
  open,
  onClose,
  facility,
}: {
  open: boolean;
  onClose: () => void;
  facility: Facility | null;
}) {
  const { patients, assignFacilityToPatient } = useApp();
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

  if (!facility) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) {
      setError('Please select a patient.');
      return;
    }
    setSaveError('');
    setSubmitting(true);
    try {
      await assignFacilityToPatient(patientId, facility.id);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign to Patient" description={`Assign ${facility.name} to a patient.`}>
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
            {submitting ? 'Assigning…' : 'Assign Facility'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
