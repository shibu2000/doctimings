import { useState, type ReactNode } from 'react';
import { DoorOpen, LogOut, Plus, Ticket } from 'lucide-react';
import { api, type LiveInput } from '../../lib/api';
import { useAction } from '../../lib/directory';
import { LATE_PICKS, liveLabel } from '../../lib/live';
import type { DaySession } from '../../lib/today';
import { addMinutesToTime, formatRange, formatTime, minutesToTime, toMinutes } from '../../lib/time';
import type { Live } from '../../lib/types';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { inputClass } from '../ui/Field';
import { LiveChip, LiveMeta } from './LiveChip';

interface Props {
  session: DaySession;
  live: Live | undefined;
  now: number;
  onClose: () => void;
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="space-y-2">
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
    {children}
  </section>
);

const NOTE_LIMIT = 140;

export const LiveDialog = ({ session, live, now, onClose }: Props) => {
  const { doctor, establishment } = session;
  const lateBase = minutesToTime(Math.ceil(Math.max(toMinutes(session.startTime), now) / 5) * 5);
  const [action, setAction] = useState('');
  const [lateAt, setLateAt] = useState(live?.expectedAt ?? addMinutesToTime(lateBase, 30));
  const [token, setToken] = useState(live?.currentToken?.toString() ?? '');
  const [note, setNote] = useState(live?.note ?? '');

  const post = useAction((input: LiveInput) => api.updateLive(doctor.id, establishment.id, input), {
    success: result => `${doctor.fullName}: ${liveLabel(result)}`
  });
  const clear = useAction(() => api.clearLive(doctor.id, establishment.id), { success: 'Live status cleared', onDone: onClose });

  const run = (key: string, input: LiveInput) => {
    setAction(key);
    post.mutate(live ? input : { status: 'arrived', ...input });
  };
  const busy = (key: string) => post.isPending && action === key;
  const tokenValue = token.trim() === '' ? null : Number(token);
  const tokenValid = tokenValue === null || (Number.isInteger(tokenValue) && tokenValue >= 0 && tokenValue <= 999);

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Live status · ${doctor.fullName}`}
      description={`${establishment.name} · ${formatRange(session.startTime, session.endTime)}`}
      size="lg"
      footer={
        <>
          {live && (
            <Button variant="danger-ghost" className="mr-auto" loading={clear.isPending} onClick={() => clear.mutate(undefined)}>
              Clear status
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-lg border border-border bg-canvas px-3 py-2.5">
          {live ? (
            <div className="space-y-1">
              <LiveChip live={live} />
              <LiveMeta live={live} />
            </div>
          ) : (
            <p className="text-sm text-muted">No live update yet today. Patients only see the regular timing.</p>
          )}
        </div>

        <Section title="Doctor status">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={live?.status === 'arrived' ? 'secondary' : 'outline'}
              icon={<DoorOpen className="w-4 h-4" />}
              loading={busy('arrived')}
              disabled={post.isPending}
              onClick={() => run('arrived', { status: 'arrived' })}
            >
              In chamber
            </Button>
            <Button
              variant={live?.status === 'left' ? 'secondary' : 'outline'}
              icon={<LogOut className="w-4 h-4" />}
              loading={busy('left')}
              disabled={post.isPending}
              onClick={() => run('left', { status: 'left' })}
            >
              Left for the day
            </Button>
          </div>
        </Section>

        <Section title="Running late" hint={`Counted from ${formatTime(lateBase)}`}>
          <div className="flex flex-wrap gap-2">
            {LATE_PICKS.map(minutes => {
              const at = addMinutesToTime(lateBase, minutes);
              return (
                <Button
                  key={minutes}
                  variant={live?.status === 'late' && live.expectedAt === at ? 'secondary' : 'outline'}
                  size="sm"
                  loading={busy(`late-${minutes}`)}
                  disabled={post.isPending}
                  onClick={() => run(`late-${minutes}`, { status: 'late', expectedAt: at })}
                >
                  +{minutes} min · {formatTime(at)}
                </Button>
              );
            })}
          </div>
          <form
            className="flex gap-2"
            onSubmit={e => {
              e.preventDefault();
              if (lateAt) run('late-custom', { status: 'late', expectedAt: lateAt });
            }}
          >
            <input type="time" value={lateAt} onChange={e => setLateAt(e.target.value)} className={cn(inputClass, 'h-9 w-36')} aria-label="Expected arrival time" />
            <Button type="submit" variant="outline" size="sm" className="h-9" loading={busy('late-custom')} disabled={!lateAt || post.isPending}>
              Set expected time
            </Button>
          </form>
        </Section>

        <Section title="Tokens" hint={live ? undefined : 'Posting a token also marks the doctor as in chamber.'}>
          <div className="flex flex-wrap items-center gap-2">
            <form
              className="flex gap-2"
              onSubmit={e => {
                e.preventDefault();
                if (tokenValid) run('token', { currentToken: tokenValue });
              }}
            >
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                value={token}
                onChange={e => setToken(e.target.value)}
                placeholder="Token no."
                className={cn(inputClass, 'h-9 w-28', !tokenValid && 'border-danger')}
                aria-label="Current token"
              />
              <Button type="submit" variant="outline" size="sm" className="h-9" loading={busy('token')} disabled={!tokenValid || post.isPending}>
                Set token
              </Button>
            </form>
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              icon={<Plus className="w-3.5 h-3.5" />}
              loading={busy('next')}
              disabled={post.isPending}
              onClick={() => {
                setToken(String((live?.currentToken ?? 0) + 1));
                run('next', { advanceToken: true });
              }}
            >
              Next token
            </Button>
            <Button
              variant={live?.tokensFull ? 'danger' : 'outline'}
              size="sm"
              className="h-9"
              icon={<Ticket className="w-3.5 h-3.5" />}
              loading={busy('full')}
              disabled={post.isPending}
              onClick={() => run('full', { tokensFull: !live?.tokensFull })}
            >
              {live?.tokensFull ? 'Tokens full · undo' : 'Tokens full'}
            </Button>
          </div>
        </Section>

        <Section title="Note for patients" hint="Short and factual, e.g. “Only 10 more tokens today”.">
          <form
            className="flex gap-2"
            onSubmit={e => {
              e.preventDefault();
              run('note', { note: note.trim() });
            }}
          >
            <div className="relative flex-1">
              <input
                value={note}
                maxLength={NOTE_LIMIT}
                onChange={e => setNote(e.target.value)}
                className={cn(inputClass, 'h-9 pr-14')}
                aria-label="Note for patients"
              />
              <span className="absolute right-3 top-2 text-xs text-muted tabular-nums">{NOTE_LIMIT - note.length}</span>
            </div>
            <Button type="submit" variant="outline" size="sm" className="h-9" loading={busy('note')} disabled={post.isPending || note.trim() === (live?.note ?? '')}>
              Save note
            </Button>
          </form>
        </Section>
      </div>
    </Dialog>
  );
};
