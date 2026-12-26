import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarOff, CalendarPlus, ChevronDown, ChevronUp, Clock, Eye, Plus, Radio, Timer, Trash2, UserX } from 'lucide-react-native';
import { Screen } from '../../../components/Screen';
import { Card, CardHeader, SectionLabel } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Chip } from '../../../components/Chip';
import { Notice } from '../../../components/Notice';
import { Sheet } from '../../../components/Sheet';
import { TextField } from '../../../components/TextField';
import { StatusBadge } from '../../../components/StatusBadge';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { TimeField } from '../../../components/TimeField';
import { DateChips } from '../../../components/DateChips';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../../../constants/theme';
import { usePartner } from '../../../store/PartnerContext';
import { useRosterDoctor } from '../../../hooks/useRosterDoctor';
import { api } from '../../../services/api';
import { DoctorScheduleSlot, TemporaryOverride } from '../../../types';
import { formatDayLabel, formatFullDate as fullDate, formatRange, shiftTime, toMinutes, todayInIndia } from '../../../utils/date';
import { doctorSlots, regularSessionsOn, weeklySummary } from '../../../utils/schedule';

type Kind = 'unavailable' | 'delay' | 'changed' | 'additional';

const DELAYS = [15, 30, 45, 60];

const KINDS: { kind: Kind; title: string; hint: string; needsSession: boolean; icon: typeof Clock; color: string }[] = [
  { kind: 'unavailable', title: 'Not available', hint: 'Cancel the session for the day', needsSession: false, icon: CalendarOff, color: Colors.error },
  { kind: 'delay', title: 'Later start', hint: 'Plan to start the regular session later on this date', needsSession: true, icon: Timer, color: Colors.warningText },
  { kind: 'changed', title: 'Different hours', hint: 'Sit at other times instead of the regular session', needsSession: true, icon: Clock, color: Colors.warningText },
  { kind: 'additional', title: 'Extra session', hint: 'Add a session on top of the regular ones', needsSession: false, icon: CalendarPlus, color: Colors.successText },
];

const describe = (o: TemporaryOverride) => {
  const window = o.startTime && o.endTime ? formatRange(o.startTime, o.endTime) : '';
  if (o.overrideType === 'unavailable') return { status: 'not_available' as const, label: 'Not available', patient: 'Not available on this day' };
  if (o.overrideType === 'additional') return { status: 'scheduled_today' as const, label: 'Extra session', patient: `Extra session ${window}` };
  return { status: 'delayed' as const, label: 'Changed hours', patient: `Sitting ${window} instead of regular hours` };
};

export default function TemporaryChangesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentEstablishment, schedules, overrides, isDoctor, liveSittings, canUseLive, refreshOverrides, refreshDoctors } = usePartner();
  const { doctor, isLoading } = useRosterDoctor(id);
  const today = todayInIndia();

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>('unavailable');
  const [date, setDate] = useState(today);
  const [delay, setDelay] = useState(30);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);

  const slots = useMemo(
    () => (doctor && currentEstablishment ? doctorSlots(schedules, doctor.id, currentEstablishment.id) : []),
    [schedules, doctor, currentEstablishment]
  );
  const mine = useMemo(
    () => overrides.filter(o => o.doctorId === doctor?.id && o.establishmentId === currentEstablishment?.id),
    [overrides, doctor?.id, currentEstablishment?.id]
  );
  const upcoming = useMemo(() => mine.filter(o => o.overrideDate >= today).sort((a, b) => a.overrideDate.localeCompare(b.overrideDate)), [mine, today]);
  const past = useMemo(() => mine.filter(o => o.overrideDate < today).sort((a, b) => b.overrideDate.localeCompare(a.overrideDate)), [mine, today]);

  if (isLoading) {
    return (
      <Screen title="Changes & leave" scroll={false}>
        <LoadingState fill />
      </Screen>
    );
  }

  if (!doctor || !currentEstablishment) {
    return (
      <Screen title="Changes & leave">
        <EmptyState
            icon={UserX}
            title="Doctor not found"
            message="This doctor is not on the roster of the selected establishment."
            actionLabel="Try again"
            onAction={refreshDoctors}
            secondaryLabel="Back to doctors"
          onSecondary={() => router.replace(isDoctor ? '/(tabs)' : '/(tabs)/doctors')}
        />
      </Screen>
    );
  }

  const sessionsThatDay = regularSessionsOn(slots, date);
  const session: DoctorScheduleSlot | undefined = sessionsThatDay.find(s => s.id === sessionId) ?? sessionsThatDay[0];
  const delayed = session ? { start: shiftTime(session.startTime, delay), end: shiftTime(session.endTime, delay) } : null;
  const liveAllowed = canUseLive(currentEstablishment.id);
  const liveToday = liveAllowed && liveSittings.some(s => s.doctorId === doctor.id && s.establishmentId === currentEstablishment.id);
  const delayIsLive = (iso: string) => liveAllowed && iso === today;
  const replacesExisting = kind !== 'additional' && mine.some(o => o.overrideDate === date && o.overrideType !== 'additional');

  const openForm = () => {
    setKind('unavailable');
    setDate(today);
    setDelay(30);
    setSessionId(null);
    setStart('');
    setEnd('');
    setReason('');
    setProblem(null);
    setOpen(true);
  };

  const pickDate = (iso: string) => {
    setProblem(null);
    setDate(iso);
    setSessionId(null);
    if ((kind === 'delay' || kind === 'changed') && regularSessionsOn(slots, iso).length === 0) setKind('additional');
    else if (kind === 'delay' && delayIsLive(iso)) setKind('unavailable');
  };

  const defaultReason = () => {
    if (kind === 'unavailable') return 'Not available on this day';
    if (kind === 'delay') return `Starting about ${delay} minutes later than usual`;
    if (kind === 'additional') return 'Extra session';
    return 'Timing changed for this day';
  };

  const validate = () => {
    if (date < today) return 'Choose today or a later date.';
    if (kind === 'delay' && delayIsLive(date)) return 'For today, use Running late in Live now so patients see it instantly.';
    if ((kind === 'delay' || kind === 'changed') && !session) return 'There is no regular session on this day. Add an extra session instead.';
    if (kind === 'delay' && (!delayed?.start || !delayed.end)) return 'This delay would run past midnight. Choose a shorter delay.';
    if (kind === 'changed' || kind === 'additional') {
      if (!start || !end) return 'Choose both a start and an end time.';
      if (toMinutes(end) <= toMinutes(start)) return 'End time must be after the start time.';
      if (kind === 'additional') {
        const clash = sessionsThatDay.find(s => toMinutes(s.startTime) < toMinutes(end) && toMinutes(start) < toMinutes(s.endTime));
        if (clash) return `This overlaps the regular session ${formatRange(clash.startTime, clash.endTime)}. Use "Different hours" instead.`;
      }
    }
    const trimmed = reason.trim();
    if (trimmed && trimmed.length < 3) return 'Make the note for patients a little longer, or leave it empty.';
    return null;
  };

  const save = async () => {
    const issue = validate();
    if (issue) {
      setProblem(issue);
      return;
    }
    setSaving(true);
    const times =
      kind === 'delay' ? { startTime: delayed!.start!, endTime: delayed!.end! } : kind === 'unavailable' ? {} : { startTime: start, endTime: end };
    const res = await api.createOverride({
      doctorId: doctor.id,
      establishmentId: currentEstablishment.id,
      date,
      overrideType: kind === 'delay' ? 'changed' : kind,
      publicReason: reason.trim() || defaultReason(),
      ...times,
    });
    setSaving(false);
    if (!res.success) {
      setProblem(res.error?.message || 'Not saved. Please try again.');
      return;
    }
    setOpen(false);
    await refreshOverrides();
  };

  const remove = (o: TemporaryOverride) =>
    Alert.alert('Remove this change?', `Regular timing will apply on ${fullDate(o.overrideDate)}.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const res = await api.deleteOverride(o.id);
          if (!res.success) Alert.alert('Not saved', res.error?.message || 'Please try again.');
          await refreshOverrides();
        },
      },
    ]);

  const renderItem = (o: TemporaryOverride, editable: boolean) => {
    const info = describe(o);
    const regular = regularSessionsOn(slots, o.overrideDate);
    return (
      <Card key={o.id} style={[styles.item, !editable && styles.itemPast]}>
        <View style={styles.itemTop}>
          <View style={styles.flex}>
            <Text style={styles.itemDate}>{formatDayLabel(o.overrideDate, today)}</Text>
            <Text style={styles.muted}>{fullDate(o.overrideDate)}</Text>
          </View>
          <StatusBadge status={info.status} label={info.label} />
        </View>
        <Text style={styles.body}>Regular: {regular.length ? regular.map(s => formatRange(s.startTime, s.endTime)).join(', ') : 'no session that day'}</Text>
        {o.overrideType !== 'unavailable' && o.startTime && o.endTime ? (
          <Text style={styles.body}>
            {o.overrideType === 'additional' ? 'Extra' : 'New'}: <Text style={styles.bold}>{formatRange(o.startTime, o.endTime)}</Text>
          </Text>
        ) : null}
        {o.note ? <Text style={styles.body}>Note: {o.note}</Text> : null}
        {editable ? (
          <View style={styles.preview}>
            <Eye size={14} color={Colors.primary} />
            <Text style={[styles.body, styles.flex]}>
              Patients see: <Text style={styles.bold}>{info.patient}</Text>
            </Text>
          </View>
        ) : null}
        {editable ? (
          <Button
            label="Remove change"
            icon={Trash2}
            variant="ghost"
            size="sm"
            onPress={() => remove(o)}
            style={styles.remove}
            accessibilityLabel={`Remove change on ${fullDate(o.overrideDate)}`}
          />
        ) : null}
      </Card>
    );
  };

  const regularSummary = weeklySummary(slots);

  return (
    <Screen
      title="Changes & leave"
      subtitle={`${doctor.fullName} · ${currentEstablishment.name}`}
      overlay={
        <Sheet visible={open} title="Add a change" subtitle={doctor.fullName} onClose={() => setOpen(false)}>
          <DateChips label="Date" value={date} onChange={pickDate} />
          <Text style={styles.muted}>
            {sessionsThatDay.length
              ? `Regular on ${formatDayLabel(date, today)}: ${sessionsThatDay.map(s => formatRange(s.startTime, s.endTime)).join(', ')}`
              : `No regular session on ${formatDayLabel(date, today)}.`}
          </Text>

          <View style={styles.group}>
            <Text style={styles.label}>What is changing?</Text>
            {KINDS.map(k => {
              const liveOnly = k.kind === 'delay' && delayIsLive(date);
              const disabled = (k.needsSession && sessionsThatDay.length === 0) || liveOnly;
              const on = kind === k.kind;
              const hint = liveOnly ? 'For today, use Running late in Live now' : disabled ? 'No regular session on this day' : k.hint;
              return (
                <TouchableOpacity
                  key={k.kind}
                  style={[styles.kind, on && styles.kindOn, disabled && styles.disabled]}
                  onPress={() => {
                    setProblem(null);
                    setKind(k.kind);
                  }}
                  disabled={disabled}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled }}
                  accessibilityLabel={`${k.title}. ${hint}`}
                >
                  <k.icon size={20} color={on ? k.color : Colors.textSecondary} />
                  <View style={styles.flex}>
                    <Text style={[styles.kindTitle, on && { color: k.color }]}>{k.title}</Text>
                    <Text style={styles.muted}>{hint}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {kind === 'delay' && session ? (
            <>
              {sessionsThatDay.length > 1 ? (
                <View style={styles.group}>
                  <Text style={styles.label}>Which session?</Text>
                  <View style={styles.chips}>
                    {sessionsThatDay.map(s => (
                      <Chip key={s.id} label={formatRange(s.startTime, s.endTime)} selected={session.id === s.id} onPress={() => setSessionId(s.id)} />
                    ))}
                  </View>
                </View>
              ) : null}
              <View style={styles.group}>
                <Text style={styles.label}>How much later?</Text>
                <View style={styles.chips}>
                  {DELAYS.map(m => (
                    <Chip
                      key={m}
                      label={m === 60 ? '+1 hr' : `+${m} min`}
                      selected={delay === m}
                      disabled={!shiftTime(session.endTime, m)}
                      onPress={() => setDelay(m)}
                      accessibilityLabel={m === 60 ? 'One hour later' : `${m} minutes later`}
                    />
                  ))}
                </View>
              </View>
              {delayed?.start && delayed.end ? (
                <Text style={styles.body}>
                  New timing: <Text style={styles.bold}>{formatRange(delayed.start, delayed.end)}</Text>
                </Text>
              ) : null}
              {sessionsThatDay.length > 1 ? <Text style={styles.muted}>Patients will see only this session’s new timing for that day.</Text> : null}
            </>
          ) : null}

          {kind === 'changed' || kind === 'additional' ? (
            <View style={styles.timeRow}>
              <TimeField label="Starts" value={start} onChange={setStart} />
              <TimeField label="Ends" value={end} onChange={setEnd} />
            </View>
          ) : null}

          <TextField label="Note for patients (optional)" value={reason} onChangeText={setReason} placeholder={defaultReason()} multiline maxLength={300} />

          {replacesExisting ? <Notice tone="warning" message="This replaces the change already saved for this date." /> : null}
          {problem ? <Notice tone="error" message={problem} /> : null}
          <Button label="Save change" onPress={save} loading={saving} fullWidth />
        </Sheet>
      }
    >
      <Card>
        <CardHeader title="Regular weekly timing" />
        {regularSummary.length ? (
          regularSummary.map(line => (
            <Text key={line} style={styles.body}>
              {line}
            </Text>
          ))
        ) : (
          <Text style={styles.body}>No weekly timing added yet.</Text>
        )}
        <Text style={styles.muted}>A change applies to one date only. Regular timing resumes automatically after it.</Text>
      </Card>

      {liveToday ? (
        <Notice
          tone="success"
          icon={Radio}
          title="Running late today?"
          message="Use Live now to post arrival, delay and tokens. This screen is for planned changes on a date."
          onPress={() => router.navigate(`/doctor/${doctor.id}`)}
        />
      ) : null}

      <Button label="Add a change" icon={Plus} onPress={openForm} fullWidth />

      <SectionLabel>Upcoming ({upcoming.length})</SectionLabel>
      {upcoming.length === 0 ? (
        <EmptyState icon={CalendarOff} title="No upcoming changes" message={`${doctor.fullName} is following the regular weekly timing.`} />
      ) : (
        upcoming.map(o => renderItem(o, true))
      )}

      {past.length > 0 ? (
        <>
          <Button
            label={`${showPast ? 'Hide' : 'Show'} past changes (${past.length})`}
            iconRight={showPast ? ChevronUp : ChevronDown}
            variant="ghost"
            onPress={() => setShowPast(v => !v)}
          />
          {showPast ? past.slice(0, 30).map(o => renderItem(o, false)) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  muted: { ...Typography.bodySm, color: Colors.textMuted },
  bold: { fontWeight: '700', color: Colors.textPrimary },
  item: { padding: Spacing.md, gap: Spacing.xs },
  itemPast: { opacity: 0.75 },
  itemTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  itemDate: { ...Typography.h4 },
  preview: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs, backgroundColor: Colors.primaryMuted, borderRadius: Radius.md, padding: Spacing.sm },
  remove: { alignSelf: 'flex-end' },
  group: { gap: Spacing.sm },
  label: { ...Typography.labelMd, color: Colors.textPrimary },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: TAP_TARGET + 8,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  kindOn: { borderColor: Colors.primary, backgroundColor: Colors.primaryMuted },
  kindTitle: { ...Typography.labelLg, color: Colors.textPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  timeRow: { flexDirection: 'row', gap: Spacing.md },
  disabled: { opacity: 0.45 },
});
