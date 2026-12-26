import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, KeyRound, LogOut, Mail, Phone, ShieldCheck } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { Card, CardHeader } from '../components/Card';
import { Button } from '../components/Button';
import { Avatar } from '../components/Avatar';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../constants/theme';
import { useAuth } from '../store/AuthContext';
import { usePartner } from '../store/PartnerContext';
import { ROLE_LABEL } from '../utils/text';
import { AccessRole } from '../types';

const ROLE_DETAIL: Record<AccessRole, string> = {
  Owner: 'Owner, can manage counter staff',
  Staff: 'Counter staff',
  Doctor: 'Doctor, manages own profile and timing',
};

export default function MyProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { currentEstablishment, accessRole } = usePartner();

  const confirmLogout = () =>
    Alert.alert('Sign out?', 'You will need your email and password to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);

  const rows = [
    { icon: Mail, label: 'Email', value: user?.email || 'Not provided' },
    { icon: Phone, label: 'Mobile', value: user?.phone || 'Not provided' },
    { icon: ShieldCheck, label: 'Access', value: accessRole ? ROLE_DETAIL[accessRole] : '' },
  ];

  return (
    <Screen title="Profile">
      <Card style={styles.identity}>
        <Avatar name={user?.name ?? ''} size={56} />
        <View style={styles.flex}>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.meta}>{accessRole ? ROLE_LABEL[accessRole] : ''}</Text>
        </View>
      </Card>

      <Card>
        <CardHeader title="Contact & access" />
        {rows.map(r => (
          <View key={r.label} style={styles.row} accessible accessibilityLabel={`${r.label}: ${r.value}`}>
            <r.icon size={18} color={Colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.label}>{r.label}</Text>
              <Text style={styles.value}>{r.value}</Text>
            </View>
          </View>
        ))}
      </Card>

      {currentEstablishment ? (
        <Card>
          <CardHeader title="Current establishment" />
          <View style={styles.place}>
            <Building2 size={22} color={Colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.placeName}>{currentEstablishment.name}</Text>
              {currentEstablishment.address ? <Text style={styles.meta}>{currentEstablishment.address}</Text> : null}
            </View>
          </View>
        </Card>
      ) : null}

      <Button label="Change password" icon={KeyRound} variant="secondary" onPress={() => router.push('/change-password')} fullWidth />
      <Button label="Sign out" icon={LogOut} variant="destructive" onPress={confirmLogout} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  name: { ...Typography.h3 },
  meta: { ...Typography.bodySm, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: TAP_TARGET },
  label: { ...Typography.labelSm, color: Colors.textMuted },
  value: { ...Typography.bodyMd, fontWeight: '500', marginTop: 1 },
  place: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.background, padding: Spacing.md, borderRadius: Radius.lg },
  placeName: { ...Typography.labelLg, color: Colors.textPrimary },
});
