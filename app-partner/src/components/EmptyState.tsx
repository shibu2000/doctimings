import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { Button } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionLoading?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  tone?: 'neutral' | 'error';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  actionLoading = false,
  secondaryLabel,
  onSecondary,
  tone = 'neutral',
}) => (
  <View style={styles.box} accessibilityRole={tone === 'error' ? 'alert' : undefined}>
    <View style={[styles.icon, tone === 'error' && styles.iconError]}>
      <Icon size={28} color={tone === 'error' ? Colors.errorText : Colors.primary} />
    </View>
    <Text style={styles.title} accessibilityRole="header">
      {title}
    </Text>
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} loading={actionLoading} style={styles.action} /> : null}
    {secondaryLabel && onSecondary ? <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" /> : null}
  </View>
);

const styles = StyleSheet.create({
  box: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  icon: { width: 56, height: 56, borderRadius: Radius.full, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  iconError: { backgroundColor: Colors.errorLight },
  title: { ...Typography.h4, textAlign: 'center' },
  message: { ...Typography.bodyMd, color: Colors.textSecondary, textAlign: 'center' },
  action: { marginTop: Spacing.sm },
});
