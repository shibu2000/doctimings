import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, CalendarOff, Check, ChevronDown, CloudOff, DoorOpen, Plus, Radio, Stethoscope, Undo2, Users } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/Card';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Sheet } from '../../components/Sheet';
import { EmptyState } from '../../components/EmptyState';
import { LiveControls } from '../../components/LiveControls';
import { LiveUpsell } from '../../components/LiveUpsell';
import { WeekInsightsCard } from '../../components/WeekInsightsCard';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../../constants/theme';
import { api } from '../../services/api';
import { useAuth } from '../../store/AuthContext';
import { usePartner } from '../../store/PartnerContext';
import { useRefresh } from '../../hooks/useRefresh';
import { STATS_QUERY } from '../../hooks/useEstablishmentStats';
import { TemporaryOverride } from '../../types';
import { addDaysIso, dayNameOf, formatDayLabel, formatRange, todayInIndia } from '../../utils/date';

interface TodaySession {
  key: string;
  doctorId: string;
  doctorName: string;
  start: string;
  end: string;
  status: 'scheduled' | 'away' | 'changed' | 'extra';
  override?: TemporaryOverride;
}

const firstName = (name?: string) => name?.replace(/^dr\.?\s*/i, '').split(' ')[0] ?? '';

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    currentEstablishment,
    establishments,
    rosterDoctors,
    schedules,
    overrides,
    isDoctor,
    canManagePeople,
    setEstablishment,
    refreshOverrides,
    refreshAll,
    liveSittings,
    isLiveReady,
    isLiveStale,
  } = usePartner();
  const [switching, setSwitching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const { refreshing, onRefresh } = useRefresh(
    useCallback(() => Promise.all([refreshAll(), queryClient.invalidateQueries({ queryKey: [STATS_QUERY] })]), [refreshAll, queryClient])
  );

  const today = todayInIndia();
  const dayName = dayNameOf(today);
  const names = useMemo(() => new Map(rosterDoctors.map(d => [d.id, d.fullName])), [rosterDoctors]);

  const sessions = useMemo<TodaySession[]>(() => {
    const todays = overrides.filter(o => o.establishmentId === currentEstablishment?.id && o.overrideDate === today);
    const list: TodaySession[] = [];
    const shownChanges = new Set<string>();
    for (const s of schedules.filter(x => x.isActive && x.dayOfWeek === dayName)) {
      const own = todays.filter(o => o.doctorId === s.doctorId);
      const away = own.find(o => o.overrideType === 'unavailable');
      const changed = own.find(o => o.overrideType === 'changed' && o.startTime && o.endTime);
      const base = { doctorId: s.doctorId, doctorName: names.get(s.doctorId) ?? s.doctorName ?? 'Doctor' };
      if (away) list.push({ ...base, key: `${s.id}-away`, start: s.startTime, end: s.endTime, status: 'away', override: away });
      else if (changed) {
        if (shownChanges.has(changed.id)) continue;
        shownChanges.add(changed.id);
        list.push({ ...base, key: `${s.id}-changed`, start: changed.startTime!, end: changed.endTime!, status: 'changed', override: changed });
      } else list.push({ ...base, key: s.id, start: s.startTime, end: s.endTime, status: 'scheduled' });
    }
    for (const o of todays.filter(x => x.overrideType === 'additional' && x.startTime && x.endTime)) {
      list.push({ key: o.id, doctorId: o.doctorId, doctorName: names.get(o.doctorId) ?? o.doctorName ?? 'Doctor', start: o.startTime!, end: o.endTime!, status: 'extra', override: o });
    }
    return list.sort((a, b) => a.start.localeCompare(b.start));
  }, [schedules, overrides, names, dayName, today, currentEstablishment?.id]);

  const upcoming = useMemo(
    () => overrides.filter(o => o.overrideDate > today && o.overrideDate <= addDaysIso(today, 7)).sort((a, b) => a.overrideDate.localeCompare(b.overrideDate)),
    [overrides, today]
  );

  const markAway = (session: TodaySession) =>
    Alert.alert(`${session.doctorName} not available today?`, 'Patients will see that this session is cancelled.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark not available',
        style: 'destructive',
        onPress: async () => {
          if (!currentEstablishment) return;
          setBusy(session.key);
          const res = await api.createOverride({
            doctorId: session.doctorId,
            establishmentId: currentEstablishment.id,
            date: today,
            overrideType: 'unavailable',
            publicReason: 'Not available today',
          });
          setBusy(null);
          if (!res.success) Alert.alert('Not saved', res.error?.message || 'Please try again.');
          refreshOverrides();
        },
      },
    ]);

  const undo = async (key: string, override: TemporaryOverride) => {
    setBusy(key);
    const res = await api.deleteOverride(override.id);
    setBusy(null);
    if (!res.success) Alert.alert('Not saved', res.error?.message || 'Please try again.');
    refreshOverrides();
  };

  if (!currentEstablishment) {
    return (
      <Screen tab refreshing={refreshing} onRefresh={onRefresh} contentStyle={styles.centered}>
        <EmptyState
          icon={Building2}
          title={isDoctor ? 'Not linked to a place yet' : 'No establishment linked'}
          message={
            isDoctor
              ? 'Ask the clinic or chamber where you sit to add you. Pull down to check again.'
              : 'This account is not linked to any establishment yet. Pull down to check again.'
          }
        />
      </Screen>
    );
  }

  const lockedSittings = liveSittings.filter(s => !s.canUse);
  const lockedPlaces = [...new Map(lockedSittings.map(s => [s.establishmentId, s])).values()];
  const showPlace = isDoctor && establishments.length > 1;
  const canSwitch = establishments.length > 1;
  const area = [currentEstablishment.subDistrict, currentEstablishment.district].filter(Boolean).join(', ');

  const actions = [
    { label: 'Doctors', icon: Stethoscope, onPress: () => router.push('/(tabs)/doctors'), show: !isDoctor },
    { label: 'Add doctor', icon: Plus, onPress: () => router.push('/doctor/add'), show: !isDoctor },
    { label: 'Rooms', icon: DoorOpen, onPress: () => router.push('/practice-locations'), show: !isDoctor },
    { label: 'Team', icon: Users, onPress: () => router.push('/team'), show: canManagePeople },
    { label: 'My timing', icon: CalendarOff, onPress: () => rosterDoctors[0] && router.push(`/doctor/${rosterDoctors[0].id}`), show: isDoctor },
  ].filter(a => a.show);

  return (
    <Screen
      tab
      refreshing={refreshing}
      onRefresh={onRefresh}
      overlay={
        <Sheet visible={switching} title="Switch establishment" onClose={() => setSwitching(false)}>
          <View>
            {establishments.map(e => {
              const on = e.id === currentEstablishment.id;
              return (
                <TouchableOpacity
                  key={e.id}
                  style={styles.sheetRow}
                  onPress={() => {
                    setEstablishment(e);
                    setSwitching(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${e.name}${e.memberRole ? `, ${e.memberRole === 'Owner' ? 'owner' : 'counter staff'}` : ''}`}
                >
                  <View style={styles.flex}>
                    <Text style={[styles.placeName, on && styles.placeOn]}>{e.name}</Text>
                    <Text style={styles.meta}>{e.memberRole === 'Owner' ? 'Owner' : e.memberRole === 'Staff' ? 'Counter staff' : e.subDistrict}</Text>
                  </View>
                  {on ? <Check size={20} color={Colors.primary} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </Sheet>
      }
    >
      <Text style={styles.greeting} accessibilityRole="header">
        Good day{user?.name ? `, ${firstName(user.name)}` : ''}
      </Text>
      <Card
        style={styles.placeRow}
        onPress={canSwitch ? () => setSwitching(true) : undefined}
        accessibilityLabel={`${currentEstablishment.name}${area ? `, ${area}` : ''}`}
        accessibilityHint={canSwitch ? 'Switch establishment' : undefined}
      >
        <View style={styles.placeIcon}>
          <Building2 size={18} color={Colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.placeName} numberOfLines={1}>
            {currentEstablishment.name}
          </Text>
          {area ? <Text style={styles.meta}>{area}</Text> : null}
        </View>
        {canSwitch ? <ChevronDown size={18} color={Colors.textSecondary} /> : null}
      </Card>

      <View style={styles.sectionHead}>
        <View style={styles.liveTitleRow}>
          <Radio size={20} color={Colors.success} />
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Live now
          </Text>
        </View>
        <Text style={styles.meta}>
          {isDoctor ? 'Tell patients where you are today. They see it instantly.' : 'Tap when the doctor arrives, runs late or leaves. Patients see it instantly.'}
        </Text>
      </View>

      {isLiveStale ? <Notice tone="warning" icon={CloudOff} message="Couldn’t refresh live status. Showing the last update; pull down to retry." /> : null}

      {lockedPlaces.map(s => (
        <LiveUpsell key={s.establishmentId} placeName={showPlace || lockedPlaces.length > 1 ? s.establishmentName : undefined} expired={s.planExpired} compact />
      ))}

      {!isLiveReady && liveSittings.length === 0 ? (
        <Card style={styles.liveLoading}>
          <ActivityIndicator color={Colors.primary} accessibilityLabel="Loading live status" />
        </Card>
      ) : liveSittings.length === 0 ? (
        <Card>
          <Text style={styles.body}>
            {isDoctor ? 'You have no sessions today.' : 'No doctor has a session here today.'} Live updates open on days with a session.
          </Text>
        </Card>
      ) : (
        liveSittings.map(s => (
          <LiveControls key={s.key} sitting={s} showDoctor={!isDoctor} showPlace={showPlace} onOpen={isDoctor ? undefined : () => router.push(`/doctor/${s.doctorId}`)} />
        ))
      )}

      {!isDoctor && currentEstablishment.memberRole ? <WeekInsightsCard establishmentId={currentEstablishment.id} /> : null}

      <Card>
        <CardHeader title={`${isDoctor ? 'Your timetable here' : 'Today’s timetable'} · ${dayName}`} />
        {sessions.length === 0 ? (
          <Text style={styles.body}>No sessions today.</Text>
        ) : (
          sessions.map(s => (
            <View key={s.key} style={styles.sessionRow}>
              <View style={styles.flex}>
                <Text style={[styles.time, s.status === 'away' && styles.struck]}>{formatRange(s.start, s.end)}</Text>
                {!isDoctor ? <Text style={styles.doctor}>{s.doctorName}</Text> : null}
                {s.status === 'away' ? <Text style={styles.away}>Not available{s.override?.note ? ` · ${s.override.note}` : ''}</Text> : null}
                {s.status === 'changed' ? <Text style={styles.changed}>Changed hours today</Text> : null}
                {s.status === 'extra' ? <Text style={styles.changed}>Extra session</Text> : null}
              </View>
              {s.override ? (
                <Button
                  label="Undo"
                  icon={Undo2}
                  size="sm"
                  variant="secondary"
                  loading={busy === s.key}
                  onPress={() => undo(s.key, s.override!)}
                  accessibilityLabel={`Undo change for ${s.doctorName}`}
                />
              ) : (
                <Button
                  label="Not available"
                  icon={CalendarOff}
                  size="sm"
                  variant="destructive"
                  loading={busy === s.key}
                  onPress={() => markAway(s)}
                  accessibilityLabel={`Mark ${s.doctorName} not available today`}
                />
              )}
            </View>
          ))
        )}
      </Card>

      {actions.length > 0 ? (
        <View style={styles.actions}>
          {actions.map(a => (
            <TouchableOpacity key={a.label} style={styles.action} onPress={a.onPress} activeOpacity={0.7} accessibilityRole="button">
              <a.icon size={20} color={Colors.primary} />
              <Text style={styles.actionText}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <Card>
        <CardHeader title="Coming up this week" />
        {upcoming.length === 0 ? (
          <Text style={styles.body}>No changes planned. Regular timing applies.</Text>
        ) : (
          upcoming.map(o => (
            <View key={o.id} style={styles.sessionRow}>
              <View style={styles.flex}>
                <Text style={styles.time}>{formatDayLabel(o.overrideDate, today)}</Text>
                <Text style={styles.doctor}>{names.get(o.doctorId) ?? o.doctorName}</Text>
                <Text style={o.overrideType === 'unavailable' ? styles.away : styles.changed}>
                  {o.overrideType === 'unavailable'
                    ? `Not available${o.note ? ` · ${o.note}` : ''}`
                    : `${o.overrideType === 'additional' ? 'Extra session' : 'Changed hours'}${o.startTime && o.endTime ? ` ${formatRange(o.startTime, o.endTime)}` : ''}`}
                </Text>
              </View>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { flexGrow: 1, justifyContent: 'center' },
  flex: { flex: 1 },
  greeting: { ...Typography.h1 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  placeIcon: { width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  placeName: { ...Typography.labelLg, color: Colors.textPrimary },
  placeOn: { color: Colors.primary },
  meta: { ...Typography.bodySm, marginTop: 2 },
  sectionHead: { gap: 2, marginTop: Spacing.xs },
  liveTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sectionTitle: { ...Typography.h3 },
  liveLoading: { alignItems: 'center', paddingVertical: Spacing.xl },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  time: { ...Typography.labelLg, color: Colors.textPrimary },
  struck: { textDecorationLine: 'line-through', color: Colors.textMuted },
  doctor: { ...Typography.bodyMd, marginTop: 2 },
  away: { ...Typography.bodySm, color: Colors.errorText, marginTop: 2 },
  changed: { ...Typography.bodySm, color: Colors.warningText, marginTop: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  action: {
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    minHeight: 56,
  },
  actionText: { ...Typography.labelLg, color: Colors.textPrimary },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: TAP_TARGET + 12, paddingVertical: Spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
});
