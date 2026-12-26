import { useCallback, useState } from 'react';

export const useRefresh = (task: () => Promise<unknown>) => {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await task();
    } finally {
      setRefreshing(false);
    }
  }, [task]);
  return { refreshing, onRefresh };
};
