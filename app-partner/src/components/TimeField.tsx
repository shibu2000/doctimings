import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../constants/theme';
import { formatTime12, fromMinutes, isValidTime, toMinutes } from '../utils/date';
import { Button } from './Button';

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const split = (value: string) => {
  const minutes = isValidTime(value) ? toMinutes(value) : 17 * 60;
  const h24 = Math.floor(minutes / 60);
  return { hour: h24 % 12 === 0 ? 12 : h24 % 12, minute: minutes % 60, pm: h24 >= 12 };
};

const join = (hour: number, minute: number, pm: boolean) => fromMinutes(((hour % 12) + (pm ? 12 : 0)) * 60 + minute);

export const TimeField: React.FC<TimeFieldProps> = ({ label, value, onChange, placeholder = 'Select time' }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(split(value));

  const show = () => {
    setDraft(split(value));
    setOpen(true);
  };

  const confirm = () => {
    onChange(join(draft.hour, draft.minute, draft.pm));
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.field} onPress={show} accessibilityRole="button" accessibilityLabel={`${label}: ${value ? formatTime12(value) : placeholder}`}>
        <Clock size={16} color={value ? Colors.primary : Colors.textMuted} />
        <Text style={[styles.value, !value && styles.placeholder]}>{value ? formatTime12(value) : placeholder}</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} accessibilityViewIsModal>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              {label}
            </Text>
            <Text style={styles.preview}>{formatTime12(join(draft.hour, draft.minute, draft.pm))}</Text>

            <Text style={styles.group}>Hour</Text>
            <View style={styles.grid}>
              {HOURS.map(h => (
                <TouchableOpacity
                  key={h}
                  style={[styles.cell, draft.hour === h && styles.cellOn]}
                  onPress={() => setDraft(d => ({ ...d, hour: h }))}
                  accessibilityRole="button"
                  accessibilityLabel={`${h} o'clock`}
                  accessibilityState={{ selected: draft.hour === h }}
                >
                  <Text style={[styles.cellText, draft.hour === h && styles.cellTextOn]}>{h}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.group}>Minute</Text>
            <View style={styles.grid}>
              {MINUTES.map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.cell, draft.minute === m && styles.cellOn]}
                  onPress={() => setDraft(d => ({ ...d, minute: m }))}
                  accessibilityRole="button"
                  accessibilityLabel={`${m} minutes`}
                  accessibilityState={{ selected: draft.minute === m }}
                >
                  <Text style={[styles.cellText, draft.minute === m && styles.cellTextOn]}>{String(m).padStart(2, '0')}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.meridiem}>
              {(['AM', 'PM'] as const).map(p => {
                const on = draft.pm === (p === 'PM');
                return (
                  <TouchableOpacity
                    key={p}
                    style={[styles.meridiemBtn, on && styles.cellOn]}
                    onPress={() => setDraft(d => ({ ...d, pm: p === 'PM' }))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[styles.cellText, on && styles.cellTextOn]}>{p}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.actions}>
              <Button label="Cancel" variant="secondary" onPress={() => setOpen(false)} style={styles.flex} />
              <Button label="Set time" onPress={confirm} style={styles.flex} accessibilityLabel={`Set ${formatTime12(join(draft.hour, draft.minute, draft.pm))}`} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 6 },
  label: { ...Typography.labelMd, color: Colors.textPrimary },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: TAP_TARGET,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  value: { ...Typography.bodyLg, fontWeight: '600' },
  placeholder: { color: Colors.textMuted, fontWeight: '400' },
  overlay: { flex: 1, backgroundColor: Colors.backdrop, justifyContent: 'center', padding: Spacing.xl },
  sheet: { backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.sm },
  sheetTitle: { ...Typography.h4 },
  preview: { ...Typography.h1, color: Colors.primary, textAlign: 'center', marginVertical: Spacing.xs },
  group: { ...Typography.labelSm, color: Colors.textSecondary, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  cell: {
    width: '15%',
    flexGrow: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceVariant,
  },
  cellOn: { backgroundColor: Colors.primary },
  cellText: { ...Typography.labelLg, color: Colors.textPrimary },
  cellTextOn: { color: Colors.textInverse },
  meridiem: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  meridiemBtn: { flex: 1, minHeight: TAP_TARGET, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md, backgroundColor: Colors.surfaceVariant },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  flex: { flex: 1 },
});
