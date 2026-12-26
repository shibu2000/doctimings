import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'teal';

const tones: Record<Tone, string> = {
  green: 'bg-success-soft text-success-ink ring-success/20',
  amber: 'bg-warning-soft text-warning-ink ring-warning/25',
  red: 'bg-danger-soft text-danger-ink ring-danger/20',
  blue: 'bg-info-soft text-info-ink ring-info/20',
  slate: 'bg-soft text-muted ring-subtle/20',
  teal: 'bg-primary-tint text-primary-dark ring-primary/20'
};

export const Badge = ({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap', tones[tone], className)}>
    {children}
  </span>
);
