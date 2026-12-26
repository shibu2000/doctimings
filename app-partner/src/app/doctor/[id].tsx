import React, { useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, CalendarOff, ChevronRight, Clock, DoorOpen, FileCheck, Languages, Mail, Phone, Radio, Share2, ShieldCheck, Undo2, UserX } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card, CardHeader, SectionLabel } from '../../components/Card';
import { Button } from '../../components/Button';
import { Avatar } from '../../components/Avatar';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { LiveControls } from '../../components/LiveControls';
import { LiveUpsell } from '../../components/LiveUpsell';
import { ShareActions } from '../../components/ShareActions';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../../constants/theme';
import { usePartner } from '../../store/PartnerContext';
import { useRosterDoctor } from '../../hooks/useRosterDoctor';
import { api } from '../../services/api';
import { formatDayLabel, formatLastChecked, formatRange, todayInIndia } from '../../utils/date';
import { doctorSlots, regularSessionsOn, roomLabel, todayStatus } from '../../utils/schedule';
import { doctorUrl, isPubliclyVisible } from '../../utils/publicUrls';
import { doctorShareMessage } from '../../utils/share';
import { VerificationStatus } from '../../types';

const verificationBadge = (status: VerificationStatus) =>
  status === 'Verified' ? ({ status: 'verified', label: 'Verified' } as const) : ({ status: 'pending', label: status === 'Needs Review' ? 'Under review' : 'Pending' } as const);

export default function DoctorProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentEstablishment, schedules, overrides, practiceLocations, isDoctor, liveSittings, canUseLive, refreshOverrides, refreshDoctors } = usePartner();
  const { doctor, isLoading } = useRosterDoctor(id);
  const [busy, setBusy] = useState(false);
  const today = todayInIndia();

  const slots = useMemo(() => (doctor && currentEstablishment ? doctorSlots(schedules, doctor.id, currentEstablishment.id) : []), [schedules, doctor, currentEstablishment]);
  const upcoming = useMemo(
    () => overrides.filter(o => o.doctorId === doctor?.id && o.overrideDate >= today).sort((a, b) => a.overrideDate.localeCompare(b.overrideDate)),
    [overrides, doctor?.id, today]
  );

  if (isLoading) {
    return (
      <Screen title="Doctor" scroll={false}>
        <LoadingState fill />
      </Screen>
    );
  }

  if (!doctor || !currentEstablishment) {
    return (
      <Screen title="Doctor">
        <EmptyState
          icon={UserX}
          title="Doctor not found"
          message="This doctor is not on the roster of the selected establishment, or the list could not be loaded."
          actionLabel="Try again"
          onAction={refreshDoctors}
          secondaryLabel="Back to doctors"
          onSecondary={() => router.replace(isDoctor ? '/(tabs)' : '/(tabs)/doctors')}
        />
      </Screen>
    );
  }

  const status = todayStatus(slots, overrides, doctor.id, currentEstablishment.id);
  const awayToday = overrides.find(
    o => o.doctorId === doctor.id && o.establishmentId === currentEstablishment.id && o.overrideDate === today && o.overrideType === 'unavailable'
  );
  const hasSessionToday = regularSessionsOn(slots, today).length > 0;
  const sitting = liveSittings.find(s => s.doctorId === doctor.id && s.establishmentId === currentEstablishment.id);
  const liveAllowed = canUseLive(currentEstablishment.id);
  const badge = verificationBadge(doctor.verificationStatus);
  const profileLine = [doctor.qualifications, doctor.experienceYears > 0 ? `${doctor.experienceYears} yrs experience` : null].filter(Boolean).join(' · ');
  const details = [
    { icon: FileCheck, label: 'Registration number', value: doctor.registrationNumber },
    { icon: ShieldCheck, label: 'Medical council', value: doctor.registrationNumber ? doctor.council : '' },
    { icon: Phone, label: 'Phone (private)', value: doctor.primaryPhone, href: doctor.primaryPhone ? `tel:${doctor.primaryPhone.replace(/\s+/g, '')}` : undefined },
    { icon: Mail, label: 'Email (private)', value: doctor.email ?? '', href: doctor.email ? `mailto:${doctor.email}` : undefined },
  ].filter(d => d.value);

  const toggleToday = () => {
    if (awayToday) {
      setBusy(true);
      api.deleteOverride(awayToday.id).then(async res => {
        if (!res.success) Alert.alert('Not saved', res.error?.message || 'Please try again.');
        await refreshOverrides();
        setBusy(false);
      });
      return;
    }
    Alert.alert(`${doctor.fullName} not available today?`, 'Patients will see that today’s session is cancelled.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark not available',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          const res = await api.createOverride({
            doctorId: doctor.id,
            establishmentId: currentEstablishment.id,
            date: today,
            overrideType: 'unavailable',
            publicReason: 'Not available today',
          });
          if (!res.success) Alert.alert('Not saved', res.error?.message || 'Please try again.');
          await refreshOverrides();
          setBusy(false);
        },
      },
    ]);
  };

  return (
    <Screen title={doctor.fullName} subtitle={currentEstablishment.name}>
      <Card>
        <View style={styles.row}>
          <Avatar name={doctor.fullName} size={56} />
          <View style={styles.flex}>
            <Text style={styles.name}>{doctor.fullName}</Text>
            <Text style={styles.specialty}>{doctor.specialty}</Text>
            {profileLine ? <Text style={styles.meta}>{profileLine}</Text> : null}
          </View>
        </View>
        <View style={styles.badges}>
          <StatusBadge status={badge.status} label={badge.label} />
          {doctor.languages?.length ? (
            <View style={styles.inline}>
              <Languages size={14} color={Colors.textSecondary} />
              <Text style={styles.meta}>{doctor.languages.join(', ')}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.muted}>{formatLastChecked(doctor.updatedAt)}</Text>
      </Card>

      <View style={styles.sectionHead}>
        <Radio size={18} color={Colors.success} />
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Live now
        </Text>
      </View>
      {sitting ? (
        <>
          {!sitting.canUse ? <LiveUpsell compact expired={sitting.planExpired} /> : null}
          <LiveControls sitting={sitting} showDoctor={false} />
        </>
      ) : (
        <Card>
          <Text style={styles.body}>
            {awayToday ? 'Marked not available today, so there is nothing to post live.' : `No session at ${currentEstablishment.name} today. Live updates open on days with a session.`}
          </Text>
          {!liveAllowed ? <Text style={styles.muted}>Live status is part of the DocTimings Partner plan.</Text> : null}
        </Card>
      )}

      <Card>
        <CardHeader title="Today" />
        <StatusBadge status={status.status} label={status.label} size="md" />
        {status.detail ? <Text style={styles.body}>{status.detail}</Text> : null}
        {awayToday ? (
          <Button label="Undo, available today" icon={Undo2} variant="secondary" loading={busy} onPress={toggleToday} fullWidth />
        ) : hasSessionToday ? (
          <Button label="Not available today" icon={CalendarOff} variant="destructive" loading={busy} onPress={toggleToday} fullWidth />
        ) : null}
      </Card>

      <Card>
        <CardHeader
          title="Weekly timing"
          icon={Calendar}
          action={
            <Button
              label={slots.length ? 'Edit' : 'Add'}
              variant="ghost"
              size="sm"
              onPress={() => router.push(`/doctor/schedule/${doctor.id}`)}
              accessibilityLabel={slots.length ? 'Edit weekly timing' : 'Add weekly timing'}
            />
          }
        />
        {slots.length === 0 ? (
          <Text style={styles.body}>No weekly timing added for this establishment yet.</Text>
        ) : (
          slots.map(slot => {
            const room = roomLabel(slot, practiceLocations);
            return (
              <View key={slot.id} style={styles.slot}>
                <View style={styles.inline}>
                  <Text style={styles.slotDay}>{slot.dayOfWeek}</Text>
                  <Text style={styles.slotTime}>{formatRange(slot.startTime, slot.endTime)}</Text>
                </View>
                {room || slot.maxTokens ? (
                  <View style={styles.inline}>
                    {room ? <DoorOpen size={13} color={Colors.textMuted} /> : null}
                    <Text style={styles.muted}>{[room, slot.maxTokens ? `Up to ${slot.maxTokens} patients` : null].filter(Boolean).join(' · ')}</Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </Card>

      <Card>
        <CardHeader title="Share doctor’s timings" icon={Share2} />
        {isPubliclyVisible(doctor, 'doctor') ? (
          <>
            <Text style={styles.body}>Send patients a link to {doctor.fullName}’s chamber timings.</Text>
            <ShareActions message={doctorShareMessage(doctor.fullName, doctorUrl(doctor))} subject={`${doctor.fullName}’s timings`} />
          </>
        ) : (
          <Text style={styles.body}>Sharing becomes available once this doctor is shown to patients.</Text>
        )}
      </Card>

      <Card onPress={() => router.push(`/doctor/overrides/${doctor.id}`)} accessibilityLabel={`Changes and leave, ${upcoming.length} upcoming`} accessibilityHint="Opens changes and leave">
        <CardHeader title="Changes & leave" icon={Clock} iconColor={Colors.warningText} action={<ChevronRight size={18} color={Colors.textMuted} />} />
        {upcoming.length === 0 ? (
          <Text style={styles.body}>No upcoming changes. Regular weekly timing applies.</Text>
        ) : (
          upcoming.slice(0, 3).map(o => (
            <Text key={o.id} style={styles.body}>
              <Text style={styles.bold}>{formatDayLabel(o.overrideDate, today)}</Text>
              {' · '}
              {o.overrideType === 'unavailable'
                ? 'Not available'
                : `${o.overrideType === 'additional' ? 'Extra session' : 'Changed hours'}${o.startTime && o.endTime ? ` ${formatRange(o.startTime, o.endTime)}` : ''}`}
            </Text>
          ))
        )}
        {upcoming.length > 3 ? <Text style={styles.link}>+{upcoming.length - 3} more</Text> : null}
      </Card>

      <SectionLabel>Registration & contact</SectionLabel>
      <Card>
        {details.length === 0 ? (
          <Text style={styles.body}>No registration or contact details on file.</Text>
        ) : (
          details.map(d =>
            d.href ? (
              <TouchableOpacity
                key={d.label}
                style={styles.detail}
                onPress={() => Linking.openURL(d.href!).catch(() => undefined)}
                accessibilityRole="link"
                accessibilityLabel={`${d.label}: ${d.value}`}
              >
                <d.icon size={18} color={Colors.primary} />
                <View style={styles.flex}>
                  <Text style={styles.detailLabel}>{d.label}</Text>
                  <Text style={[styles.detailValue, styles.detailLink]}>{d.value}</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View key={d.label} style={styles.detail}>
                <d.icon size={18} color={Colors.primary} />
                <View style={styles.flex}>
                  <Text style={styles.detailLabel}>{d.label}</Text>
                  <Text style={styles.detailValue}>{d.value}</Text>
                </View>
              </View>
            )
          )
        )}
        {doctor.primaryPhone || doctor.email ? <Text style={styles.muted}>The doctor’s phone and email are never shown to patients.</Text> : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexWrap: 'wrap' },
  badges: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flexWrap: 'wrap' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.xs },
  sectionTitle: { ...Typography.h3 },
  name: { ...Typography.h3 },
  specialty: { ...Typography.labelMd, color: Colors.primary, marginTop: 2 },
  meta: { ...Typography.bodySm, marginTop: 2 },
  muted: { ...Typography.bodySm, color: Colors.textMuted },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  bold: { fontWeight: '700', color: Colors.textPrimary },
  link: { ...Typography.labelMd, color: Colors.primary },
  slot: { backgroundColor: Colors.background, borderRadius: Radius.lg, padding: Spacing.md, gap: 4 },
  slotDay: { ...Typography.labelLg, color: Colors.textPrimary, minWidth: 92 },
  slotTime: { ...Typography.bodyMd, color: Colors.textPrimary },
  detail: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: TAP_TARGET },
  detailLabel: { ...Typography.labelSm, color: Colors.textMuted },
  detailValue: { ...Typography.bodyMd, fontWeight: '500', marginTop: 1 },
  detailLink: { color: Colors.primary },
});
