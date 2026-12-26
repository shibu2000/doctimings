import React, { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, CheckCircle2, Clock, Lock, Stethoscope } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { Card, SectionLabel } from '../components/Card';
import { Button } from '../components/Button';
import { Notice } from '../components/Notice';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { Colors, Spacing, Typography } from '../constants/theme';
import { usePartner } from '../store/PartnerContext';
import { useRefresh } from '../hooks/useRefresh';
import { api, ApiResult } from '../services/api';
import { daysSince, formatLastChecked } from '../utils/date';
import { doctorSlots, STALE_AFTER_DAYS, weeklySummary } from '../utils/schedule';

const isStale = (timestamp?: string) => (daysSince(timestamp) ?? STALE_AFTER_DAYS) >= STALE_AFTER_DAYS;

export default function CheckDetailsScreen() {
  const router = useRouter();
  const { currentEstablishment: place, rosterDoctors, schedules, isDoctor, isRosterReady, refreshAll, refreshDoctors } = usePartner();
  const [busy, setBusy] = useState<string | null>(null);
  const [locked, setLocked] = useState<Record<string, string>>({});
  const { refreshing, onRefresh } = useRefresh(useCallback(() => refreshAll(), [refreshAll]));

  const doctors = useMemo(
    () => [...rosterDoctors].sort((a, b) => new Date(a.updatedAt ?? 0).getTime() - new Date(b.updatedAt ?? 0).getTime() || a.fullName.localeCompare(b.fullName)),
    [rosterDoctors]
  );

  if (!place) {
    return (
      <Screen title="Check your details">
        <EmptyState icon={Building2} title="No establishment linked" message="There is nothing to check yet." />
      </Screen>
    );
  }

  const confirm = async (key: string, call: () => Promise<ApiResult<unknown>>, after: () => Promise<void>) => {
    setBusy(key);
    const res = await call();
    if (res.success) await after();
    else if (res.status === 403) setLocked(l => ({ ...l, [key]: res.error?.message || 'You cannot confirm this.' }));
    else Alert.alert('Not saved', res.error?.message || 'Please try again.');
    setBusy(null);
  };

  const staleCount = doctors.filter(d => isStale(d.updatedAt)).length + (!isDoctor && isStale(place.updatedAt) ? 1 : 0);

  const confirmButton = (key: string, label: string, onPress: () => void) =>
    locked[key] ? (
      <Notice tone="info" icon={Lock} message={locked[key]} />
    ) : (
      <Button
        label="Details are correct"
        icon={CheckCircle2}
        onPress={onPress}
        loading={busy === key}
        disabled={busy !== null && busy !== key}
        fullWidth
        accessibilityLabel={`Confirm details for ${label} are correct`}
      />
    );

  return (
    <Screen title="Check your details" subtitle={place.name} refreshing={refreshing} onRefresh={onRefresh}>
      <Notice
        tone={staleCount ? 'warning' : 'success'}
        icon={staleCount ? Clock : CheckCircle2}
        message={
          staleCount
            ? `${staleCount} ${staleCount === 1 ? 'item has' : 'items have'} not been checked in ${STALE_AFTER_DAYS}+ days. Patients trust timings that are kept up to date.`
            : 'Everything here was checked recently. Thank you for keeping patients informed.'
        }
      />

      {!isDoctor ? (
        <Card>
          <View style={styles.cardHeader}>
            <Building2 size={18} color={Colors.primary} />
            <Text style={[styles.cardTitle, styles.flex]}>{place.name}</Text>
            {isStale(place.updatedAt) ? <StatusBadge status="scheduled_today" label="Needs check" /> : null}
          </View>
          {place.address ? <Text style={styles.body}>{place.address}</Text> : null}
          {place.phone ? <Text style={styles.body}>Phone: {place.phone}</Text> : null}
          <Text style={styles.muted}>{formatLastChecked(place.updatedAt)}</Text>
          {confirmButton(`est-${place.id}`, place.name, () => confirm(`est-${place.id}`, () => api.confirmEstablishment(place.id), refreshAll))}
          <Button label="Something wrong? Edit details" variant="ghost" size="sm" onPress={() => router.push('/(tabs)/establishment')} />
        </Card>
      ) : null}

      <SectionLabel>{isDoctor ? 'Your profile' : `Doctors (${doctors.length})`}</SectionLabel>

      {!isRosterReady ? (
        <LoadingState />
      ) : doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} title="No doctors to check" message="Add doctors from the Doctors tab first." />
      ) : (
        doctors.map(d => {
          const timings = weeklySummary(doctorSlots(schedules, d.id, place.id));
          const key = `doc-${d.id}`;
          return (
            <Card key={d.id}>
              <View style={styles.cardHeader}>
                <View style={styles.flex}>
                  <Text style={styles.cardTitle}>{d.fullName}</Text>
                  <Text style={styles.specialty}>{d.specialty}</Text>
                </View>
                {isStale(d.updatedAt) ? <StatusBadge status="scheduled_today" label="Needs check" /> : null}
              </View>
              {timings.length ? (
                timings.map(t => (
                  <Text key={t} style={styles.body}>
                    {t}
                  </Text>
                ))
              ) : (
                <Text style={styles.missing}>No weekly timing added</Text>
              )}
              <Text style={styles.muted}>{formatLastChecked(d.updatedAt)}</Text>
              {confirmButton(key, d.fullName, () => confirm(key, () => api.confirmDoctor(d.id), refreshDoctors))}
              <Button label="Timing changed? Edit weekly timing" variant="ghost" size="sm" onPress={() => router.push(`/doctor/schedule/${d.id}`)} />
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.xs },
  cardTitle: { ...Typography.h4 },
  specialty: { ...Typography.labelMd, color: Colors.primary },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  missing: { ...Typography.bodyMd, color: Colors.textMuted, fontStyle: 'italic' },
  muted: { ...Typography.bodySm, color: Colors.textMuted },
});
