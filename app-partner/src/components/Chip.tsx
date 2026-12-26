import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

const HIT = { top: 4, bottom: 4, left: 2, right: 2 };

export const Chip: React.FC<ChipProps> = ({ label, selected = false, onPress, disabled = false, accessibilityLabel }) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.on, disabled && styles.disabled]}
    onPress={onPress}
    disabled={disabled}
    hitSlop={HIT}
    activeOpacity={0.75}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={{ selected, disabled }}
  >
    <Text style={[styles.text, selected && styles.textOn]} numberOfLines={1}>
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  on: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  disabled: { opacity: 0.45 },
  text: { ...Typography.labelMd, color: Colors.textPrimary },
  textOn: { color: Colors.textInverse },
});
