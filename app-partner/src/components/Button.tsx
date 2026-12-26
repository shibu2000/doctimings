import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const PALETTE: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: Colors.primary, fg: Colors.textInverse, border: Colors.primary },
  secondary: { bg: Colors.surface, fg: Colors.primary, border: Colors.borderDark },
  ghost: { bg: 'transparent', fg: Colors.primary, border: 'transparent' },
  destructive: { bg: Colors.errorLight, fg: Colors.errorText, border: Colors.errorLight },
};

const SMALL_HIT = { top: 4, bottom: 4, left: 4, right: 4 };

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const tone = PALETTE[variant];
  const small = size === 'sm';
  const inactive = disabled || loading;
  const iconSize = small ? 16 : 18;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        small ? styles.sm : styles.md,
        { backgroundColor: tone.bg, borderColor: tone.border },
        fullWidth && styles.full,
        disabled && !loading && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.75}
      hitSlop={small ? SMALL_HIT : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={tone.fg} />
      ) : (
        <>
          {Icon ? <Icon size={iconSize} color={tone.fg} /> : null}
          <Text style={[small ? styles.labelSm : styles.label, { color: tone.fg }]} numberOfLines={1}>
            {label}
          </Text>
          {IconRight ? <IconRight size={iconSize} color={tone.fg} /> : null}
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  md: { minHeight: TAP_TARGET, paddingHorizontal: Spacing.xl },
  sm: { minHeight: 40, paddingHorizontal: Spacing.md, gap: 6 },
  full: { alignSelf: 'stretch' },
  disabled: { opacity: 0.5 },
  label: { ...Typography.labelLg, flexShrink: 1 },
  labelSm: { ...Typography.labelMd, flexShrink: 1 },
});
