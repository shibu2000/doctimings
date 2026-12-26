import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Clock, MapPin, Plus, Search, Stethoscope, X } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Avatar } from '../../components/Avatar';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../../constants/theme';
import { usePartner } from '../../store/PartnerContext';
import { useRefresh } from '../../hooks/useRefresh';
import { sortBySpecialtyOrder, useSpecialties } from '../../hooks/useMeta';
import { doctorSlots, roomsFor, todayStatus, weeklySummary } from '../../utils/schedule';

const ALL = 'All';

export default function DoctorsListScreen() {
  const router = useRouter();
  const { rosterDoctors, schedules, overrides, practiceLocations, currentEstablishment, isDoctor, isRosterReady, refreshDoctors, refreshSchedules, refreshOverrides } =
    usePartner();
  const specialtyOrder = useSpecialties();
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState(ALL);
  const { refreshing, onRefresh } = useRefresh(
    useCallback(() => Promise.all([refreshDoctors(), refreshSchedules(), refreshOverrides()]), [refreshDoctors, refreshSchedules, refreshOverrides])
  );

  const specialties = useMemo(
    () => sortBySpecialtyOrder([...new Set(rosterDoctors.map(d => d.specialty).filter(Boolean))], specialtyOrder),
    [rosterDoctors, specialtyOrder]
  );

  const cards = useMemo(() => {
    if (!currentEstablishment) return [];
    const term = query.trim().toLowerCase();
    return rosterDoctors
      .filter(d => specialty === ALL || d.specialty === specialty)
      .filter(d => !term || [d.fullName, d.specialty, d.qualifications].some(v => v?.toLowerCase().includes(term)))
      .map(d => {
        const slots = doctorSlots(schedules, d.id, currentEstablishment.id);
        return { doctor: d, today: todayStatus(slots, overrides, d.id, currentEstablishment.id), timings: weeklySummary(slots), rooms: roomsFor(slots, practiceLocations) };
      });
  }, [rosterDoctors, schedules, overrides, practiceLocations, currentEstablishment, query, specialty]);

  const clearFilters = () => {
    setQuery('');
    setSpecialty(ALL);
  };

  const subtitle = [currentEstablishment?.name, isRosterReady ? `${rosterDoctors.length} ${rosterDoctors.length === 1 ? 'doctor' : 'doctors'}` : null].filter(Boolean).join(' · ');

  return (
    <Screen
      title="Doctors"
      subtitle={subtitle}
      tab
      refreshing={refreshing}
      onRefresh={onRefresh}
      rightAction={!isDoctor ? <Button label="Add" icon={Plus} size="sm" onPress={() => router.push('/doctor/add')} accessibilityLabel="Add doctor" /> : null}
      headerContent={
        rosterDoctors.length > 0 ? (
          <>
            <View style={styles.search}>
              <Search size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name or specialty"
                placeholderTextColor={Colors.textMuted}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel="Search doctors"
              />
              {query ? (
                <TouchableOpacity style={styles.clear} onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
                  <X size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              ) : null}
            </View>
            {specialties.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} keyboardShouldPersistTaps="handled">
                {[ALL, ...specialties].map(spec => (
                  <Chip key={spec} label={spec} selected={specialty === spec} onPress={() => setSpecialty(spec)} accessibilityLabel={spec === ALL ? 'All specialties' : spec} />
                ))}
              </ScrollView>
            ) : null}
          </>
        ) : null
      }
    >
      {!isRosterReady ? (
        <LoadingState label="Loading doctors…" />
      ) : cards.length === 0 ? (
        rosterDoctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No doctors yet"
            message="Add the doctors who sit here so patients can see their timings."
            actionLabel={isDoctor ? undefined : 'Add doctor'}
            onAction={() => router.push('/doctor/add')}
          />
        ) : (
          <EmptyState icon={Search} title="No matches" message={query ? `No doctor matches “${query}”.` : 'No doctors in this specialty.'} actionLabel="Clear filters" onAction={clearFilters} />
        )
      ) : (
        cards.map(({ doctor, today, timings, rooms }) => (
          <View key={doctor.id} style={styles.card}>
            <TouchableOpacity
              style={styles.cardMain}
              onPress={() => router.push(`/doctor/${doctor.id}`)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`${doctor.fullName}, ${doctor.specialty}, ${today.label}`}
              accessibilityHint="Opens the doctor"
            >
              <View style={styles.cardHeader}>
                <Avatar name={doctor.fullName} size={48} />
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={1}>
                    {doctor.fullName}
                  </Text>
                  <Text style={styles.specialty}>{doctor.specialty}</Text>
                  {doctor.qualifications ? (
                    <Text style={styles.meta} numberOfLines={1}>
                      {doctor.qualifications}
                    </Text>
                  ) : null}
                </View>
                <ChevronRight size={18} color={Colors.textMuted} />
              </View>
              <StatusBadge status={today.status} label={today.label} />
              <View style={styles.details}>
                <View style={styles.detailRow}>
                  <Clock size={14} color={Colors.primary} />
                  <View style={styles.flex}>
                    {timings.length ? (
                      timings.map(t => (
                        <Text key={t} style={styles.detailText}>
                          {t}
                        </Text>
                      ))
                    ) : (
                      <Text style={[styles.detailText, styles.missing]}>No weekly timing added</Text>
                    )}
                  </View>
                </View>
                {rooms.length > 0 ? (
                  <View style={styles.detailRow}>
                    <MapPin size={14} color={Colors.textSecondary} />
                    <Text style={[styles.detailText, styles.flex]}>{rooms.join(', ')}</Text>
                  </View>
                ) : null}
                {today.detail && today.status !== 'unknown' ? <Text style={styles.todayDetail}>Today: {today.detail}</Text> : null}
              </View>
            </TouchableOpacity>
            <View style={styles.actions}>
              <Button
                label="Weekly timing"
                size="sm"
                variant="secondary"
                style={styles.flex}
                onPress={() => router.push(`/doctor/schedule/${doctor.id}`)}
                accessibilityLabel={`Weekly timing for ${doctor.fullName}`}
              />
              <Button
                label="Changes & leave"
                size="sm"
                variant="secondary"
                style={styles.flex}
                onPress={() => router.push(`/doctor/overrides/${doctor.id}`)}
                accessibilityLabel={`Changes and leave for ${doctor.fullName}`}
              />
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingLeft: Spacing.md,
    minHeight: TAP_TARGET,
  },
  searchInput: { flex: 1, ...Typography.bodyLg, color: Colors.textPrimary, paddingVertical: 0, minHeight: TAP_TARGET - 2 },
  clear: { width: TAP_TARGET, height: TAP_TARGET, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  cardMain: { padding: Spacing.lg, gap: Spacing.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  name: { ...Typography.h4 },
  specialty: { ...Typography.labelMd, color: Colors.primary, marginTop: 2 },
  meta: { ...Typography.bodySm, color: Colors.textMuted, marginTop: 2 },
  details: { backgroundColor: Colors.background, borderRadius: Radius.lg, padding: Spacing.md, gap: 6 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  detailText: { ...Typography.bodySm, color: Colors.textSecondary },
  missing: { color: Colors.textMuted, fontStyle: 'italic' },
  todayDetail: { ...Typography.labelMd, color: Colors.textPrimary },
  actions: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
});
