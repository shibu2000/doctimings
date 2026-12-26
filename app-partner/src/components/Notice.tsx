import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { AlertCircle, CheckCircle2, ChevronRight, Info, TriangleAlert, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

export type NoticeTone = 'info' | 'warning' | 'error' | 'success';

interface NoticeProps {
  message: string;
  title?: string;
  tone?: NoticeTone;
  icon?: LucideIcon;
  onPress?: () => void;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

const TONES: Record<NoticeTone, { bg: string; fg: string; icon: LucideIcon }> = {
  info: { bg: Colors.primaryMuted, fg: Colors.primaryDark, icon: Info },
  warning: { bg: Colors.warningLight, fg: Colors.warningText, icon: TriangleAlert },
  error: { bg: Colors.errorLight, fg: Colors.errorText, icon: AlertCircle },
  success: { bg: Colors.successLight, fg: Colors.successText, icon: CheckCircle2 },
};

export const Notice: React.FC<NoticeProps> = ({ message, title, tone = 'info', icon, onPress, onDismiss, style }) => {
  const t = TONES[tone];
  const Icon = icon ?? t.icon;
  const content = (
    <>
      <Icon size={18} color={t.fg} />
      <View style={styles.text}>
        {title ? <Text style={[styles.title, { color: t.fg }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: t.fg }]}>{message}</Text>
      </View>
      {onPress ? <ChevronRight size={18} color={t.fg} /> : null}
      {onDismiss ? (
        <TouchableOpacity onPress={onDismiss} hitSlop={14} accessibilityRole="button" accessibilityLabel="Dismiss message">
          <X size={16} color={t.fg} />
        </TouchableOpacity>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.box, styles.pressable, { backgroundColor: t.bg }, style]}
        onPress={onPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={[title, message].filter(Boolean).join('. ')}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={[styles.box, { backgroundColor: t.bg }, style]}
      accessibilityRole={tone === 'error' || tone === 'warning' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'error' ? 'polite' : undefined}
    >
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, borderRadius: Radius.lg, padding: Spacing.md },
  pressable: { alignItems: 'center', minHeight: 56 },
  text: { flex: 1, gap: 2 },
  title: { ...Typography.labelLg },
  message: { ...Typography.bodyMd },
});
