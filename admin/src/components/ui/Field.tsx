import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

const control =
  'w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink placeholder:text-faint transition-colors hover:border-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-canvas disabled:text-subtle';

interface FieldProps {
  label?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: (id: string) => ReactNode;
}

export const Field = ({ label, hint, error, required, className, children }: FieldProps) => {
  const id = useId();
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-muted">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children(id)}
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : hint ? <p className="text-xs text-subtle">{hint}</p> : null}
    </div>
  );
};

type WithField = { label?: string; hint?: ReactNode; error?: string; wrapperClassName?: string };

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & WithField>(
  ({ label, hint, error, wrapperClassName, className, required, ...props }, ref) => (
    <Field label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      {id => (
        <input
          ref={ref}
          id={id}
          required={required}
          className={cn(control, 'h-10', error && 'border-danger', className)}
          {...props}
        />
      )}
    </Field>
  )
);
TextInput.displayName = 'TextInput';

export const SelectInput = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & WithField>(
  ({ label, hint, error, wrapperClassName, className, required, children, ...props }, ref) => (
    <Field label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      {id => (
        <select ref={ref} id={id} required={required} className={cn(control, 'h-10 pr-8', className)} {...props}>
          {children}
        </select>
      )}
    </Field>
  )
);
SelectInput.displayName = 'SelectInput';

export const inputClass = control;
