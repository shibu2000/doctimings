import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarOff, ChevronLeft, ChevronRight, Clock4, MessageSquareWarning, Plus, Radio, Stethoscope, Undo2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAction, type Directory } from '../lib/directory';
import { sessionsOn, upcomingChanges, type DaySession } from '../lib/today';
import { useNowMinutesIst } from '../lib/useNow';
import { isLiveNow } from '../lib/live';
import { useAuth } from '../lib/auth';
import { addDays, formatDate, formatLongDate, formatRange, toMinutes } from '../lib/time';
import type { Doctor, Live } from '../lib/types';
import { cn } from '../lib/cn';
import { WithDirectory } from '../components/layout/WithDirectory';
import { AvailabilityDialog, type AvailabilityPreset } from '../components/schedule/AvailabilityDialog';
import { ChangeList } from '../components/schedule/ChangeList';
import { LiveChip, LiveMeta } from '../components/live/LiveChip';
import { LiveDialog } from '../components/live/LiveDialog';
import { BillingCard } from '../components/plans/BillingCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, EmptyState, PageHeader } from '../components/ui/Layout';

type StatTone = 'slate' | 'amber' | 'red' | 'green';

const STAT_TONES: Record<StatTone, string> = {
  slate: 'bg-primary-soft/60 text-primary',
  amber: 'bg-warning-soft text-warning',
  red: 'bg-danger-soft text-danger',
  green: 'bg-success-soft text-success'
};

const Stat = ({ label, value, to, tone = 'slate', icon }: { label: string; value: number; to?: string; tone?: StatTone; icon: ReactNode }) => {
  const body = (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 h-full hover:border-border-strong transition-colors">
      <div className={cn('w-9 h-9 rounded-lg grid place-items-center', STAT_TONES[tone])}>
        {icon}
      </div>
      <div>
        <p className="text-xl font-semibold text-ink tabular-nums leading-tight">{value}</p>
        <p className="text-xs text-subtle">{label}</p>
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
};

const SessionRow = ({
  session,
  isToday,
  now,
  live,
  onAway,
  onLive
}: {
  session: DaySession;
  isToday: boolean;
  now: number;
  live: Live | undefined;
  onAway: (s: DaySession) => void;
  onLive: (s: DaySession) => void;
}) => {
  const undo = useAction((id: string) => api.deleteOverride(id), { success: 'Back to regular timing' });
  const ended = isToday && toMinutes(session.endTime) <= now;
  const sitting = isToday && !ended && toMinutes(session.startTime) <= now && session.status !== 'away';
  const canPostLive = isToday && session.status !== 'away';

  return (
    <li className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3', ended && 'opacity-55')}>
      <div className="w-28 shrink-0">
        <p className={cn('text-sm font-semibold tabular-nums', session.status === 'away' ? 'text-faint line-through' : 'text-ink')}>
          {formatRange(session.startTime, session.endTime)}
        </p>
        {sitting && <p className="text-xs font-medium text-success-ink">Sitting now</p>}
        {ended && <p className="text-xs text-subtle">Finished</p>}
      </div>
      <div className="flex-1 min-w-48">
        <Link to={`/doctors/${session.doctor.id}`} className="text-sm font-medium text-ink hover:text-primary">
          {session.doctor.fullName}
        </Link>
        <p className="text-sm text-subtle">
          {session.doctor.specialty} ·{' '}
          <Link to={`/establishments/${session.establishment.id}`} className="hover:text-primary">
            {session.establishment.name}
          </Link>
        </p>
        {live && (
          <div className="mt-1.5 space-y-0.5">
            <LiveChip live={live} />
            <LiveMeta live={live} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {session.status === 'away' && <Badge tone="red">Not available · {session.override?.publicReason}</Badge>}
        {session.status === 'changed' && (
          <Badge tone="amber">
            {session.regular.length ? `Changed from ${session.regular.map(r => formatRange(r.startTime, r.endTime)).join(', ')}` : 'Changed hours'}
          </Badge>
        )}
        {session.status === 'extra' && <Badge tone="blue">Extra session</Badge>}
        {canPostLive && (
          <Button variant={live ? 'secondary' : 'outline'} size="sm" icon={<Radio className="w-3.5 h-3.5" />} onClick={() => onLive(session)}>
            {live ? 'Update live' : 'Live'}
          </Button>
        )}
        {session.override ? (
          <Button variant="ghost" size="sm" icon={<Undo2 className="w-3.5 h-3.5" />} loading={undo.isPending} onClick={() => undo.mutate(session.override!.id)}>
            Undo
          </Button>
        ) : (
          !ended && (
            <Button variant="outline" size="sm" icon={<CalendarOff className="w-3.5 h-3.5" />} onClick={() => onAway(session)}>
              Not available
            </Button>
          )
        )}
      </div>
    </li>
  );
};

const TodayView = ({ directory }: { directory: Directory }) => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const today = directory.today.date;
  const [date, setDate] = useState(today);
  const [dialog, setDialog] = useState<{ doctor: Doctor; preset: AvailabilityPreset } | null>(null);
  const [liveSession, setLiveSession] = useState<DaySession | null>(null);

  const sessions = useMemo(() => sessionsOn(directory, date), [directory, date]);
  const todaySessions = useMemo(() => (date === today ? sessions : sessionsOn(directory, today)), [directory, sessions, date, today]);
  const upcoming = useMemo(() => upcomingChanges(directory, 14), [directory]);
  const noTiming = directory.doctors.filter(d => d.isActive && directory.sessionCount(d.id) === 0);
  const now = useNowMinutesIst();
  const isToday = date === today;
  const liveNow = directory.live.filter(isLiveNow).length;

  return (
    <>
      <PageHeader
        title={formatLongDate(today)}
        subtitle="Who is sitting where today. Mark changes as soon as you hear about them."
        actions={
          <>
            <Button variant="outline" icon={<Plus className="w-4 h-4" />} onClick={() => navigate('/establishments/new')}>
              Establishment
            </Button>
            <Button icon={<Plus className="w-4 h-4" />} onClick={() => navigate('/doctors/new')}>
              Add doctor
            </Button>
          </>
        }
      />

      <div className={cn('grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6', isAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
        <Stat label="Sessions today" value={todaySessions.filter(s => s.status !== 'away').length} icon={<Clock4 className="w-5 h-5" />} />
        <Stat label="Live now" value={liveNow} tone="green" icon={<Radio className="w-5 h-5" />} />
        <Stat label="Not available today" value={todaySessions.filter(s => s.status === 'away').length} tone="red" icon={<CalendarOff className="w-5 h-5" />} />
        <Stat label="Doctors without timing" value={noTiming.length} tone="amber" to="/doctors?filter=no-timing" icon={<Stethoscope className="w-5 h-5" />} />
        {isAdmin && (
          <Stat label="Reports & claims to check" value={directory.pendingReports + directory.pendingClaims} tone="amber" to="/reports" icon={<MessageSquareWarning className="w-5 h-5" />} />
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_20rem] gap-6 items-start">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-soft">
            <h2 className="text-base font-semibold text-ink">
              Sessions · {formatDate(date, today)}
              {!isToday && <span className="font-normal text-subtle"> ({formatLongDate(date)})</span>}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Previous day" disabled={date <= today} onClick={() => setDate(addDays(date, -1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              {!isToday && (
                <Button variant="ghost" size="sm" onClick={() => setDate(today)}>
                  Today
                </Button>
              )}
              <Button variant="ghost" size="icon" aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {sessions.length ? (
            <ul className="divide-y divide-soft">
              {sessions.map(s => (
                <SessionRow
                  key={s.key}
                  session={s}
                  isToday={isToday}
                  now={now}
                  live={isToday ? directory.liveOf(s.doctor.id, s.establishment.id) : undefined}
                  onLive={setLiveSession}
                  onAway={session =>
                    setDialog({ doctor: session.doctor, preset: { establishmentId: session.establishment.id, date, mode: 'away' } })
                  }
                />
              ))}
            </ul>
          ) : (
            <EmptyState icon={<Clock4 className="w-10 h-10" />} title="No sessions on this day" description="No doctor has weekly timing for this day yet." />
          )}
        </Card>

        <div className="space-y-6">
          {isAdmin && <BillingCard directory={directory} />}
          <Card>
            <CardHeader title="Coming up" description="Changes in the next 14 days" />
            <div className="px-5 pb-3">
              {upcoming.length ? (
                <ChangeList overrides={upcoming} directory={directory} show="doctor" />
              ) : (
                <p className="text-sm text-subtle pb-2">No changes planned.</p>
              )}
            </div>
          </Card>
          {noTiming.length > 0 && (
            <Card>
              <CardHeader title="Needs weekly timing" description="Patients can’t see when these doctors sit." />
              <ul className="px-5 pb-4 space-y-1.5">
                {noTiming.slice(0, 6).map(d => (
                  <li key={d.id}>
                    <Link to={`/doctors/${d.id}`} className="text-sm font-medium text-primary hover:underline">
                      {d.fullName}
                    </Link>
                    <span className="text-sm text-subtle"> · {d.specialty}</span>
                  </li>
                ))}
                {noTiming.length > 6 && (
                  <li>
                    <Link to="/doctors?filter=no-timing" className="text-sm text-subtle hover:text-primary">
                      and {noTiming.length - 6} more
                    </Link>
                  </li>
                )}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {liveSession && (
        <LiveDialog
          key={liveSession.key}
          session={liveSession}
          live={directory.liveOf(liveSession.doctor.id, liveSession.establishment.id)}
          now={now}
          onClose={() => setLiveSession(null)}
        />
      )}
      {dialog && (
        <AvailabilityDialog onClose={() => setDialog(null)} doctor={dialog.doctor} directory={directory} preset={dialog.preset} />
      )}
    </>
  );
};

export const TodayPage = () => <WithDirectory pollMs={60_000}>{directory => <TodayView directory={directory} />}</WithDirectory>;
