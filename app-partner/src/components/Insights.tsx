import React, { useMemo, useState } from 'react';
import { AccessibilityActionEvent, GestureResponderEvent, LayoutChangeEvent, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { DailyStat, DoctorStat, StatMetric, StatRange, StatTotals } from '../types';
import { formatDayLabel } from '../utils/date';
import { Change, changeBetween, countWithUnit, formatCount, formatShortDate, formatWeekday, METRICS, metricInfo, previousLabel } from '../utils/insights';

const CHANGE_TONE: Record<Change['direction'], { color: string; icon: typeof Minus }> = {
  up: { color: Colors.successText, icon: TrendingUp },
  down: { color: Colors.errorText, icon: TrendingDown },
  flat: { color: Colors.textSecondary, icon: Minus },
};

export const ChangeLabel: React.FC<{ change: Change; suffix?: string }> = ({ change, suffix }) => {
  const tone = CHANGE_TONE[change.direction];
  return (
    <View style={styles.change}>
      <tone.icon size={14} color={tone.color} />
      <Text style={[styles.changeText, { color: tone.color }]}>{change.label}</Text>
      {suffix ? (
        <Text style={styles.changeSuffix} numberOfLines={1}>
          {suffix}
        </Text>
      ) : null}
    </View>
  );
};

interface KpiGridProps {
  days: StatRange;
  totals: StatTotals;
  previous: StatTotals | null;
  selected?: StatMetric;
  onSelect?: (metric: StatMetric) => void;
}

export const KpiGrid: React.FC<KpiGridProps> = ({ days, totals, previous, selected, onSelect }) => (
  <View style={styles.grid}>
    {METRICS.map(m => {
      const change = previous ? changeBetween(totals[m.key], previous[m.key]) : null;
      const on = selected === m.key;
      const spoken = `${m.label}: ${formatCount(totals[m.key])}${change ? `, ${change.spoken} ${previousLabel(days)}` : ''}`;
      const body = (
        <>
          <View style={styles.tileHead}>
            <m.icon size={16} color={on ? Colors.primary : Colors.textSecondary} />
            <Text style={styles.tileLabel}>{m.label}</Text>
          </View>
          <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatCount(totals[m.key])}
          </Text>
          {change ? <ChangeLabel change={change} /> : null}
        </>
      );
      return onSelect ? (
        <TouchableOpacity
          key={m.key}
          style={[styles.tile, on && styles.tileOn]}
          onPress={() => onSelect(m.key)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={spoken}
          accessibilityHint="Shows this number in the daily chart"
          accessibilityState={{ selected: on }}
        >
          {body}
        </TouchableOpacity>
      ) : (
        <View key={m.key} style={styles.tile} accessible accessibilityLabel={spoken}>
          {body}
        </View>
      );
    })}
  </View>
);

interface DailyChartProps {
  daily: DailyStat[];
  metric: StatMetric;
  height?: number;
}

export const DailyChart: React.FC<DailyChartProps> = ({ daily, metric, height = 140 }) => {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const info = metricInfo(metric);
  const values = daily.map(d => d[metric]);
  const max = Math.max(0, ...values);
  const total = values.reduce((sum, v) => sum + v, 0);
  const peakIndex = max > 0 ? values.indexOf(max) : -1;
  const gap = daily.length <= 7 ? Spacing.sm : daily.length <= 30 ? 2 : 1;
  const active = selected !== null && selected < daily.length ? selected : null;

  const summary = useMemo(() => {
    if (!daily.length) return '';
    const average = total / daily.length;
    const parts = [
      `Daily ${info.label.toLowerCase()} for the last ${daily.length} days.`,
      `Total ${countWithUnit(total, metric)}.`,
      peakIndex >= 0 ? `Busiest day ${formatDayLabel(daily[peakIndex].date)} with ${countWithUnit(max, metric)}.` : 'No activity yet.',
      `Average ${average < 10 ? average.toFixed(1) : Math.round(average)} a day.`,
    ];
    if (daily.length <= 7) parts.push(daily.map(d => `${formatWeekday(d.date)} ${d[metric]}`).join(', '));
    return parts.join(' ');
  }, [daily, metric, info.label, total, peakIndex, max]);

  const caption =
    active !== null
      ? `${formatDayLabel(daily[active].date)} · ${countWithUnit(values[active], metric)}`
      : peakIndex >= 0
        ? `Busiest: ${formatDayLabel(daily[peakIndex].date)} · ${countWithUnit(max, metric)}`
        : `No ${info.unit[1]} in this period yet`;

  const pick = (e: GestureResponderEvent) => {
    if (!width || !daily.length) return;
    const index = Math.floor((e.nativeEvent.locationX / width) * daily.length);
    setSelected(Math.min(daily.length - 1, Math.max(0, index)));
  };

  const step = (e: AccessibilityActionEvent) => {
    const current = active ?? daily.length - 1;
    const next = e.nativeEvent.actionName === 'increment' ? current + 1 : current - 1;
    setSelected(Math.min(daily.length - 1, Math.max(0, next)));
  };

  const labels =
    daily.length <= 7
      ? daily.map(d => formatWeekday(d.date))
      : daily.length
        ? [formatShortDate(daily[0].date), formatShortDate(daily[Math.floor((daily.length - 1) / 2)].date), formatShortDate(daily[daily.length - 1].date)]
        : [];

  return (
    <View style={styles.chart}>
      <View style={styles.chartTop}>
        <Text style={styles.caption} numberOfLines={1}>
          {caption}
        </Text>
        {max > 0 ? <Text style={styles.peak}>Peak {formatCount(max)}</Text> : null}
      </View>
      <View
        style={[styles.plot, { height }]}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={summary}
        accessibilityValue={{ text: caption }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={step}
      >
        <View style={styles.baseline} pointerEvents="none" />
        {values.map((v, i) => (
          <View key={daily[i].date} style={[styles.slot, { marginHorizontal: gap / 2 }]} pointerEvents="none">
            <View
              style={[
                styles.bar,
                { height: max > 0 && v > 0 ? Math.max(3, (v / max) * (height - 4)) : 2 },
                v === 0 && styles.barEmpty,
                i === active && styles.barActive,
                daily.length > 30 && styles.barThin,
              ]}
            />
          </View>
        ))}
      </View>
      <View style={[styles.axis, daily.length <= 7 ? styles.axisEven : styles.axisSpread]}>
        {labels.map((l, i) => (
          <Text key={`${l}-${i}`} style={[styles.axisText, daily.length <= 7 && styles.axisCell]} numberOfLines={1}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
};

export const DoctorStatsList: React.FC<{ doctors: DoctorStat[] }> = ({ doctors }) => {
  const top = Math.max(1, ...doctors.map(d => d.views));
  return (
    <View>
      {doctors.map((d, i) => (
        <View
          key={d.doctorId}
          style={[styles.doctor, i > 0 && styles.doctorDivider]}
          accessible
          accessibilityLabel={`${d.fullName}: ${countWithUnit(d.views, 'views')}, ${countWithUnit(d.calls, 'calls')}, ${countWithUnit(d.directions, 'directions')}, ${countWithUnit(d.shares, 'shares')}`}
        >
          <View style={styles.doctorTop}>
            <Text style={styles.doctorName} numberOfLines={1}>
              {d.fullName}
            </Text>
            <Text style={styles.doctorViews}>{formatCount(d.views)}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(d.views / top) * 100}%` }]} />
          </View>
          <Text style={styles.doctorMeta}>
            {formatCount(d.calls)} calls · {formatCount(d.directions)} directions · {formatCount(d.shares)} shares
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  change: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  changeText: { ...Typography.labelMd },
  changeSuffix: { ...Typography.bodySm, color: Colors.textSecondary, flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 96,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  tileOn: { borderColor: Colors.primary, backgroundColor: Colors.primaryMuted },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileLabel: { ...Typography.labelMd, color: Colors.textSecondary },
  tileValue: { fontSize: 26, lineHeight: 32, fontWeight: '700', color: Colors.textPrimary },
  chart: { gap: Spacing.sm },
  chartTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  caption: { ...Typography.labelMd, color: Colors.textPrimary, flex: 1 },
  peak: { ...Typography.bodySm, color: Colors.textMuted },
  plot: { flexDirection: 'row', alignItems: 'flex-end' },
  baseline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: Colors.border },
  slot: { flex: 1, justifyContent: 'flex-end', height: '100%' },
  bar: { backgroundColor: Colors.primary, borderTopLeftRadius: Radius.xs, borderTopRightRadius: Radius.xs },
  barThin: { borderTopLeftRadius: 1, borderTopRightRadius: 1 },
  barEmpty: { backgroundColor: Colors.surfaceContainerHigh },
  barActive: { backgroundColor: Colors.warning },
  axis: { flexDirection: 'row' },
  axisEven: { justifyContent: 'space-around' },
  axisSpread: { justifyContent: 'space-between' },
  axisText: { ...Typography.labelSm, color: Colors.textMuted },
  axisCell: { flex: 1, textAlign: 'center' },
  doctor: { paddingVertical: Spacing.md, gap: 6 },
  doctorDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  doctorTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  doctorName: { ...Typography.labelLg, color: Colors.textPrimary, flex: 1 },
  doctorViews: { ...Typography.h4 },
  track: { height: 6, borderRadius: Radius.full, backgroundColor: Colors.surfaceContainer, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.full, backgroundColor: Colors.primary },
  doctorMeta: { ...Typography.bodySm },
});
