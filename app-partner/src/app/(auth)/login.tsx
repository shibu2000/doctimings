import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, ChevronRight, KeyRound, Lock, Mail, Stethoscope } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { BrandMark } from '../../components/BrandMark';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Notice } from '../../components/Notice';
import { Colors, Radius, Shadow, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../store/AuthContext';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const passwordRef = useRef<TextInput>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    if (!EMAIL.test(email.trim())) return setError('Enter the email address you sign in with.');
    if (!password) return setError('Enter your password.');
    setLoading(true);
    setError(null);
    const result = await login(email.trim(), password);
    setLoading(false);
    if (result.success) router.replace('/(tabs)');
    else setError(result.error || 'Incorrect email or password. Please check and try again.');
  };

  const edit = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    if (error) setError(null);
  };

  return (
    <Screen keyboard contentStyle={styles.content}>
      <View style={styles.brand}>
        <BrandMark />
        <Text style={styles.tagline}>Keep your doctors’ timings right for every patient who checks.</Text>
      </View>

      <Card style={styles.form}>
        <Text style={styles.formTitle} accessibilityRole="header">
          Sign in
        </Text>
        {error ? <Notice tone="error" message={error} /> : null}
        <TextField
          label="Email"
          icon={Mail}
          placeholder="you@example.com"
          value={email}
          onChangeText={edit(setEmail)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={passwordRef}
          label="Password"
          icon={Lock}
          placeholder="Your password"
          value={password}
          onChangeText={edit(setPassword)}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={signIn}
        />
        <Button label="Sign in" iconRight={ArrowRight} onPress={signIn} loading={loading} fullWidth />
        <Button label="Forgot password?" variant="ghost" size="sm" onPress={() => router.push('/(auth)/forgot-password')} />
      </Card>

      <View style={styles.paths}>
        <Text style={styles.pathsTitle}>New to the Partner app?</Text>
        <PathCard
          icon={KeyRound}
          title="I have an access code"
          text="DocTimings or your clinic owner gave you a one-time code. Use it to create your login."
          onPress={() => router.push('/(auth)/activation')}
        />
        <PathCard
          icon={Stethoscope}
          title="I’m a doctor listed on DocTimings"
          text="Claim your profile to update your own leave and timings. We confirm by calling the number on record."
          onPress={() => router.push('/(auth)/claim')}
        />
      </View>

      <Text style={styles.footer}>Listing is free for clinics and doctors. DocTimings is always free for patients.</Text>
    </Screen>
  );
}

const PathCard: React.FC<{ icon: typeof KeyRound; title: string; text: string; onPress: () => void }> = ({ icon: Icon, title, text, onPress }) => (
  <Card onPress={onPress} style={styles.path} accessibilityLabel={`${title}. ${text}`}>
    <View style={styles.pathIcon}>
      <Icon size={20} color={Colors.primary} />
    </View>
    <View style={styles.pathText}>
      <Text style={styles.pathTitle}>{title}</Text>
      <Text style={styles.pathBody}>{text}</Text>
    </View>
    <ChevronRight size={18} color={Colors.textMuted} />
  </Card>
);

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', gap: Spacing.xl, paddingTop: Spacing.xxl },
  brand: { alignItems: 'center', gap: Spacing.md },
  tagline: { ...Typography.bodyMd, color: Colors.textSecondary, textAlign: 'center', maxWidth: 300 },
  form: { gap: Spacing.lg, padding: Spacing.xl, ...Shadow.card },
  formTitle: { ...Typography.h2 },
  paths: { gap: Spacing.sm },
  pathsTitle: { ...Typography.labelMd, color: Colors.textSecondary, marginLeft: Spacing.xs },
  path: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  pathIcon: { width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  pathText: { flex: 1, gap: 2 },
  pathTitle: { ...Typography.labelLg, color: Colors.textPrimary },
  pathBody: { ...Typography.bodySm },
  footer: { ...Typography.bodySm, color: Colors.textMuted, textAlign: 'center' },
});
