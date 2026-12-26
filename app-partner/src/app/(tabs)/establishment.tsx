import React, { useCallback, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BadgeCheck, BarChart3, Building2, ClipboardCheck, DoorOpen, FileText, Globe, MapPin, Pencil, Phone, Printer, Stethoscope, User, Users } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card, CardHeader, SectionLabel } from '../../components/Card';
import { Button } from '../../components/Button';
import { Avatar } from '../../components/Avatar';
import { Sheet } from '../../components/Sheet';
import { TextField } from '../../components/TextField';
import { MenuGroup, MenuRow } from '../../components/MenuRow';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { LiveUpsell } from '../../components/LiveUpsell';
import { ShareActions } from '../../components/ShareActions';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../../constants/theme';
import { usePartner } from '../../store/PartnerContext';
import { useRefresh } from '../../hooks/useRefresh';
import { api, EstablishmentEdit } from '../../services/api';
import { formatLastChecked } from '../../utils/date';
import { PlanState, planSummary, upgradeContact } from '../../utils/plan';
import { clinicUrl, isPubliclyVisible, posterUrl } from '../../utils/publicUrls';
import { clinicShareMessage, openLink } from '../../utils/share';

const PLAN_TONE: Record<PlanState, { bg: string; fg: string; label: string }> = {
  free: { bg: Colors.surfaceVariant, fg: Colors.textSecondary, label: 'Free' },
  active: { bg: Colors.successLight, fg: Colors.successText, label: 'Partner' },
  expiring: { bg: Colors.warningLight, fg: Colors.warningText, label: 'Renew soon' },
  expired: { bg: Colors.errorLight, fg: Colors.errorText, label: 'Expired' },
};

const STATUS_TEXT = {
  Verified: 'Patients nearby can find this listing and see your doctors’ timings.',
  'Needs Review': 'DocTimings is reviewing recent changes to this listing.',
  Pending: 'This listing is waiting for verification by DocTimings.',
} as const;

const EDITABLE: { key: keyof EstablishmentEdit; label: string; icon: typeof Phone; multiline?: boolean; keyboard?: 'phone-pad' }[] = [
  { key: 'phone', label: 'Phone', icon: Phone, keyboard: 'phone-pad' },
  { key: 'address', label: 'Address', icon: MapPin, multiline: true },
  { key: 'proprietorName', label: 'Proprietor name', icon: User },
  { key: 'licenseNumber', label: 'Licence number', icon: FileText },
];

export default function EstablishmentScreen() {
  const router = useRouter();
  const { currentEstablishment: place, practiceLocations, rosterDoctors, isDoctor, canManagePeople, refreshAll } = usePartner();
  const [editing, setEditing] = useState<Required<EstablishmentEdit> | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { refreshing, onRefresh } = useRefresh(useCallback(() => refreshAll(), [refreshAll]));

  if (!place) {
    return (
      <Screen title={isDoctor ? 'Places' : 'Establishment'} tab refreshing={refreshing} onRefresh={onRefresh}>
        <EmptyState icon={Building2} title="No establishment linked" message="This account is not linked to any establishment yet. Pull down to check again." />
      </Screen>
    );
  }

  const startEdit = () => {
    setAddressError(null);
    setEditing({ phone: place.phone ?? '', address: place.address ?? '', proprietorName: place.proprietorName ?? '', licenseNumber: place.licenseNumber ?? '' });
  };

  const save = async () => {
    if (!editing) return;
    if (editing.address.trim().length < 3) {
      setAddressError('Address is required.');
      return;
    }
    setSaving(true);
    const res = await api.updateEstablishment(place.id, {
      phone: editing.phone.trim(),
      address: editing.address.trim(),
      proprietorName: editing.proprietorName.trim(),
      licenseNumber: editing.licenseNumber.trim(),
    });
    setSaving(false);
    if (!res.success) {
      Alert.alert('Not saved', res.error?.message || 'Please try again.');
      return;
    }
    setEditing(null);
    await refreshAll();
  };

  const plan = planSummary(place);
  const planTone = PLAN_TONE[plan.state];
  const renewContact = plan.state === 'expiring' ? upgradeContact(place.name) : null;
  const area = [place.subDistrict, place.district].filter(Boolean).join(', ');
  const facts = [
    { icon: MapPin, label: 'Address', value: [place.address, place.pinCode].filter(Boolean).join(' · ') },
    { icon: Phone, label: 'Phone', value: place.phone, href: place.phone ? `tel:${place.phone.replace(/\s+/g, '')}` : undefined },
    { icon: User, label: 'Proprietor', value: place.proprietorName },
    { icon: FileText, label: 'Licence number', value: place.licenseNumber },
  ].filter(f => f.value);
  const showInsights = !isDoctor && Boolean(place.memberRole);
  const publicUrl = clinicUrl(place);
  const listed = isPubliclyVisible(place, 'establishment');

  return (
    <Screen
      title={isDoctor ? 'Place' : 'Establishment'}
      tab
      refreshing={refreshing}
      onRefresh={onRefresh}
      overlay={
        <Sheet visible={Boolean(editing)} title="Edit details" subtitle={place.name} onClose={() => setEditing(null)}>
          {editing
            ? EDITABLE.map(f => (
                <TextField
                  key={f.key}
                  label={f.label}
                  icon={f.icon}
                  value={editing[f.key]}
                  onChangeText={v => {
                    setEditing(e => (e ? { ...e, [f.key]: v } : e));
                    if (f.key === 'address') setAddressError(null);
                  }}
                  keyboardType={f.keyboard}
                  multiline={f.multiline}
                  error={f.key === 'address' ? addressError : undefined}
                />
              ))
            : null}
          <Button label="Save details" onPress={save} loading={saving} fullWidth />
        </Sheet>
      }
    >
      <Card>
        <View style={styles.identity}>
          <Avatar name={place.name} size={56} square />
          <View style={styles.flex}>
            <Text style={styles.name}>{place.name}</Text>
            <Text style={styles.meta}>{[place.type, area].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>
        <View style={styles.badges}>
          {place.isActive ? <StatusBadge status="active" label="Listed for patients" /> : <StatusBadge status="unknown" label="Hidden from patients" />}
          {place.verificationStatus === 'Verified' ? (
            <StatusBadge status="verified" />
          ) : (
            <StatusBadge status="pending" label={place.verificationStatus === 'Needs Review' ? 'Under review' : 'Pending verification'} />
          )}
        </View>
        <Text style={styles.body}>
          {place.isActive ? STATUS_TEXT[place.verificationStatus] ?? STATUS_TEXT.Pending : 'This listing is not shown to patients right now. Contact DocTimings to reactivate it.'}
        </Text>
      </Card>

      <Card>
        <CardHeader title="Your public page" icon={Globe} />
        {listed ? (
          <>
            <Text style={styles.body}>Share your doctors’ timings with patients, or print a poster with a QR code for your counter.</Text>
            <Text style={styles.link} numberOfLines={1} selectable>
              {publicUrl}
            </Text>
            <ShareActions message={clinicShareMessage(publicUrl)} subject="your public page" />
            <View style={styles.row}>
              <Button label="Open page" icon={Globe} variant="secondary" size="sm" onPress={() => openLink(publicUrl)} style={styles.flex} />
              <Button label="Print poster" icon={Printer} variant="secondary" size="sm" onPress={() => openLink(posterUrl(place))} style={styles.flex} />
            </View>
          </>
        ) : (
          <Text style={styles.body}>Your public page and poster become available once this listing is shown to patients.</Text>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Plan"
          icon={BadgeCheck}
          action={
            <View style={[styles.pill, { backgroundColor: planTone.bg }]}>
              <Text style={[styles.pillText, { color: planTone.fg }]}>{planTone.label}</Text>
            </View>
          }
        />
        <Text style={styles.planName}>{plan.name}</Text>
        <Text style={styles.body}>{plan.detail}</Text>
        {renewContact ? (
          <Button label={`${renewContact.label} to renew`} variant="secondary" onPress={() => Linking.openURL(renewContact.href).catch(() => undefined)} fullWidth />
        ) : null}
      </Card>

      {plan.state === 'free' || plan.state === 'expired' ? <LiveUpsell placeName={place.name} expired={plan.state === 'expired'} compact /> : null}

      <Card>
        <CardHeader
          title="Details"
          action={canManagePeople ? <Button label="Edit" icon={Pencil} variant="ghost" size="sm" onPress={startEdit} accessibilityLabel="Edit establishment details" /> : null}
        />
        {facts.length === 0 ? (
          <Text style={styles.body}>No contact details on file yet.</Text>
        ) : (
          facts.map(f =>
            f.href ? (
              <TouchableOpacity
                key={f.label}
                style={styles.fact}
                onPress={() => Linking.openURL(f.href!).catch(() => undefined)}
                accessibilityRole="link"
                accessibilityLabel={`${f.label}: ${f.value}. Call`}
              >
                <f.icon size={18} color={Colors.primary} />
                <View style={styles.flex}>
                  <Text style={styles.factLabel}>{f.label}</Text>
                  <Text style={[styles.factValue, styles.factLink]}>{f.value}</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View key={f.label} style={styles.fact}>
                <f.icon size={18} color={Colors.primary} />
                <View style={styles.flex}>
                  <Text style={styles.factLabel}>{f.label}</Text>
                  <Text style={styles.factValue}>{f.value}</Text>
                </View>
              </View>
            )
          )
        )}
        <Text style={styles.muted}>Name, type and map location can only be changed by DocTimings.</Text>
      </Card>

      {!isDoctor ? (
        <>
          <SectionLabel>Manage</SectionLabel>
          <MenuGroup>
            {showInsights ? <MenuRow icon={BarChart3} title="Insights" description="How patients use your listing" onPress={() => router.push('/insights')} /> : null}
            <MenuRow icon={ClipboardCheck} title="Check your details" description={formatLastChecked(place.updatedAt)} onPress={() => router.push('/updates-verification')} />
            <MenuRow
              icon={Stethoscope}
              title="Doctors"
              description={rosterDoctors.length ? `${rosterDoctors.length} on the roster` : 'No doctors added yet'}
              onPress={() => router.push('/(tabs)/doctors')}
            />
            <MenuRow
              icon={DoorOpen}
              title="Rooms"
              description={practiceLocations.length ? `${practiceLocations.length} ${practiceLocations.length === 1 ? 'room' : 'rooms'}` : 'No rooms added yet'}
              onPress={() => router.push('/practice-locations')}
            />
            {canManagePeople ? <MenuRow icon={Users} title="Counter team" description="Invite or remove counter staff" onPress={() => router.push('/team')} /> : null}
          </MenuGroup>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  name: { ...Typography.h3 },
  meta: { ...Typography.bodySm, marginTop: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  muted: { ...Typography.bodySm, color: Colors.textMuted },
  pill: { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  pillText: { ...Typography.labelSm },
  link: { ...Typography.bodySm, color: Colors.primary },
  row: { flexDirection: 'row', gap: Spacing.sm },
  planName: { ...Typography.labelLg, color: Colors.textPrimary },
  fact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: TAP_TARGET },
  factLabel: { ...Typography.labelSm, color: Colors.textMuted },
  factValue: { ...Typography.bodyMd, marginTop: 1 },
  factLink: { color: Colors.primary, fontWeight: '600' },
});
