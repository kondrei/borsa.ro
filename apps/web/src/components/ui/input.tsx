import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends ComponentPropsWithoutRef<'input'> {
  hasError?: boolean | undefined;
}

export function Input({ hasError = false, className, ...props }: Readonly<InputProps>): ReactNode {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        'h-11 w-full rounded-xl border bg-[var(--bg-canvas)]/80 px-3.5 text-sm text-primary placeholder:text-muted transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:border-sky-400/60',
        'disabled:cursor-not-allowed disabled:opacity-50',
        hasError
          ? 'border-[var(--status-closed)]/70 focus-visible:ring-[var(--status-closed)]'
          : 'border-[var(--glass-border)] hover:border-white/20',
        className,
      )}
      {...props}
    />
  );
}

export interface FormFieldProps {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  required?: boolean | undefined;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  error,
  hint,
  required = false,
  children,
}: Readonly<FormFieldProps>): ReactNode {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-primary">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-[var(--accent-alpine)]">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
