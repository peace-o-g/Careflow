import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { TextField, SelectField, TextAreaField } from '../common/FormFields';
import { useApp } from '../../context/AppContext';
import type { ProgressParameter, ProgressEntryStatus } from '../../types';

const parameterOptions: { value: ProgressParameter; label: string }[] = [
  { value: 'Heart Rate', label: 'Heart Rate' },
  { value: 'Temperature', label: 'Temperature' },
  { value: 'Blood Pressure', label: 'Blood Pressure' },
  { value: 'Oxygen Saturation', label: 'Oxygen Saturation' },
];

const statusOptions: { value: ProgressEntryStatus; label: string }[] = [
  { value: 'Normal', label: 'Normal' },
  { value: 'Watch', label: 'Watch' },
  { value: 'Concerning', label: 'Concerning' },
];

const placeholderFor: Record<ProgressParameter, string> = {
  'Heart Rate': 'e.g. 78 bpm',
  Temperature: 'e.g. 37.0°C',
  'Blood Pressure': 'e.g. 120/80',
  'Oxygen Saturation': 'e.g. 97%',
};

export default function AddProgressModal({
  open,
  onClose,
  patientId,
  patientName,
}: {
  open: boolean;
  onClose: () => void;
  patientId: string | null;
  patientName?: string;
}) {
  const { addProgress } = useApp();
  const [date, setDate] = useState('');
  const [parameter, setParameter] = useState<ProgressParameter | ''>('');
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<ProgressEntryStatus | ''>('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const now = new Date();
      setDate(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
      setParameter('');
      setValue('');
      setStatus('');
      setNotes('');
      setErrors({});
    }
  }, [open]);

  if (!patientId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!date) next.date = 'Date is required.';
    if (!parameter) next.parameter = 'Select a parameter.';
    if (!value.trim()) next.value = 'Enter a value.';
    if (!status) next.status = 'Select a status.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaveError('');
    setSubmitting(true);
    try {
      await addProgress({
        patientId,
        date: new Date(date).toISOString(),
        parameter: parameter as ProgressParameter,
        value: value.trim(),
        notes: notes.trim(),
        status: status as ProgressEntryStatus,
      });
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Progress Update"
      description={patientName ? `Log a new vitals entry for ${patientName}.` : 'Log a new vitals entry.'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <TextField label="Date & Time" type="datetime-local" value={date} onChange={setDate} error={errors.date} required />
        <SelectField label="Parameter" value={parameter} onChange={(v) => setParameter(v as ProgressParameter)} options={parameterOptions} error={errors.parameter} required />
        <TextField
          label="Value"
          value={value}
          onChange={setValue}
          placeholder={parameter ? placeholderFor[parameter as ProgressParameter] : 'Select a parameter first'}
          error={errors.value}
          required
        />
        <SelectField label="Status" value={status} onChange={(v) => setStatus(v as ProgressEntryStatus)} options={statusOptions} error={errors.status} required />
        <TextAreaField label="Notes" value={notes} onChange={setNotes} rows={3} placeholder="Clinical observations, context, or follow-up notes" />

        <p className="text-xs text-ink-500">Example / demo vitals data for workflow demonstration purposes.</p>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Saving…' : 'Add Update'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
