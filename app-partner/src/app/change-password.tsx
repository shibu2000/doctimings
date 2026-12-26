import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, Circle, Lock } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { Notice } from '../components/Notice';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { api } from '../services/api';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const longEnough = next.length >= 8;
  const matches = Boolean(next) && next === confirm;

  const edit = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    if (error) setError(null);
  };

  const submit = async () => {
    if (!current) return setError('Enter your current password.');
    if (!longEnough) return setError('Your new password must be at least 8 characters.');
    if (!matches) return setError('Type the same new password twice.');
    setSaving(true);
    const res = await api.changePassword(current, next);
    setSaving(false);
    if (!res.success) {
      setError(res.error?.message || 'Could not change the password. Please try again.');
      return;
    }
    Alert.alert('Password changed', 'Other devices signed in with your old password are now signed out.', [{ text: 'OK', onPress: () => router.back() }]);
  };

  const rules = [
    { ok: longEnough, label: 'At least 8 characters' },
    { ok: matches, label: 'Both new passwords match' },
  ];

  return (
    <Screen title="Change password" keyboard>
      <Card style={styles.card}>
        <Text style={styles.intro}>Choose a password you don’t use anywhere else.</Text>
        <TextField label="Current password" icon={Lock} value={current} onChangeText={edit(setCurrent)} secureTextEntry autoComplete="current-password" textContentType="password" />
        <TextField label="New password" icon={Lock} value={next} onChangeText={edit(setNext)} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="At least 8 characters" />
        <TextField label="Confirm new password" icon={Lock} value={confirm} onChangeText={edit(setConfirm)} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
        <View style={styles.rules}>
          {rules.map(r => (
            <View key={r.label} style={styles.rule} accessible accessibilityLabel={`${r.label}: ${r.ok ? 'done' : 'not yet'}`}>
              {r.ok ? <CheckCircle2 size={16} color={Colors.success} /> : <Circle size={16} color={Colors.textMuted} />}
              <Text style={[styles.ruleText, r.ok && styles.ruleOk]}>{r.label}</Text>
            </View>
          ))}
        </View>
      </Card>
      {error ? <Notice tone="error" message={error} /> : null}
      <Button label="Update password" onPress={submit} loading={saving} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  intro: { ...Typography.bodyMd, color: Colors.textSecondary },
  rules: { backgroundColor: Colors.background, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.xs },
  rule: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  ruleText: { ...Typography.bodySm },
  ruleOk: { color: Colors.successText, fontWeight: '600' },
});
