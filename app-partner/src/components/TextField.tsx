import React, { useState } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../constants/theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  icon?: LucideIcon;
  hint?: string;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
  ref?: React.Ref<TextInput>;
}

export const TextField: React.FC<TextFieldProps> = ({ label, icon: Icon, hint, error, containerStyle, secureTextEntry, multiline, ref, ...input }) => {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const secret = Boolean(secureTextEntry);

  return (
    <View style={[styles.wrap, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, multiline && styles.fieldMultiline, focused && styles.focused, Boolean(error) && styles.invalid]}>
        {Icon ? <Icon size={18} color={focused ? Colors.primary : Colors.textSecondary} style={multiline ? styles.iconTop : undefined} /> : null}
        <TextInput
          ref={ref}
          style={[styles.input, multiline && styles.inputMultiline]}
          placeholderTextColor={Colors.textMuted}
          secureTextEntry={secret && !revealed}
          multiline={multiline}
          accessibilityLabel={label}
          accessibilityHint={error || hint || undefined}
          {...input}
          onFocus={e => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            input.onBlur?.(e);
          }}
        />
        {secret ? (
          <TouchableOpacity
            style={styles.reveal}
            onPress={() => setRevealed(v => !v)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? <EyeOff size={18} color={Colors.textSecondary} /> : <Eye size={18} color={Colors.textSecondary} />}
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 6 },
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
  fieldMultiline: { alignItems: 'flex-start', paddingVertical: Spacing.sm },
  focused: { borderColor: Colors.primary, backgroundColor: Colors.surface },
  invalid: { borderColor: Colors.error },
  iconTop: { marginTop: 2 },
  input: { flex: 1, ...Typography.bodyLg, color: Colors.textPrimary, minHeight: TAP_TARGET - 2, paddingVertical: 0 },
  inputMultiline: { minHeight: 80, textAlignVertical: 'top', paddingTop: 2 },
  reveal: { width: TAP_TARGET, height: TAP_TARGET, marginRight: -Spacing.md, alignItems: 'center', justifyContent: 'center' },
  hint: { ...Typography.bodySm, color: Colors.textSecondary },
  error: { ...Typography.bodySm, color: Colors.errorText },
});
