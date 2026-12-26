import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export const Card: React.FC<CardProps> = ({ children, style, onPress, accessibilityLabel, accessibilityHint }) =>
  onPress ? (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    >
      {children}
    </TouchableOpacity>
  ) : (
    <View style={[styles.card, style]} accessibilityLabel={accessibilityLabel}>
      {children}
    </View>
  );

interface CardHeaderProps {
  title: string;
  icon?: LucideIcon;
  iconColor?: string;
  action?: React.ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ title, icon: Icon, iconColor = Colors.primary, action }) => (
  <View style={styles.header}>
    <View style={styles.headerTitle}>
      {Icon ? <Icon size={18} color={iconColor} /> : null}
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
    </View>
    {action}
  </View>
);

export const SectionLabel: React.FC<{ children: React.ReactNode; action?: React.ReactNode }> = ({ children, action }) => (
  <View style={styles.section}>
    <Text style={styles.sectionText} accessibilityRole="header">
      {children}
    </Text>
    {action}
  </View>
);

export const Divider: React.FC<{ inset?: number }> = ({ inset = 0 }) => <View style={[styles.divider, { marginLeft: inset }]} />;

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, minHeight: 28 },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 },
  title: { ...Typography.h4, flexShrink: 1 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, marginTop: Spacing.sm, minHeight: 24 },
  sectionText: { ...Typography.labelSm, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, flexShrink: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border },
});
