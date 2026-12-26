import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, EyeOff, FileCheck, GraduationCap, Mail, Phone, ShieldCheck, User } from 'lucide-react-native';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/Card';
import { TextField } from '../../components/TextField';
import { Chip } from '../../components/Chip';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { usePartner } from '../../store/PartnerContext';
import { useSpecialties } from '../../hooks/useMeta';
import { api } from '../../services/api';

type Field = 'fullName' | 'specialty' | 'qualifications' | 'experienceYears' | 'registrationNumber' | 'council' | 'primaryPhone' | 'email';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const withTitle = (name: string) => (/^dr\.?\s/i.test(name) ? name.replace(/^dr\.?\s*/i, 'Dr. ') : `Dr. ${name}`);

export default function AddDoctorScreen() {
  const router = useRouter();
  const { currentEstablishment, refreshDoctors } = usePartner();
  const specialties = useSpecialties();
  const [form, setForm] = useState<Record<Field, string>>({
    fullName: '',
    specialty: '',
    qualifications: '',
    experienceYears: '',
    registrationNumber: '',
    council: '',
    primaryPhone: '',
    email: '',
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: Field) => (value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter the doctor’s full name.';
    if (!form.specialty) next.specialty = 'Choose a specialty.';
    if (form.experienceYears && Number(form.experienceYears) > 65) next.experienceYears = 'Up to 65 years.';
    if (form.email.trim() && !EMAIL.test(form.email.trim())) next.email = 'Enter a valid email address or leave it empty.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate() || !currentEstablishment) return;
    setSubmitting(true);
    const res = await api.createDoctor({
      fullName: withTitle(form.fullName.trim()),
      specialty: form.specialty,
      qualifications: form.qualifications.trim(),
      experienceYears: form.experienceYears ? Number(form.experienceYears) : undefined,
      registrationNumber: form.registrationNumber.trim(),
      council: form.registrationNumber.trim() ? form.council.trim() : '',
      primaryPhone: form.primaryPhone.trim(),
      email: form.email.trim(),
      affiliatedEstablishmentIds: [currentEstablishment.id],
    });
    if (!res.success || !res.data) {
      setSubmitting(false);
      setFailure(res.error?.message || 'Not saved. Please try again.');
      return;
    }
    await refreshDoctors();
    setSubmitting(false);
    router.replace(`/doctor/schedule/${res.data.id}`);
  };

  return (
    <Screen title="Add doctor" subtitle={currentEstablishment?.name} keyboard>
      <Notice icon={Building2} message={`The doctor will be added to ${currentEstablishment?.name ?? 'this establishment'}. Next you’ll set their weekly timing.`} />

      <Card style={styles.card}>
        <CardHeader title="Profile" />
        <TextField label="Full name" icon={User} value={form.fullName} onChangeText={set('fullName')} placeholder="Doctor’s full name" autoCapitalize="words" maxLength={150} error={errors.fullName} />
        <View style={styles.group}>
          <Text style={styles.label}>Specialty</Text>
          <View style={styles.chips}>
            {specialties.map(spec => (
              <Chip key={spec} label={spec} selected={form.specialty === spec} onPress={() => set('specialty')(spec)} />
            ))}
          </View>
          {errors.specialty ? <Text style={styles.error}>{errors.specialty}</Text> : null}
        </View>
        <TextField label="Qualifications" icon={GraduationCap} value={form.qualifications} onChangeText={set('qualifications')} placeholder="e.g. MBBS, MD (Medicine)" maxLength={255} />
        <TextField
          label="Experience in years"
          value={form.experienceYears}
          onChangeText={v => set('experienceYears')(v.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="Optional"
          error={errors.experienceYears}
        />
      </Card>

      <Card style={styles.card}>
        <CardHeader title="Registration" icon={ShieldCheck} />
        <TextField
          label="Medical registration number"
          icon={FileCheck}
          value={form.registrationNumber}
          onChangeText={set('registrationNumber')}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={100}
          hint="Helps DocTimings verify the doctor faster."
        />
        {form.registrationNumber.trim() ? (
          <TextField label="Medical council" value={form.council} onChangeText={set('council')} placeholder="e.g. West Bengal Medical Council" maxLength={150} />
        ) : null}
      </Card>

      <Card style={styles.card}>
        <CardHeader title="Private contact" icon={EyeOff} />
        <Text style={styles.muted}>Only DocTimings and your team see these. They are never shown to patients.</Text>
        <TextField label="Phone (optional)" icon={Phone} value={form.primaryPhone} onChangeText={set('primaryPhone')} keyboardType="phone-pad" maxLength={30} />
        <TextField
          label="Email (optional)"
          icon={Mail}
          value={form.email}
          onChangeText={set('email')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={150}
          error={errors.email}
        />
      </Card>

      <Text style={styles.muted}>New doctors are reviewed by DocTimings before they appear in patient search.</Text>
      {failure ? <Notice tone="error" message={failure} /> : null}
      <Button label="Add doctor and set timing" onPress={submit} loading={submitting} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  group: { gap: 6 },
  label: { ...Typography.labelMd, color: Colors.textPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  error: { ...Typography.bodySm, color: Colors.errorText },
  muted: { ...Typography.bodySm, color: Colors.textSecondary },
});
