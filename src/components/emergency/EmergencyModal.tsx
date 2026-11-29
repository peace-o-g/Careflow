import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { SelectField, TextField, TextAreaField } from '../common/FormFields';
import { useApp } from '../../context/AppContext';
import type { EmergencySeverity } from '../../types';

const severityOptions: { value: EmergencySeverity; label: string }[] = [
  { value: 'Critical', label: 'Critical' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
];

export default function EmergencyModal({
  open,
  onClose,
  fixedPatientId,
}: {
  open: boolean;
  onClose: () => void;
  fixedPatientId?: string | null;
}) {
  const { patients, doctors, facilities, addEmergency, getPatient } = useApp();
  const [patientId, setPatientId] = useState('');
  const [severity, setSeverity] = useState<EmergencySeverity | ''>('');
  const [trigger, setTrigger] = useState('');
  const [reason, setReason] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [facilityId, setFacilityId] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setPatientId(fixedPatientId ?? '');
      setSeverity('');
      setTrigger('');
      setReason('');
      setDoctorId('');
      setFacilityId('');
      setNotes('');
      setErrors({});
    }
  }, [open, fixedPatientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!patientId) next.patientId = 'Select a patient.';
    if (!severity) next.severity = 'Select a severity.';
    if (!reason.trim()) next.reason = 'Reason is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaveError('');
    setSubmitting(true);
    try {
      await addEmergency({
        patientId,
        severity: severity as EmergencySeverity,
        trigger: trigger.trim() || 'Manually reported by staff',
        reason: reason.trim(),
        assignedDoctorId: doctorId || null,
        facilityId: facilityId || null,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const lockedPatient = fixedPatientId ? getPatient(fixedPatientId) : null;

  return (
    <Modal open={open} onClose={onClose} title="Create Emergency Alert" description="Escalate a patient to the Emergency Center.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        {lockedPatient ? (
          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Patient</span>
            <div className="rounded-md border border-line bg-line-soft px-3 py-2 text-sm text-ink-900">
              {lockedPatient.name} <span className="text-ink-500">({lockedPatient.id})</span>
            </div>
          </div>
        ) : (
          <SelectField
            label="Patient"
            value={patientId}
            onChange={setPatientId}
            options={patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
            error={errors.patientId}
            required
          />
        )}
        <SelectField label="Severity" value={severity} onChange={(v) => setSeverity(v as EmergencySeverity)} options={severityOptions} error={errors.severity} required />
        <TextField label="Trigger" value={trigger} onChange={setTrigger} placeholder="e.g. Oxygen saturation dropped below 90%" />
        <TextAreaField label="Reason" value={reason} onChange={setReason} rows={2} error={errors.reason} required />
        <SelectField
          label="Assigned Doctor"
          value={doctorId}
          onChange={setDoctorId}
          options={doctors.map((d) => ({ value: d.id, label: d.name }))}
          placeholder="Optional — assign later"
        />
        <SelectField
          label="Facility"
          value={facilityId}
          onChange={setFacilityId}
          options={facilities.map((f) => ({ value: f.id, label: f.name }))}
          placeholder="Optional — assign later"
        />
        <TextAreaField label="Additional Notes" value={notes} onChange={setNotes} rows={2} />

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-critical px-4 py-2 text-sm font-medium text-white hover:bg-critical/90 disabled:opacity-60">
            {submitting ? 'Creating…' : 'Create Alert'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
