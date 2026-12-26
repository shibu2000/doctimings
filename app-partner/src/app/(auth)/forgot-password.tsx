import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, KeyRound, Stethoscope, Users } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Colors, Radius, Spacing, Typography } from '../../constants/theme';
import { SUPPORT } from '../../constants/support';

const STEPS = [
  { icon: Users, title: 'Counter staff', text: 'Ask your clinic owner to remove you and send a new code, or contact DocTimings.' },
  { icon: Building2, title: 'Clinic owners', text: 'Contact DocTimings. After we confirm it’s you by calling the number on record, we set a temporary password.' },
  { icon: Stethoscope, title: 'Doctors', text: 'Contact DocTimings the same way. Change the temporary password from More → Change password.' },
];

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const contact = SUPPORT.phone
    ? { label: 'Call DocTimings', href: `tel:${SUPPORT.phone.replace(/\s+/g, '')}` }
    : SUPPORT.whatsapp
      ? { label: 'WhatsApp DocTimings', href: `https://wa.me/${SUPPORT.whatsapp.replace(/[^0-9]/g, '')}` }
      : SUPPORT.email
        ? { label: 'Email DocTimings', href: `mailto:${SUPPORT.email}?subject=${encodeURIComponent('Partner app password reset')}` }
        : null;

  return (
    <Screen title="Forgot password">
      <Card style={styles.hero}>
        <View style={styles.icon}>
          <KeyRound size={28} color={Colors.primary} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Get a new password
        </Text>
        <Text style={styles.body}>For your safety, passwords are reset by a person, not by email.</Text>
      </Card>
      <Card style={styles.steps}>
        {STEPS.map(s => (
          <View key={s.title} style={styles.step}>
            <s.icon size={18} color={Colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.body}>{s.text}</Text>
            </View>
          </View>
        ))}
      </Card>
      {contact ? <Button label={contact.label} onPress={() => Linking.openURL(contact.href).catch(() => undefined)} fullWidth /> : null}
      <Button label="Back to sign in" variant={contact ? 'secondary' : 'primary'} onPress={() => router.replace('/(auth)/login')} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.xl },
  icon: { width: 64, height: 64, borderRadius: Radius.full, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  title: { ...Typography.h2, textAlign: 'center' },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  steps: { gap: Spacing.lg },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  stepTitle: { ...Typography.labelLg, color: Colors.textPrimary, marginBottom: 2 },
});
