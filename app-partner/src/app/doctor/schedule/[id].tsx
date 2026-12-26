import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, CheckCircle2, Circle, Clock, DoorOpen, Pencil, Plus, Trash2, UserX } from 'lucide-react-native';
import { Screen } from '../../../components/Screen';
import { Card, SectionLabel } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Chip } from '../../../components/Chip';
import { Notice } from '../../../components/Notice';
import { Sheet } from '../../../components/Sheet';
import { TextField } from '../../../components/TextField';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { TimeField } from '../../../components/TimeField';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../../../constants/theme';
import { usePartner } from '../../../store/PartnerContext';
import { useRosterDoctor } from '../../../hooks/useRosterDoctor';
import { api } from '../../../services/api';
import { DayOfWeek, DoctorScheduleSlot } from '../../../types';
import { DAYS, dayNameOf, formatRange, toMinutes, todayInIndia } from '../../../utils/date';
import { doctorSlots, roomLabel } from '../../../utils/schedule';

interface Draft {
  id: string | null;
  day: DayOfWeek;
  start: string;
  end: string;
  roomId: string;
  shiftName: string;
  maxTokens: string;
}

export default function DoctorScheduleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentEstablishment, practiceLocations, schedules, isDoctor, refreshSchedules, refreshDoctors } = usePartner();
  const { doctor, isLoading } = useRosterDoctor(id);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const slots = useMemo(() => (doctor && currentEstablishment ? doctorSlots(schedules, doctor.id, currentEstablishment.id) : []), [schedules, doctor, currentEstablishment]);

  if (isLoading) {
    return (
      <Screen title="Weekly timing" scroll={false}>
        <LoadingState fill />
      </Screen>
    );
  }

  if (!doctor || !currentEstablishment) {
    return (
      <Screen title="Weekly timing">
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

  const open = (next: Draft) => {
    setProblem(null);
    setDraft(next);
  };

  const openNew = () =>
    open({ id: null, day: dayNameOf(todayInIndia()), start: '', end: '', roomId: practiceLocations[0]?.id ?? '', shiftName: '', maxTokens: '' });

  const openEdit = (slot: DoctorScheduleSlot) =>
    open({
      id: slot.id,
      day: slot.dayOfWeek,
      start: slot.startTime,
      end: slot.endTime,
      roomId: slot.practiceLocationId ?? '',
      shiftName: slot.shiftName ?? '',
      maxTokens: slot.maxTokens ? String(slot.maxTokens) : '',
    });

  const update = (patch: Partial<Draft>) => {
    setProblem(null);
    setDraft(d => (d ? { ...d, ...patch } : d));
  };

  const validate = (d: Draft) => {
    if (!d.start || !d.end) return 'Choose both a start and an end time.';
    if (toMinutes(d.end) <= toMinutes(d.start)) return 'End time must be after the start time.';
    const clash = slots.find(s => s.id !== d.id && s.dayOfWeek === d.day && toMinutes(s.startTime) < toMinutes(d.end) && toMinutes(d.start) < toMinutes(s.endTime));
    if (clash) return `This overlaps the ${d.day} session ${formatRange(clash.startTime, clash.endTime)}.`;
    if (d.maxTokens) {
      const n = Number(d.maxTokens);
      if (!Number.isInteger(n) || n < 1 || n > 1000) return 'Patient limit must be a whole number between 1 and 1000.';
    }
    return null;
  };

  const save = async () => {
    if (!draft) return;
    const issue = validate(draft);
    if (issue) {
      setProblem(issue);
      return;
    }
    setSaving(true);
    const payload = {
      dayOfWeek: draft.day,
      startTime: draft.start,
      endTime: draft.end,
      practiceLocationId: draft.roomId || undefined,
      shiftName: draft.shiftName.trim() || undefined,
      maxTokens: draft.maxTokens ? Number(draft.maxTokens) : undefined,
    };
    const res = draft.id ? await api.updateSchedule(draft.id, payload) : await api.createSchedule({ ...payload, doctorId: doctor.id, establishmentId: currentEstablishment.id });
    setSaving(false);
    if (!res.success) {
      setProblem(res.error?.message || 'Not saved. Please try again.');
      return;
    }
    setDraft(null);
    await refreshSchedules();
  };

  const remove = (slot: DoctorScheduleSlot) =>
    Alert.alert(
      'Remove this session?',
      `${slot.dayOfWeek} ${formatRange(slot.startTime, slot.endTime)} will no longer be shown to patients. For a one-day absence, use Changes & leave instead.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const res = await api.deleteSchedule(slot.id);
            if (!res.success) Alert.alert('Not saved', res.error?.message || 'Please try again.');
            await refreshSchedules();
          },
        },
      ]
    );

  return (
    <Screen
      title="Weekly timing"
      subtitle={`${doctor.fullName} · ${currentEstablishment.name}`}
      overlay={
        <Sheet visible={Boolean(draft)} title={draft?.id ? 'Edit session' : 'Add weekly session'} subtitle={doctor.fullName} onClose={() => setDraft(null)}>
          {draft ? (
            <>
              <View style={styles.group}>
                <Text style={styles.label}>Day</Text>
                <View style={styles.chips}>
                  {DAYS.map(day => (
                    <Chip key={day} label={day.slice(0, 3)} selected={draft.day === day} onPress={() => update({ day })} accessibilityLabel={day} />
                  ))}
                </View>
              </View>
              <View style={styles.timeRow}>
                <TimeField label="Starts" value={draft.start} onChange={start => update({ start })} />
                <TimeField label="Ends" value={draft.end} onChange={end => update({ end })} />
              </View>
              <View style={styles.group}>
                <Text style={styles.label}>Room</Text>
                {practiceLocations.length === 0 ? (
                  <Text style={styles.muted}>No rooms added yet. You can add rooms from More → Rooms.</Text>
                ) : (
                  practiceLocations.map(room => {
                    const on = draft.roomId === room.id;
                    const extra = [room.roomDesignation !== room.name ? room.roomDesignation : null, room.floor].filter(Boolean).join(' · ');
                    return (
                      <TouchableOpacity
                        key={room.id}
                        style={[styles.option, on && styles.optionOn]}
                        onPress={() => update({ roomId: room.id })}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={[room.name, extra].filter(Boolean).join(', ')}
                      >
                        {on ? <CheckCircle2 size={20} color={Colors.primary} /> : <Circle size={20} color={Colors.borderDark} />}
                        <View style={styles.flex}>
                          <Text style={styles.optionTitle}>{room.name}</Text>
                          {extra ? <Text style={styles.muted}>{extra}</Text> : null}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
              <TextField label="Session name (optional)" value={draft.shiftName} onChangeText={shiftName => update({ shiftName })} placeholder="Morning, Evening OPD…" maxLength={100} />
              <TextField
                label="Patient limit (optional)"
                value={draft.maxTokens}
                onChangeText={v => update({ maxTokens: v.replace(/[^0-9]/g, '') })}
                keyboardType="number-pad"
                placeholder="Leave empty if there is no fixed limit"
                maxLength={4}
              />
              {problem ? <Notice tone="error" message={problem} /> : null}
              <Button label={draft.id ? 'Save changes' : 'Add session'} onPress={save} loading={saving} fullWidth />
            </>
          ) : null}
        </Sheet>
      }
    >
      <Notice
        tone="warning"
        title="Away for a day or running late?"
        message="Keep the weekly timing as it is and add a one-day change under Changes & leave."
        onPress={() => router.push(`/doctor/overrides/${doctor.id}`)}
      />

      <SectionLabel action={slots.length > 0 ? <Button label="Add session" icon={Plus} size="sm" onPress={openNew} /> : null}>Sessions every week</SectionLabel>

      {slots.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No weekly timing yet"
          message={`Add the days and hours ${doctor.fullName} sits at ${currentEstablishment.name}.`}
          actionLabel="Add first session"
          onAction={openNew}
        />
      ) : (
        slots.map(slot => {
          const room = roomLabel(slot, practiceLocations);
          return (
            <Card key={slot.id} style={styles.slot}>
              <View style={styles.slotTop}>
                <View style={styles.dayBadge}>
                  <Text style={styles.dayBadgeText}>{slot.dayOfWeek}</Text>
                </View>
                <View style={styles.inline}>
                  <TouchableOpacity style={styles.iconButton} onPress={() => openEdit(slot)} accessibilityRole="button" accessibilityLabel={`Edit ${slot.dayOfWeek} session`}>
                    <Pencil size={18} color={Colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconButton} onPress={() => remove(slot)} accessibilityRole="button" accessibilityLabel={`Remove ${slot.dayOfWeek} session`}>
                    <Trash2 size={18} color={Colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.inline}>
                <Clock size={16} color={Colors.primary} />
                <Text style={styles.slotTime}>{formatRange(slot.startTime, slot.endTime)}</Text>
                {slot.shiftName ? <Text style={styles.muted}>· {slot.shiftName}</Text> : null}
              </View>
              {room ? (
                <View style={styles.inline}>
                  <DoorOpen size={16} color={Colors.textSecondary} />
                  <Text style={styles.muted}>{room}</Text>
                </View>
              ) : null}
              {slot.maxTokens ? <Text style={styles.muted}>Up to {slot.maxTokens} patients</Text> : null}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexWrap: 'wrap' },
  group: { gap: Spacing.sm },
  label: { ...Typography.labelMd, color: Colors.textPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  timeRow: { flexDirection: 'row', gap: Spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: TAP_TARGET + 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  optionOn: { borderColor: Colors.primary, backgroundColor: Colors.primaryMuted },
  optionTitle: { ...Typography.labelLg, color: Colors.textPrimary },
  muted: { ...Typography.bodySm },
  slot: { padding: Spacing.md, gap: Spacing.xs },
  slotTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayBadge: { backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radius.sm },
  dayBadgeText: { ...Typography.labelMd, color: Colors.primaryDark },
  iconButton: { width: TAP_TARGET, height: TAP_TARGET, alignItems: 'center', justifyContent: 'center' },
  slotTime: { ...Typography.bodyLg, fontWeight: '600' },
});
