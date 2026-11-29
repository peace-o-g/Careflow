import React, { useEffect, useRef, useState } from 'react';
import Modal from '../common/Modal';
import { TextField, NumberField, SelectField, TextAreaField } from '../common/FormFields';
import { useApp } from '../../context/AppContext';
import type { Patient, Gender, Priority, PatientStatus } from '../../types';
import { isValidEmail, isValidPhone } from '../../utils/helpers';

const genderOptions = ['Male', 'Female', 'Other'].map((v) => ({ value: v, label: v }));
const priorityOptions = ['Low', 'Medium', 'High', 'Critical'].map((v) => ({ value: v, label: v }));
const statusOptions: PatientStatus[] = ['Stable', 'Under Observation', 'Critical', 'Recovering', 'Discharged'];

interface FormState {
  name: string;
  age: number | '';
  gender: Gender | '';
  phone: string;
  email: string;
  address: string;
  medicalHistory: string;
  condition: string;
  priority: Priority | '';
  status: PatientStatus;
  admissionDate: string;
}

const emptyForm: FormState = {
  name: '',
  age: '',
  gender: '',
  phone: '',
  email: '',
  address: '',
  medicalHistory: '',
  condition: '',
  priority: '',
  status: 'Stable',
  admissionDate: new Date().toISOString().slice(0, 10),
};

export default function PatientFormModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient?: Patient | null;
}) {
  const { addPatient, editPatient } = useApp();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const opened = useRef<{ patient?: Patient | null } | null>(null);
  useEffect(() => {
    if (!open) { opened.current = null; return; }
    if (!opened.current || opened.current.patient?.id !== patient?.id) {
      opened.current = { patient };
      setSaveError('');

      setErrors({});
      setForm(
        patient
          ? {
              name: patient.name,
              age: patient.age,
              gender: patient.gender,
              phone: patient.phone,
              email: patient.email,
              address: patient.address,
              medicalHistory: patient.medicalHistory,
              condition: patient.condition,
              priority: patient.priority,
              status: patient.status,
              admissionDate: patient.admissionDate,
            }
          : emptyForm
      );
    }
  }, [open, patient]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (form.age === '' || Number(form.age) <= 0 || Number(form.age) > 130) next.age = 'Enter a valid age.';
    if (!form.gender) next.gender = 'Select a gender.';
    if (!isValidPhone(form.phone)) next.phone = 'Enter a valid phone number.';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!form.condition.trim()) next.condition = 'Current condition is required.';
    if (!form.priority) next.priority = 'Select a priority.';
    if (!form.admissionDate) next.admissionDate = 'Admission date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaveError('');
    setSubmitting(true);
    try {
      if (patient) {
        await editPatient({
          ...(opened.current?.patient ?? patient),
          name: form.name.trim(),
          age: Number(form.age),
          gender: form.gender as Gender,
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          medicalHistory: form.medicalHistory.trim(),
          condition: form.condition.trim(),
          priority: form.priority as Priority,
          status: form.status,
          admissionDate: form.admissionDate,
        });
      } else {
        await addPatient({
          name: form.name.trim(),
          age: Number(form.age),
          gender: form.gender as Gender,
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          medicalHistory: form.medicalHistory.trim(),
          condition: form.condition.trim(),
          priority: form.priority as Priority,
          status: form.status,
          admissionDate: form.admissionDate,
          assignedDoctorId: null,
          facilityId: null,
          dietPlanId: null,
          progressPercent: 0,
          requiresAttention: form.priority === 'High' || form.priority === 'Critical',
          nextFollowUp: null,
        });
      }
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
      title={patient ? 'Edit Patient' : 'Add Patient'}
      description={patient ? `Update details for ${patient.name}.` : 'Add a new patient to the workflow.'}
      width="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="Full Name" value={form.name} onChange={(v) => update('name', v)} error={errors.name} required />
          <NumberField label="Age" value={form.age} onChange={(v) => update('age', v)} min={1} max={130} error={errors.age} required />
          <SelectField label="Gender" value={form.gender} onChange={(v) => update('gender', v as Gender)} options={genderOptions} error={errors.gender} required />
          <TextField label="Phone" value={form.phone} onChange={(v) => update('phone', v)} placeholder="+91 90000 00000" error={errors.phone} required />
          <TextField label="Email" value={form.email} onChange={(v) => update('email', v)} type="email" error={errors.email} required />
          <TextField label="Admission Date" value={form.admissionDate} onChange={(v) => update('admissionDate', v)} type="date" error={errors.admissionDate} required />
          <SelectField label="Priority" value={form.priority} onChange={(v) => update('priority', v as Priority)} options={priorityOptions} error={errors.priority} required />
          <SelectField
            label="Status"
            value={form.status}
            onChange={(v) => update('status', v as PatientStatus)}
            options={statusOptions.map((s) => ({ value: s, label: s }))}
          />
        </div>
        <TextField label="Address" value={form.address} onChange={(v) => update('address', v)} />
        <TextAreaField label="Current Condition" value={form.condition} onChange={(v) => update('condition', v)} error={errors.condition} required rows={2} />
        <TextAreaField label="Medical History" value={form.medicalHistory} onChange={(v) => update('medicalHistory', v)} rows={3} hint="Chronic conditions, prior surgeries, allergies, etc." />

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {submitting ? 'Saving…' : patient ? 'Save Changes' : 'Add Patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
