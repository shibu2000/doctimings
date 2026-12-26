import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BarChart3, ChevronRight, Lock } from 'lucide-react-native';
import { Colors, Spacing, Typography } from '../constants/theme';
import { useEstablishmentStats } from '../hooks/useEstablishmentStats';
import { changeBetween, FREE_RANGE, formatCount, isAllZero, METRICS } from '../utils/insights';
import { Card } from './Card';
import { ChangeLabel } from './Insights';

export const WeekInsightsCard: React.FC<{ establishmentId: string }> = ({ establishmentId }) => {
  const router = useRouter();
  const { data, isPending } = useEstablishmentStats(establishmentId, FREE_RANGE);
  const zero = data ? isAllZero(data.totals) : false;
  const viewsChange = data?.previousTotals && !zero ? changeBetween(data.totals.views, data.previousTotals.views) : null;

  const footer = !data
    ? isPending
      ? null
      : 'Couldn’t load this week’s numbers. Tap to open Insights.'
    : zero
      ? 'Numbers appear as patients view your listing.'
      : data.locked
        ? 'Trends and per-doctor numbers come with the Partner plan.'
        : null;

  const spoken = data
    ? `This week: ${METRICS.map(m => `${formatCount(data.totals[m.key])} ${m.label.toLowerCase()}`).join(', ')}. ${viewsChange ? `Views ${viewsChange.spoken} vs previous week.` : ''}`
    : 'This week';

  return (
    <Card onPress={() => router.push('/insights')} accessibilityLabel={spoken} accessibilityHint="Opens Insights">
      <View style={styles.head}>
        <BarChart3 size={18} color={Colors.primary} />
        <Text style={styles.title}>This week</Text>
        <Text style={styles.more}>Insights</Text>
        <ChevronRight size={18} color={Colors.primary} />
      </View>
      {isPending ? (
        <ActivityIndicator color={Colors.primary} style={styles.loading} />
      ) : data ? (
        <View style={styles.row}>
          {METRICS.map(m => (
            <View key={m.key} style={styles.stat}>
              <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                {formatCount(data.totals[m.key])}
              </Text>
              <Text style={styles.label} numberOfLines={1}>
                {m.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {viewsChange ? <ChangeLabel change={viewsChange} suffix="views vs previous week" /> : null}
      {footer ? (
        <View style={styles.footer}>
          {data?.locked && !zero ? <Lock size={12} color={Colors.textSecondary} /> : null}
          <Text style={styles.footerText}>{footer}</Text>
        </View>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { ...Typography.h4, flex: 1 },
  more: { ...Typography.labelMd, color: Colors.primary },
  loading: { paddingVertical: Spacing.md },
  row: { flexDirection: 'row', gap: Spacing.xs },
  stat: { flex: 1, alignItems: 'flex-start' },
  value: { ...Typography.h2 },
  label: { ...Typography.bodySm },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerText: { ...Typography.bodySm, flex: 1 },
});
