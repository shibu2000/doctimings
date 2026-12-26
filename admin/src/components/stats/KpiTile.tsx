import { ArrowDownRight, ArrowRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { changeBetween, formatCount } from '../../lib/stats';

interface Props {
  label: string;
  value: number;
  previous?: number | null;
  icon: LucideIcon;
  hint?: string;
  selected?: boolean;
  onSelect?: () => void;
}

const changeTone = { up: 'text-success-ink', down: 'text-danger', flat: 'text-subtle' };
const changeIcon = { up: ArrowUpRight, down: ArrowDownRight, flat: ArrowRight };

export const KpiTile = ({ label, value, previous, icon: Icon, hint, selected, onSelect }: Props) => {
  const change = previous === null || previous === undefined ? null : changeBetween(value, previous);
  const ChangeIcon = change ? changeIcon[change.direction] : null;
  const body = (
    <>
      <span className="flex items-center gap-2 text-sm font-medium text-muted">
        <Icon className="w-4 h-4 text-primary" aria-hidden />
        {label}
      </span>
      <span className="mt-2 block text-2xl font-semibold text-ink tabular-nums">{formatCount(value)}</span>
      {change && ChangeIcon && (
        <span className={cn('mt-1 inline-flex items-center gap-1 text-xs font-medium', changeTone[change.direction])}>
          <ChangeIcon className="w-3.5 h-3.5" aria-hidden />
          {change.label}
          {previous !== 0 && <span className="text-subtle font-normal">vs previous period</span>}
        </span>
      )}
    </>
  );
  const base = 'block w-full text-left rounded-xl border bg-surface px-4 py-3.5';

  if (!onSelect) {
    return (
      <div className={cn(base, 'border-border')} title={hint}>
        {body}
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      title={hint}
      onClick={onSelect}
      className={cn(
        base,
        'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        selected ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-border-strong'
      )}
    >
      {body}
    </button>
  );
};
