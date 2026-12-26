import { formatTime } from './time';
import type { Live } from './types';

export const isLiveNow = (live: Live | undefined) => Boolean(live && live.status !== 'left');

export const liveLabel = (live: Live) => {
  if (live.status === 'left') return 'Left for the day';
  if (live.status === 'late') return live.expectedAt ? `Running late · expected ${formatTime(live.expectedAt)}` : 'Running late';
  return live.currentToken ? `In chamber · token #${live.currentToken}` : 'In chamber';
};

export const LATE_PICKS = [15, 30, 45, 60] as const;
