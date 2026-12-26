import { useMemo } from 'react';
import { ThemeColors } from '../constants/theme';
import { useApp } from '../store/AppContext';

export const useThemedStyles = <T>(factory: (theme: ThemeColors) => T): T => {
  const { theme } = useApp();
  return useMemo(() => factory(theme), [factory, theme]);
};
