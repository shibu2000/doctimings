import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, ChevronRight, FileCheck, Mail, MessageSquare, Phone, Search, ShieldCheck, User, UserSearch } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { Colors, Spacing, TAP_TARGET, Typography } from '../../constants/theme';
import { api } from '../../services/api';
import { Doctor } from '../../types';

type Field = 'name' | 'phone' | 'email' | 'registration' | 'message';

export default function ClaimProfileScreen() {
  const router = useRouter();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<Doctor[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState<Record<Field, string>>({ name: '', phone: '', email: '', registration: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const query = term.trim();
    if (query.length < 3) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }
    let alive = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      const res = await api.searchDirectory(query);
      if (!alive) return;
      setSearching(false);
      setSearched(query);
      setResults(res.success && res.data ? res.data : []);
      setSearchError(res.success ? null : res.error?.message || 'Search is not available right now.');
    }, 350);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [term]);

  const set = (key: Field) => (value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const pick = (d: Doctor) => {
    setDoctor(d);
    setForm(f => ({ ...f, name: d.fullName }));
    setErrors({});
    setFailure(null);
  };

  const submit = async () => {
    if (!doctor) return;
    const next: Partial<Record<Field, string>> = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name.';
    if (form.phone.replace(/\D/g, '').length < 10) next.phone = 'Enter a 10-digit mobile number.';
    if (form.registration.trim().length < 3) next.registration = 'Enter your medical registration number.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setFailure(null);
    setSending(true);
    const res = await api.submitClaim(doctor.id, {
      claimantName: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      registrationNumber: form.registration.trim(),
      message: form.message.trim() || undefined,
    });
    setSending(false);
    if (res.success) setSent(true);
    else setFailure(res.error?.message || 'Could not send the request. Please try again.');
  };

  if (sent) {
    return (
      <Screen title="Claim your profile">
        <Card style={styles.done}>
          <View style={styles.doneIcon}>
            <CheckCircle2 size={32} color={Colors.successText} />
          </View>
          <Text style={styles.doneTitle} accessibilityRole="header">
            Request sent
          </Text>
          <Text style={styles.doneBody}>
            DocTimings will call the phone number on record for {doctor?.fullName} to confirm it’s you. You’ll then get a one-time code. Use “I have an access code” on the sign-in screen to create your login.
          </Text>
          <Button label="Back to sign in" onPress={() => router.replace('/(auth)/login')} fullWidth />
        </Card>
      </Screen>
    );
  }

  if (!doctor) {
    return (
      <Screen title="Claim your profile" keyboard>
        <Notice icon={ShieldCheck} message="Find your listing first. Only the real doctor can claim a profile, and we verify every request by phone." />
        <Card style={styles.card}>
          <TextField label="Your name as listed" icon={Search} value={term} onChangeText={setTerm} placeholder="e.g. Amit Das" autoFocus autoCorrect={false} returnKeyType="search" hint="Type at least 3 letters." />
          {searching ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
          {searchError ? <Notice tone="error" message={searchError} /> : null}
          {results.map(d => (
            <TouchableOpacity
              key={d.id}
              style={styles.result}
              onPress={() => pick(d)}
              accessibilityRole="button"
              accessibilityLabel={`${d.fullName}, ${d.specialty}. Claim this profile`}
            >
              <Avatar name={d.fullName} size={40} />
              <View style={styles.flex}>
                <Text style={styles.resultName}>{d.fullName}</Text>
                <Text style={styles.resultMeta} numberOfLines={1}>
                  {[d.specialty, d.qualifications].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <ChevronRight size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </Card>
        {!searching && !searchError && term.trim().length >= 3 && searched === term.trim() && results.length === 0 ? (
          <EmptyState icon={UserSearch} title="No listing found" message="Check the spelling, or ask the clinic or chamber where you sit to add you first." />
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen title="Claim your profile" keyboard>
      <Card style={styles.selected}>
        <Avatar name={doctor.fullName} size={44} />
        <View style={styles.flex}>
          <Text style={styles.resultName}>{doctor.fullName}</Text>
          <Text style={styles.resultMeta}>{doctor.specialty}</Text>
        </View>
        <Button label="Change" variant="ghost" size="sm" onPress={() => setDoctor(null)} accessibilityLabel="Choose a different profile" />
      </Card>
      <Card style={styles.card}>
        <TextField label="Your name" icon={User} value={form.name} onChangeText={set('name')} autoComplete="name" error={errors.name} />
        <TextField
          label="Mobile number"
          icon={Phone}
          value={form.phone}
          onChangeText={set('phone')}
          keyboardType="phone-pad"
          placeholder="10-digit mobile"
          autoComplete="tel"
          error={errors.phone}
        />
        <TextField
          label="Email (optional)"
          icon={Mail}
          value={form.email}
          onChangeText={set('email')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <TextField
          label="Medical registration number"
          icon={FileCheck}
          value={form.registration}
          onChangeText={set('registration')}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="e.g. WBMC-57842"
          error={errors.registration}
        />
        <TextField label="Anything we should know (optional)" icon={MessageSquare} value={form.message} onChangeText={set('message')} multiline maxLength={1000} />
      </Card>
      {failure ? <Notice tone="error" message={failure} /> : null}
      <Button label="Send request" onPress={submit} loading={sending} fullWidth />
      <Text style={styles.note}>Your phone number and email are only used to verify you. They are never shown to patients.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.md },
  spinner: { paddingVertical: Spacing.sm },
  result: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: TAP_TARGET + 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border, paddingTop: Spacing.sm },
  resultName: { ...Typography.labelLg, color: Colors.textPrimary },
  resultMeta: { ...Typography.bodySm, marginTop: 2 },
  selected: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.primaryMuted, borderColor: Colors.primaryLight },
  done: { alignItems: 'center', gap: Spacing.md, padding: Spacing.xl },
  doneIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.successLight, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { ...Typography.h2 },
  doneBody: { ...Typography.bodyMd, color: Colors.textSecondary, textAlign: 'center' },
  note: { ...Typography.bodySm, color: Colors.textMuted, textAlign: 'center' },
});
