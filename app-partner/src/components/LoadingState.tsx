import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing, Typography } from '../constants/theme';

export const LoadingState: React.FC<{ label?: string; fill?: boolean }> = ({ label, fill = false }) => (
  <View style={[styles.box, fill && styles.fill]} accessibilityRole="progressbar" accessibilityLabel={label ?? 'Loading'}>
    <ActivityIndicator size="large" color={Colors.primary} />
    {label ? <Text style={styles.label}>{label}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxxl },
  fill: { flex: 1 },
  label: { ...Typography.bodyMd, color: Colors.textSecondary },
});
