import type { ReactNode } from 'react';
import { useDirectory, type Directory } from '../../lib/directory';
import { LoadError, Loading } from '../ui/Layout';

export const WithDirectory = ({ children, pollMs }: { children: (directory: Directory) => ReactNode; pollMs?: number }) => {
  const { directory, error, refetch } = useDirectory(pollMs);
  if (directory) return <>{children(directory)}</>;
  if (error) return <LoadError error={error} onRetry={() => refetch()} />;
  return <Loading />;
};
