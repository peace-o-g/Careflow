import React from 'react';

interface BaseProps {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  className?: string;
}

const fieldBase =
  'w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-600 focus:ring-1 focus:ring-brand-600 disabled:bg-line-soft disabled:text-ink-500';

function FieldWrapper({
  label,
  error,
  required,
  hint,
  className,
  children,
}: BaseProps & { children: React.ReactNode }) {
  return (
    <label className={`block ${className ?? ''}`}>
      <span className="mb-1.5 block text-sm font-medium text-ink-700">
        {label}
        {required && <span className="text-critical"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-critical">{error}</span>}
    </label>
  );
}

export function TextField({
  value,
  onChange,
  type = 'text',
  placeholder,
  ...rest
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <FieldWrapper {...rest}>
      <input
        type={type}
        required={rest.required}
        aria-invalid={Boolean(rest.error)}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldBase} ${rest.error ? 'border-critical' : 'border-line'}`}
      />
    </FieldWrapper>
  );
}

export function NumberField({
  value,
  onChange,
  min,
  max,
  ...rest
}: BaseProps & { value: number | ''; onChange: (v: number | '') => void; min?: number; max?: number }) {
  return (
    <FieldWrapper {...rest}>
      <input
        type="number"
        required={rest.required}
        aria-invalid={Boolean(rest.error)}
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        className={`${fieldBase} ${rest.error ? 'border-critical' : 'border-line'}`}
      />
    </FieldWrapper>
  );
}

export function TextAreaField({
  value,
  onChange,
  rows = 3,
  placeholder,
  ...rest
}: BaseProps & { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <FieldWrapper {...rest}>
      <textarea
        required={rest.required}
        aria-invalid={Boolean(rest.error)}
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldBase} resize-none ${rest.error ? 'border-critical' : 'border-line'}`}
      />
    </FieldWrapper>
  );
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  ...rest
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <FieldWrapper {...rest}>
      <select
        required={rest.required}
        aria-invalid={Boolean(rest.error)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldBase} ${rest.error ? 'border-critical' : 'border-line'}`}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}
