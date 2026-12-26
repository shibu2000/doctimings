import { useState } from 'react';
import { api } from '../../lib/api';
import { useAction } from '../../lib/directory';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextInput } from '../ui/Field';

export interface PasswordTarget {
  userId: string;
  name: string;
  phone: string;
}

export const ResetPasswordDialog = ({ user, onClose }: { user: PasswordTarget; onClose: () => void }) => {
  const [password, setPassword] = useState('');
  const reset = useAction(() => api.updateUser(user.userId, { password }), {
    success: `Temporary password set for ${user.name}. They are signed out everywhere.`,
    onDone: onClose,
    invalidate: []
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Set a temporary password for ${user.name}`}
      description={`Call ${user.phone || user.name} first to confirm it’s them, then share this password with them directly.`}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={password.length < 8} loading={reset.isPending} onClick={() => reset.mutate(undefined)}>
            Set password
          </Button>
        </>
      }
    >
      <TextInput label="Temporary password" value={password} onChange={e => setPassword(e.target.value)} hint="At least 8 characters" autoComplete="new-password" />
    </Dialog>
  );
};
