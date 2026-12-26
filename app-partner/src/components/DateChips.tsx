import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { addDaysIso, todayInIndia } from '../utils/date';

interface DateChipsProps {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  days?: number;
  isDisabled?: (iso: string) => boolean;
}

const describe = (iso: string, offset: number) => {
  const date = new Date(`${iso}T00:00:00Z`);
  const weekday = date.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
  const day = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return { top: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : weekday, bottom: day };
};

export const DateChips: React.FC<DateChipsProps> = ({ label, value, onChange, days = 60, isDisabled }) => {
  const options = useMemo(() => {
    const today = todayInIndia();
    return Array.from({ length: days }, (_, i) => ({ iso: addDaysIso(today, i), ...describe(addDaysIso(today, i), i) }));
  }, [days]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {options.map(o => {
          const on = o.iso === value;
          const disabled = isDisabled?.(o.iso) ?? false;
          return (
            <TouchableOpacity
              key={o.iso}
              style={[styles.chip, on && styles.chipOn, disabled && styles.chipDisabled]}
              onPress={() => onChange(o.iso)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled }}
              accessibilityLabel={`${o.top} ${o.bottom}`}
            >
              <Text style={[styles.top, on && styles.textOn]}>{o.top}</Text>
              <Text style={[styles.bottom, on && styles.textOn]}>{o.bottom}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { ...Typography.labelMd, color: Colors.textPrimary },
  row: { gap: Spacing.xs, paddingVertical: 2 },
  chip: {
    minWidth: 72,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipDisabled: { opacity: 0.4 },
  top: { ...Typography.labelMd, color: Colors.textPrimary },
  bottom: { ...Typography.bodySm },
  textOn: { color: Colors.textInverse },
});
