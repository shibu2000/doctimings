import { liveLabel } from '../../lib/live';
import { minutesAgo } from '../../lib/time';
import type { Live } from '../../lib/types';
import { Badge, type Tone } from '../ui/Badge';

const TONES: Record<Live['status'], Tone> = { arrived: 'green', late: 'amber', left: 'slate' };

export const LiveChip = ({ live }: { live: Live }) => (
  <span className="inline-flex flex-wrap items-center gap-1.5">
    <Badge tone={TONES[live.status]}>
      {live.status !== 'left' && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {liveLabel(live)}
    </Badge>
    {live.tokensFull && <Badge tone="red">Tokens full</Badge>}
  </span>
);

export const LiveMeta = ({ live }: { live: Live }) => (
  <p className="text-xs text-muted">
    Updated {minutesAgo(live.updatedAt)}
    {live.updatedBy && ` by ${live.updatedBy}`}
    {live.note && <span className="text-ink"> · “{live.note}”</span>}
  </p>
);
