import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { History, KeyRound, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { STAFF_ROLES } from '../lib/constants';
import { useAction } from '../lib/directory';
import { isPanelRole } from '../lib/roles';
import { relativeTime } from '../lib/time';
import type { Role, User } from '../lib/types';
import { ResetPasswordDialog } from '../components/access/ResetPasswordDialog';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { SelectInput, TextInput, inputClass } from '../components/ui/Field';
import { Card, EmptyState, LoadError, Loading, PageHeader, Segmented } from '../components/ui/Layout';
import { cn } from '../lib/cn';

const ROLE_HELP: Record<string, string> = {
  'Super Admin': 'Everything, including team members',
  'Operations Admin': 'Doctors, places, reports, deletes',
  'District Lead': 'Doctors, places, reports, deletes',
  Verifier: 'Doctors, places, reports, deletes',
  Staff: 'Add and update doctors, places and timing'
};

const USERS_KEY = ['users'] as const;

const AddPersonDialog = ({ onClose }: { onClose: () => void }) => {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'Staff' as Role });
  const set = (key: keyof typeof form, value: string) => setForm(f => ({ ...f, [key]: value }));
  const create = useAction(() => api.createUser(form), {
    success: user => `${user.name} can now sign in`,
    onDone: onClose,
    invalidate: [USERS_KEY]
  });
  const valid = form.name.trim().length > 1 && /\S+@\S+/.test(form.email) && form.phone.trim().length >= 10 && form.password.length >= 8;

  return (
    <Dialog
      open
      onClose={onClose}
      title="Add team member"
      description="Share the email and temporary password with them in person or on a call."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid} loading={create.isPending} onClick={() => create.mutate(undefined)}>
            Add person
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <TextInput label="Name" value={form.name} onChange={e => set('name', e.target.value)} />
        <TextInput label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
        <TextInput label="Phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} />
        <TextInput label="Temporary password" value={form.password} onChange={e => set('password', e.target.value)} hint="At least 8 characters" />
        <SelectInput label="Access" value={form.role} onChange={e => set('role', e.target.value)} hint={ROLE_HELP[form.role]}>
          {STAFF_ROLES.map(r => (
            <option key={r}>{r}</option>
          ))}
        </SelectInput>
      </div>
    </Dialog>
  );
};

const People = () => {
  const { user: me, isSuperAdmin } = useAuth();
  const query = useQuery({ queryKey: USERS_KEY, queryFn: api.users });
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const update = useAction(({ id, input }: { id: string; input: Parameters<typeof api.updateUser>[1] }) => api.updateUser(id, input), {
    success: 'Saved',
    invalidate: [USERS_KEY]
  });

  if (query.error) return <LoadError error={query.error} onRetry={() => query.refetch()} />;
  if (!query.data) return <Loading />;
  const team = query.data.filter(u => isPanelRole(u.role));

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <p className="text-sm text-subtle">{team.length} people can sign in to this panel</p>
        {isSuperAdmin && (
          <Button size="sm" icon={<UserPlus className="w-3.5 h-3.5" />} onClick={() => setAdding(true)}>
            Add person
          </Button>
        )}
      </div>
      <ul className="divide-y divide-soft border-t border-soft">
        {team.map(u => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <div className="flex-1 min-w-48">
              <p className="text-sm font-medium text-ink">
                {u.name} {u.id === me?.id && <span className="text-subtle font-normal">(you)</span>}
              </p>
              <p className="text-sm text-subtle">
                {u.email} · last active {relativeTime(u.lastActive)}
              </p>
            </div>
            {u.status === 'Suspended' && <Badge tone="red">Suspended</Badge>}
            {isSuperAdmin && u.id !== me?.id ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={u.role}
                  onChange={e => update.mutate({ id: u.id, input: { role: e.target.value as Role } })}
                  className={cn(inputClass, 'h-8 w-auto px-2')}
                  aria-label={`Access for ${u.name}`}
                >
                  {STAFF_ROLES.map(r => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <Button variant="ghost" size="sm" icon={<KeyRound className="w-3.5 h-3.5" />} onClick={() => setResetting(u)}>
                  Password
                </Button>
                <Button
                  variant={u.status === 'Active' ? 'danger-ghost' : 'secondary'}
                  size="sm"
                  onClick={() => update.mutate({ id: u.id, input: { status: u.status === 'Active' ? 'Suspended' : 'Active' } })}
                >
                  {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                </Button>
              </div>
            ) : (
              <Badge tone="teal">{u.role}</Badge>
            )}
          </li>
        ))}
      </ul>
      {adding && <AddPersonDialog onClose={() => setAdding(false)} />}
      {resetting && <ResetPasswordDialog user={{ userId: resetting.id, name: resetting.name, phone: resetting.phone }} onClose={() => setResetting(null)} />}
    </Card>
  );
};

const Activity = () => {
  const query = useInfiniteQuery({
    queryKey: ['activity'],
    queryFn: ({ pageParam }) => api.activity(pageParam),
    initialPageParam: 1,
    getNextPageParam: last => (last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined)
  });

  if (query.error) return <LoadError error={query.error} onRetry={() => query.refetch()} />;
  if (!query.data) return <Loading />;
  const logs = query.data.pages.flatMap(p => p.data);

  if (!logs.length) {
    return (
      <Card>
        <EmptyState icon={<History className="w-10 h-10" />} title="No activity yet" description="Changes made in the panel will be listed here." />
      </Card>
    );
  }

  return (
    <Card>
      <ul className="divide-y divide-soft">
        {logs.map(l => (
          <li key={l.id} className="flex flex-wrap gap-x-4 gap-y-0.5 px-5 py-3">
            <span className="w-28 shrink-0 text-xs text-subtle pt-0.5">{relativeTime(l.timestamp)}</span>
            <span className="flex-1 min-w-56 text-sm text-muted">
              <span className="font-medium text-ink">{l.actorName}</span> {l.action.toLowerCase()}{' '}
              <span className="font-medium text-ink">{l.entityName}</span>
              {l.details && <span className="block text-xs text-subtle">{l.details}</span>}
            </span>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <div className="p-4 border-t border-soft text-center">
          <Button variant="outline" size="sm" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            Show older
          </Button>
        </div>
      )}
    </Card>
  );
};

export const TeamPage = () => {
  const [tab, setTab] = useState<'people' | 'activity'>('people');

  return (
    <>
      <PageHeader title="Team & activity" subtitle="Who can use the admin panel, and everything that was changed." />
      <div className="mb-4">
        <Segmented label="Team view" value={tab} onChange={setTab} options={[{ value: 'people', label: 'People' }, { value: 'activity', label: 'Activity' }]} />
      </div>
      {tab === 'people' ? <People /> : <Activity />}
    </>
  );
};
