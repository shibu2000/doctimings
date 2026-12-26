import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

interface MenuRowProps {
  title: string;
  description?: string;
  icon: LucideIcon;
  onPress: () => void;
  badge?: string;
  external?: LucideIcon;
}

export const MenuRow: React.FC<MenuRowProps> = ({ title, description, icon: Icon, onPress, badge, external: Trailing = ChevronRight }) => (
  <TouchableOpacity
    style={styles.row}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={[title, badge, description].filter(Boolean).join('. ')}
  >
    <View style={styles.icon}>
      <Icon size={18} color={Colors.primary} />
    </View>
    <View style={styles.text}>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
    {badge ? (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    ) : null}
    <Trailing size={18} color={Colors.textMuted} />
  </TouchableOpacity>
);

export const MenuGroup: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.group}>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <View style={styles.divider} /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  group: { backgroundColor: Colors.surface, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, minHeight: 64 },
  icon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  title: { ...Typography.labelLg, color: Colors.textPrimary },
  description: { ...Typography.bodySm },
  badge: { backgroundColor: Colors.warningLight, paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radius.full },
  badgeText: { ...Typography.labelSm, color: Colors.warningText },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginLeft: Spacing.lg + 36 + Spacing.md },
});
