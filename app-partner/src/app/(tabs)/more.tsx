import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BarChart3, Building2, DoorOpen, HelpCircle, KeyRound, LogOut, ShieldCheck, User, Users } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card, SectionLabel } from '../../components/Card';
import { MenuGroup, MenuRow } from '../../components/MenuRow';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Colors, Radius, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../store/AuthContext';
import { usePartner } from '../../store/PartnerContext';
import { daysSince } from '../../utils/date';
import { STALE_AFTER_DAYS } from '../../utils/schedule';
import { ROLE_LABEL } from '../../utils/text';

export default function MoreScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { currentEstablishment, rosterDoctors, isDoctor, canManagePeople, accessRole } = usePartner();
  const toCheck =
    rosterDoctors.filter(d => (daysSince(d.updatedAt) ?? STALE_AFTER_DAYS) >= STALE_AFTER_DAYS).length +
    (!isDoctor && currentEstablishment && (daysSince(currentEstablishment.updatedAt) ?? STALE_AFTER_DAYS) >= STALE_AFTER_DAYS ? 1 : 0);
  const showInsights = !isDoctor && Boolean(currentEstablishment?.memberRole);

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

  return (
    <Screen title="More" tab>
      <Card onPress={() => router.push('/profile')} style={styles.profile} accessibilityLabel={`${user?.name ?? 'Profile'}, ${accessRole ? ROLE_LABEL[accessRole] : ''}`} accessibilityHint="Opens your profile">
        <View style={styles.profileRow}>
          <Avatar name={user?.name ?? ''} size={48} />
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>
              {user?.name}
            </Text>
            <Text style={styles.meta}>{accessRole ? ROLE_LABEL[accessRole] : ''}</Text>
          </View>
        </View>
        {currentEstablishment ? (
          <View style={styles.place}>
            <Building2 size={16} color={Colors.primary} />
            <Text style={styles.placeText} numberOfLines={1}>
              {[currentEstablishment.name, currentEstablishment.subDistrict].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ) : null}
      </Card>

      <SectionLabel>Account</SectionLabel>
      <MenuGroup>
        <MenuRow icon={User} title="Profile" description="Your name, contact and role" onPress={() => router.push('/profile')} />
        <MenuRow icon={KeyRound} title="Change password" description="Keep your account secure" onPress={() => router.push('/change-password')} />
      </MenuGroup>

      <SectionLabel>{isDoctor ? 'Your listing' : 'Establishment'}</SectionLabel>
      <MenuGroup>
        {showInsights ? <MenuRow icon={BarChart3} title="Insights" description="Views, calls, directions and shares" onPress={() => router.push('/insights')} /> : null}
        <MenuRow
          icon={ShieldCheck}
          title="Check your details"
          description="Confirm timings and contact details are correct"
          badge={toCheck > 0 ? `${toCheck} to check` : undefined}
          onPress={() => router.push('/updates-verification')}
        />
        {!isDoctor ? <MenuRow icon={DoorOpen} title="Rooms" description="Chambers and rooms where doctors sit" onPress={() => router.push('/practice-locations')} /> : null}
        {canManagePeople ? <MenuRow icon={Users} title="Counter team" description="Invite or remove counter staff" onPress={() => router.push('/team')} /> : null}
      </MenuGroup>

      <SectionLabel>Support</SectionLabel>
      <MenuGroup>
        <MenuRow icon={HelpCircle} title="Help & support" description="Common questions and how to reach us" onPress={() => router.push('/help-support')} />
      </MenuGroup>

      <Button label="Sign out" icon={LogOut} variant="destructive" onPress={confirmLogout} fullWidth style={styles.logout} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  profile: { gap: Spacing.md },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  name: { ...Typography.h3 },
  meta: { ...Typography.bodySm, marginTop: 2 },
  place: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.background, borderRadius: Radius.lg, padding: Spacing.sm },
  placeText: { ...Typography.labelMd, color: Colors.textPrimary, flex: 1 },
  logout: { marginTop: Spacing.md },
});
