import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'brand',
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'brand' | 'critical';
}) {
  if (!open) return null;

  const confirmClasses =
    tone === 'critical'
      ? 'bg-critical text-white hover:bg-critical/90'
      : 'bg-brand-700 text-white hover:bg-brand-800';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-900/45 px-4">
      <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-card bg-surface p-6 shadow-pop">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              tone === 'critical' ? 'bg-critical-100 text-critical' : 'bg-brand-100 text-brand-700'
            }`}
          >
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink-900">{title}</h2>
            <p className="mt-1 text-sm text-ink-500">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-md border border-line px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`rounded-md px-3.5 py-2 text-sm font-medium ${confirmClasses}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
