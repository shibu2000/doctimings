import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

export const BrandMark: React.FC<{ caption?: string }> = ({ caption = 'Partner' }) => (
  <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={`DocTimings ${caption}`}>
    <View style={styles.tile}>
      <Clock size={30} color={Colors.textInverse} strokeWidth={2.25} />
    </View>
    <Text style={styles.name}>DocTimings</Text>
    <View style={styles.tag}>
      <Text style={styles.tagText}>{caption.toUpperCase()}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: Spacing.sm },
  tile: { width: 64, height: 64, borderRadius: Radius.xl, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  name: { ...Typography.h1, color: Colors.primaryDark, fontWeight: '800' },
  tag: { backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.full },
  tagText: { ...Typography.labelSm, color: Colors.primaryDark, letterSpacing: 1 },
});
