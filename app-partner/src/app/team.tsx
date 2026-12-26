import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertCircle, KeyRound, Phone, Share2, User, UserMinus, UserPlus, Users, XCircle } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { Card, SectionLabel } from '../components/Card';
import { Button } from '../components/Button';
import { Avatar } from '../components/Avatar';
import { Notice } from '../components/Notice';
import { Sheet } from '../components/Sheet';
import { TextField } from '../components/TextField';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../constants/theme';
import { api } from '../services/api';
import { usePartner } from '../store/PartnerContext';
import { CreatedInvite, TeamView } from '../types';

const formatDay = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function TeamScreen() {
  const { currentEstablishment, canManagePeople } = usePartner();
  const [team, setTeam] = useState<TeamView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [created, setCreated] = useState<CreatedInvite | null>(null);

  const load = useCallback(async () => {
    if (!currentEstablishment || !canManagePeople) return;
    const res = await api.getTeam(currentEstablishment.id);
    if (res.success && res.data) {
      setTeam(res.data);
      setError(null);
    } else {
      setError(res.error?.message || 'Could not load the team.');
    }
  }, [currentEstablishment, canManagePeople]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (!currentEstablishment) return null;

  if (!canManagePeople) {
    return (
      <Screen title="Counter team">
        <EmptyState icon={Users} title="Owners only" message={`Only the owner of ${currentEstablishment.name} can add or remove counter staff.`} />
      </Screen>
    );
  }

  const closeSheet = () => {
    setInviting(false);
    setCreated(null);
  };

  const openInvite = () => {
    setName('');
    setPhone('');
    setProblem(null);
    setCreated(null);
    setInviting(true);
  };

  const sendInvite = async () => {
    if (name.trim().length < 2 || phone.replace(/\D/g, '').length < 10) {
      setProblem('Enter the person’s name and 10-digit mobile number.');
      return;
    }
    setSending(true);
    const res = await api.inviteStaff(currentEstablishment.id, { name: name.trim(), phone: phone.trim() });
    setSending(false);
    if (!res.success || !res.data) {
      setProblem(res.error?.message || 'Could not create the code.');
      return;
    }
    setCreated(res.data);
    load();
  };

  const shareCode = (invite: CreatedInvite) =>
    Share.share({
      message: `Your DocTimings Partner code for ${currentEstablishment.name} is ${invite.code}. Open the DocTimings Partner app, tap "I have an access code" and enter it. It works once and expires on ${formatDay(invite.invitation.expiresAt)}.`,
    });

  const confirmRemove = (memberId: string, memberName: string) =>
    Alert.alert(`Remove ${memberName}?`, 'They will be signed out of this establishment straight away.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const res = await api.removeMember(currentEstablishment.id, memberId);
          if (!res.success) Alert.alert('Not removed', res.error?.message || 'Please try again.');
          load();
        },
      },
    ]);

  const cancelInvite = (id: string, person: string) =>
    Alert.alert(`Cancel ${person}’s code?`, 'The code will stop working.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel code',
        style: 'destructive',
        onPress: async () => {
          const res = await api.cancelInvite(id);
          if (!res.success) Alert.alert('Not cancelled', res.error?.message || 'Please try again.');
          load();
        },
      },
    ]);

  return (
    <Screen
      title="Counter team"
      subtitle={currentEstablishment.name}
      refreshing={refreshing}
      onRefresh={onRefresh}
      overlay={
        <Sheet visible={inviting} title={created ? `Code for ${created.invitation.name}` : 'Add counter staff'} onClose={closeSheet}>
          {created ? (
            <>
              <View style={styles.codeBox}>
                <KeyRound size={24} color={Colors.primary} />
                <Text style={styles.code} selectable accessibilityLabel={`Code ${created.code.split('').join(' ')}`}>
                  {created.code}
                </Text>
              </View>
              <Text style={styles.body}>Works once and expires on {formatDay(created.invitation.expiresAt)}. This is the only time it is shown, so send it now.</Text>
              <Button label="Send by WhatsApp or SMS" icon={Share2} onPress={() => shareCode(created)} fullWidth />
              <Button label="Done" variant="secondary" onPress={closeSheet} fullWidth />
            </>
          ) : (
            <>
              <TextField label="Name" icon={User} value={name} onChangeText={v => {
                  setName(v);
                  setProblem(null);
                }} placeholder="Full name" autoComplete="name" />
              <TextField
                label="Mobile number"
                icon={Phone}
                value={phone}
                onChangeText={v => {
                  setPhone(v);
                  setProblem(null);
                }}
                keyboardType="phone-pad"
                placeholder="10-digit mobile"
              />
              {problem ? <Notice tone="error" message={problem} /> : null}
              <Button label="Create code" onPress={sendInvite} loading={sending} fullWidth />
            </>
          )}
        </Sheet>
      }
    >
      {error && !team ? (
        <EmptyState icon={AlertCircle} title="Couldn’t load the team" message={error} actionLabel="Try again" onAction={onRefresh} actionLoading={refreshing} tone="error" />
      ) : !team ? (
        <LoadingState />
      ) : (
        <>
          {error ? <Notice tone="warning" message={error} /> : null}
          <SectionLabel>People with access ({team.members.length})</SectionLabel>
          <Card style={styles.list}>
            {team.members.map((m, i) => (
              <View key={m.id} style={[styles.row, i > 0 && styles.divider]}>
                <Avatar name={m.name} size={40} />
                <View style={styles.flex}>
                  <Text style={styles.name}>{m.name}</Text>
                  <Text style={styles.meta}>
                    {m.role === 'Owner' ? 'Owner' : 'Counter staff'}
                    {m.phone ? ` · ${m.phone}` : ''}
                  </Text>
                </View>
                {m.role === 'Staff' ? (
                  <TouchableOpacity style={styles.iconButton} onPress={() => confirmRemove(m.id, m.name)} accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`}>
                    <UserMinus size={20} color={Colors.error} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </Card>
          {team.invitations.length ? (
            <>
              <SectionLabel>Codes not used yet ({team.invitations.length})</SectionLabel>
              <Card style={styles.list}>
                {team.invitations.map((inv, i) => (
                  <View key={inv.id} style={[styles.row, i > 0 && styles.divider]}>
                    <View style={styles.pendingIcon}>
                      <KeyRound size={18} color={Colors.warningText} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.name}>{inv.name}</Text>
                      <Text style={styles.meta}>Expires {formatDay(inv.expiresAt)}</Text>
                    </View>
                    <TouchableOpacity style={styles.iconButton} onPress={() => cancelInvite(inv.id, inv.name)} accessibilityRole="button" accessibilityLabel={`Cancel code for ${inv.name}`}>
                      <XCircle size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </Card>
            </>
          ) : null}
        </>
      )}
      <Button label="Add counter staff" icon={UserPlus} onPress={openInvite} fullWidth />
      <Text style={styles.hint}>Counter staff can update doctors, timing, leave and live status. Only you can add or remove people.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingVertical: Spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: TAP_TARGET + 12, paddingVertical: Spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  name: { ...Typography.labelLg, color: Colors.textPrimary },
  meta: { ...Typography.bodySm, marginTop: 2 },
  pendingIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.warningLight, alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: TAP_TARGET, height: TAP_TARGET, alignItems: 'center', justifyContent: 'center', marginRight: -Spacing.sm },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  hint: { ...Typography.bodySm, textAlign: 'center' },
  codeBox: { alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.primaryMuted, borderRadius: Radius.lg, paddingVertical: Spacing.xl },
  code: { fontSize: 30, lineHeight: 38, fontWeight: '800', letterSpacing: 4, color: Colors.primaryDark },
});
