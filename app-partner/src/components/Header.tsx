import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Colors, Spacing, TAP_TARGET, Typography } from '../constants/theme';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  large?: boolean;
  children?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, showBack = false, onBack, rightAction, large = false, children }) => {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {showBack ? (
          <TouchableOpacity style={styles.back} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Go back">
            <ArrowLeft size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
        ) : null}
        <View style={styles.titles}>
          <Text style={large ? styles.titleLarge : styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightAction ? <View style={styles.right}>{rightAction}</View> : null}
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: TAP_TARGET, gap: Spacing.xs },
  back: { width: TAP_TARGET, height: TAP_TARGET, marginLeft: -Spacing.md, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1 },
  title: { ...Typography.h3 },
  titleLarge: { ...Typography.h2 },
  subtitle: { ...Typography.bodySm, marginTop: 1 },
  right: { flexDirection: 'row', alignItems: 'center', marginLeft: Spacing.sm },
});
