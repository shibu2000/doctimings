import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { KeyRound, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../store/AuthContext';

type Field = 'code' | 'name' | 'phone' | 'email' | 'password' | 'confirm';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AccountActivationScreen() {
  const router = useRouter();
  const { activate } = useAuth();
  const [form, setForm] = useState<Record<Field, string>>({ code: '', name: '', phone: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (key: Field) => (value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    if (form.code.replace(/[^A-Za-z0-9]/g, '').length < 10) next.code = 'Enter the full 10-character code.';
    if (form.name.trim().length < 2) next.name = 'Enter your name.';
    if (form.phone.replace(/\D/g, '').length < 10) next.phone = 'Enter a 10-digit mobile number.';
    if (!EMAIL.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.password !== form.confirm) next.confirm = 'The two passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate()) return;
    setLoading(true);
    const result = await activate({
      code: form.code.trim(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      password: form.password,
    });
    setLoading(false);
    if (result.success) router.replace('/(tabs)');
    else setFailure(result.error || 'Could not activate. Check the code and try again.');
  };

  return (
    <Screen title="Activate with a code" keyboard>
      <Notice
        icon={ShieldCheck}
        message="Enter the one-time code from DocTimings or your clinic owner. Already have a Partner login? Use the same email and password to add this access to it."
      />
      <Card style={styles.card}>
        <Text style={styles.section}>Your code</Text>
        <TextField
          label="Access code"
          icon={KeyRound}
          placeholder="e.g. K7Q2M-9XDHA"
          value={form.code}
          onChangeText={set('code')}
          autoCapitalize="characters"
          autoCorrect={false}
          error={errors.code}
        />
      </Card>
      <Card style={styles.card}>
        <Text style={styles.section}>About you</Text>
        <TextField label="Your name" icon={User} placeholder="Full name" value={form.name} onChangeText={set('name')} autoComplete="name" error={errors.name} />
        <TextField label="Mobile number" icon={Phone} placeholder="10-digit mobile" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" error={errors.phone} />
      </Card>
      <Card style={styles.card}>
        <Text style={styles.section}>Your login</Text>
        <TextField
          label="Email"
          icon={Mail}
          placeholder="you@example.com"
          value={form.email}
          onChangeText={set('email')}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          hint="You sign in with this email."
          error={errors.email}
        />
        <TextField
          label="Password"
          icon={Lock}
          placeholder="At least 8 characters"
          value={form.password}
          onChangeText={set('password')}
          secureTextEntry
          autoComplete="new-password"
          error={errors.password}
        />
        <TextField
          label="Confirm password"
          icon={Lock}
          placeholder="Type it again"
          value={form.confirm}
          onChangeText={set('confirm')}
          secureTextEntry
          autoComplete="new-password"
          error={errors.confirm}
        />
      </Card>
      {failure ? <Notice tone="error" message={failure} /> : null}
      <Button label="Activate and sign in" onPress={submit} loading={loading} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  section: { ...Typography.labelSm, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8 },
});
