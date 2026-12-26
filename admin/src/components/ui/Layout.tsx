import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Loader2, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

export const PageHeader = ({
  title,
  subtitle,
  back,
  actions
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { to: string; label: string };
  actions?: ReactNode;
}) => (
  <div className="mb-6">
    {back && (
      <Link to={back.to} className="inline-flex items-center gap-1 text-sm text-subtle hover:text-primary mb-2">
        <ChevronLeft className="w-4 h-4" />
        {back.label}
      </Link>
    )}
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-semibold text-ink break-words">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-subtle">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  </div>
);

export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={cn('bg-surface rounded-xl border border-border shadow-[0_1px_2px_rgba(15,23,42,0.04)]', className)}>{children}</section>
);

export const CardHeader = ({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3">
    <div>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-subtle">{description}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

export const EmptyState = ({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode }) => (
  <div className="flex flex-col items-center text-center px-6 py-10">
    {icon && <div className="mb-3 text-border-strong">{icon}</div>}
    <p className="text-sm font-semibold text-ink">{title}</p>
    {description && <p className="mt-1 text-sm text-subtle max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Loading = ({ label = 'Loading…' }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-2 py-20 text-sm text-subtle">
    <Loader2 className="w-5 h-5 animate-spin text-primary" />
    {label}
  </div>
);

export const LoadError = ({ error, onRetry }: { error: Error; onRetry: () => void }) => (
  <Card className="max-w-lg mx-auto mt-10">
    <EmptyState
      icon={<AlertTriangle className="w-10 h-10 text-warning" />}
      title="Could not load data"
      description={error.message}
      action={<Button onClick={onRetry}>Try again</Button>}
    />
  </Card>
);

export const Segmented = <T extends string>({
  value,
  onChange,
  options,
  label
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  label?: string;
}) => (
  <div className="inline-flex flex-wrap rounded-lg bg-soft p-1 gap-1" role="group" aria-label={label}>
    {options.map(o => (
      <button
        key={o.value}
        type="button"
        aria-pressed={value === o.value}
        onClick={() => onChange(o.value)}
        className={cn(
          'px-3 h-8 rounded-md text-sm font-medium transition-colors inline-flex items-center gap-1.5',
          value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
        )}
      >
        {o.label}
        {o.count !== undefined && <span className="text-xs text-subtle tabular-nums">{o.count}</span>}
      </button>
    ))}
  </div>
);
