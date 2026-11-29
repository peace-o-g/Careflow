import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { TextField, TextAreaField } from '../common/FormFields';
import { useApp } from '../../context/AppContext';
import type { DietPlan } from '../../types';

interface FormState {
  name: string;
  dietaryRestrictions: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  snacks: string;
  notes: string;
}

const emptyForm: FormState = {
  name: '',
  dietaryRestrictions: '',
  breakfast: '',
  lunch: '',
  dinner: '',
  snacks: '',
  notes: '',
};

export default function DietPlanFormModal({
  open,
  onClose,
  plan,
}: {
  open: boolean;
  onClose: () => void;
  plan?: DietPlan | null;
}) {
  const { addDietPlan, editDietPlan } = useApp();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        plan
          ? {
              name: plan.name,
              dietaryRestrictions: plan.dietaryRestrictions,
              breakfast: plan.meals.breakfast,
              lunch: plan.meals.lunch,
              dinner: plan.meals.dinner,
              snacks: plan.meals.snacks,
              notes: plan.notes,
            }
          : emptyForm
      );
    }
  }, [open, plan]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = 'Plan name is required.';
    if (!form.breakfast.trim() || !form.lunch.trim() || !form.dinner.trim()) {
      next.breakfast = !form.breakfast.trim() ? 'Required' : next.breakfast;
      next.lunch = !form.lunch.trim() ? 'Required' : next.lunch;
      next.dinner = !form.dinner.trim() ? 'Required' : next.dinner;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaveError('');
    setSubmitting(true);
    try {
      const meals = {
        breakfast: form.breakfast.trim(),
        lunch: form.lunch.trim(),
        dinner: form.dinner.trim(),
        snacks: form.snacks.trim(),
      };
      if (plan) {
        await editDietPlan({ ...plan, name: form.name.trim(), dietaryRestrictions: form.dietaryRestrictions.trim(), meals, notes: form.notes.trim() });
      } else {
        await addDietPlan({
          name: form.name.trim(),
          patientId: null,
          dietaryRestrictions: form.dietaryRestrictions.trim(),
          meals,
          notes: form.notes.trim(),
          adherencePercent: 0,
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
    <Modal open={open} onClose={onClose} title={plan ? 'Edit Diet Plan' : 'Create Diet Plan'} width="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {saveError && <p role="alert" className="text-sm text-critical">{saveError}</p>}
        <TextField label="Plan Name" value={form.name} onChange={(v) => update('name', v)} error={errors.name} required />
        <TextField label="Dietary Restrictions" value={form.dietaryRestrictions} onChange={(v) => update('dietaryRestrictions', v)} placeholder="e.g. Low sodium, diabetic-friendly" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextAreaField label="Breakfast" value={form.breakfast} onChange={(v) => update('breakfast', v)} rows={2} error={errors.breakfast} required />
          <TextAreaField label="Lunch" value={form.lunch} onChange={(v) => update('lunch', v)} rows={2} error={errors.lunch} required />
          <TextAreaField label="Dinner" value={form.dinner} onChange={(v) => update('dinner', v)} rows={2} error={errors.dinner} required />
          <TextAreaField label="Snacks" value={form.snacks} onChange={(v) => update('snacks', v)} rows={2} />
        </div>

        <TextAreaField label="Notes" value={form.notes} onChange={(v) => update('notes', v)} rows={2} />

        <p className="rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink-500">
          Final dietary recommendations should be reviewed and approved by a qualified healthcare professional.
        </p>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">
            {submitting ? 'Saving…' : plan ? 'Save Changes' : 'Create Plan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
