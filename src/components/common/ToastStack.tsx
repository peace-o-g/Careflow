import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const toneConfig = {
  success: { icon: CheckCircle2, classes: 'border-success/30 bg-success-100 text-success' },
  error: { icon: XCircle, classes: 'border-critical/30 bg-critical-100 text-critical' },
  warning: { icon: AlertTriangle, classes: 'border-warning/30 bg-warning-100 text-warning' },
  info: { icon: Info, classes: 'border-brand-500/30 bg-brand-100 text-brand-800' },
} as const;

export default function ToastStack() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const config = toneConfig[toast.tone];
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-2.5 rounded-card border bg-surface px-4 py-3 shadow-pop ${config.classes}`}
          >
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm font-medium text-ink-900">{toast.message}</p>
            <button
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="pointer-events-auto text-ink-500 hover:text-ink-900"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
