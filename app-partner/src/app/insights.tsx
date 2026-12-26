import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AlertCircle, BarChart3, Building2, CloudOff, Lock } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { Card, CardHeader, SectionLabel } from '../components/Card';
import { Chip } from '../components/Chip';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { Notice } from '../components/Notice';
import { InsightsUpsell } from '../components/LiveUpsell';
import { DailyChart, DoctorStatsList, KpiGrid } from '../components/Insights';
import { Colors, Spacing, Typography } from '../constants/theme';
import { usePartner } from '../store/PartnerContext';
import { useEstablishmentStats } from '../hooks/useEstablishmentStats';
import { isAnalyticsLocked, isPlanExpired } from '../utils/plan';
import { FREE_RANGE, isAllZero, METRICS, metricInfo, previousLabel, rangeLabel, STAT_RANGES } from '../utils/insights';
import { StatMetric, StatRange } from '../types';

export default function InsightsScreen() {
  const router = useRouter();
  const { currentEstablishment: place, isDoctor } = usePartner();
  const [days, setDays] = useState<StatRange>(FREE_RANGE);
  const [metric, setMetric] = useState<StatMetric>('views');
  const allowed = Boolean(place && !isDoctor && place.memberRole);
  const planLocked = isAnalyticsLocked(place);
  const { data, error, isPending, isFetching, isPlaceholderData, refetch } = useEstablishmentStats(place?.id ?? null, planLocked ? FREE_RANGE : days, allowed);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (!place || !allowed) {
    return (
      <Screen title="Insights">
        <EmptyState
          icon={Building2}
          title="Insights are for clinic teams"
          message="Owners and counter staff of a listed place can see how patients use its listing."
          secondaryLabel="Back"
          onSecondary={() => router.back()}
        />
      </Screen>
    );
  }

  const locked = data?.locked ?? planLocked;
  const range = locked ? FREE_RANGE : days;
  const expired = isPlanExpired(place);

  const renderBody = () => {
    if (isPending) return <LoadingState label="Loading insights…" />;
    if (!data) {
      return error?.offline ? (
        <EmptyState icon={CloudOff} title="You’re offline" message={error.message} actionLabel="Try again" onAction={onRefresh} actionLoading={isFetching} tone="error" />
      ) : (
        <EmptyState
          icon={AlertCircle}
          title="Couldn’t load insights"
          message={error?.message ?? 'Please try again in a moment.'}
          actionLabel="Try again"
          onAction={onRefresh}
          actionLoading={isFetching}
          tone="error"
        />
      );
    }

    const empty = isAllZero(data.totals) && (!data.previousTotals || isAllZero(data.previousTotals));

    return (
      <View style={[styles.stack, isPlaceholderData && styles.dimmed]}>
        {error ? <Notice tone="warning" icon={CloudOff} message="Couldn’t refresh. Showing the last numbers loaded; pull down to try again." /> : null}

        <KpiGrid days={data.days} totals={data.totals} previous={data.previousTotals} selected={locked ? undefined : metric} onSelect={locked ? undefined : setMetric} />

        {empty ? (
          <EmptyState
            icon={BarChart3}
            title="No patient activity yet"
            message="Numbers appear here as patients view your doctors on DocTimings, call, ask for directions or share your listing. Keeping timings up to date helps patients rely on you."
          />
        ) : null}

        {locked ? (
          <InsightsUpsell placeName={place.name} expired={expired} compact />
        ) : (
          <>
            {!empty ? (
              <Card>
                <CardHeader title={`Daily ${metricInfo(metric).label.toLowerCase()}`} icon={metricInfo(metric).icon} />
                <DailyChart daily={data.daily} metric={metric} />
                <Text style={styles.muted}>Tap a tile above to chart another number. Tap or drag across the bars to see a day.</Text>
              </Card>
            ) : null}

            <SectionLabel>By doctor · {rangeLabel(data.days).toLowerCase()}</SectionLabel>
            {data.doctors.length ? (
              <Card style={styles.listCard}>
                <DoctorStatsList doctors={data.doctors} />
              </Card>
            ) : (
              <Card>
                <Text style={styles.body}>No doctors are listed at {place.name} yet.</Text>
              </Card>
            )}
          </>
        )}

        <Card style={styles.legend}>
          <Text style={styles.legendTitle}>What these numbers mean</Text>
          {METRICS.map(m => (
            <View key={m.key} style={styles.legendRow}>
              <m.icon size={14} color={Colors.textSecondary} />
              <Text style={styles.legendText}>
                <Text style={styles.bold}>{m.label}</Text> · {m.meaning}
              </Text>
            </View>
          ))}
          <Text style={styles.muted}>
            Counts only. Patients stay anonymous, and these numbers never change where your listing appears in search.
          </Text>
        </Card>
      </View>
    );
  };

  return (
    <Screen title="Insights" subtitle={place.name} refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.ranges}>
        {STAT_RANGES.map(r => {
          const blocked = locked && r !== FREE_RANGE;
          return (
            <Chip
              key={r}
              label={`${r} days`}
              selected={range === r}
              disabled={blocked}
              onPress={() => setDays(r)}
              accessibilityLabel={blocked ? `${r} days, part of the Partner plan` : `Last ${r} days`}
            />
          );
        })}
      </View>
      <View style={styles.periodRow}>
        {locked ? <Lock size={14} color={Colors.textSecondary} /> : null}
        <Text style={styles.period}>
          {locked ? 'Free plan shows the last 7 days in total. 30 and 90 day history comes with the Partner plan.' : `${rangeLabel(range)}, changes shown ${previousLabel(range)}.`}
        </Text>
      </View>
      {renderBody()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.md },
  dimmed: { opacity: 0.6 },
  ranges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  periodRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: -Spacing.xs },
  period: { ...Typography.bodySm, flex: 1 },
  listCard: { paddingVertical: Spacing.xs },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  muted: { ...Typography.bodySm, color: Colors.textMuted },
  legend: { backgroundColor: Colors.surfaceContainerLow },
  legendTitle: { ...Typography.labelMd, color: Colors.textPrimary },
  legendRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  legendText: { ...Typography.bodySm, flex: 1 },
  bold: { fontWeight: '600', color: Colors.textPrimary },
});
