import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DoorOpen, Plus } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { Card, SectionLabel } from '../components/Card';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { Notice } from '../components/Notice';
import { Sheet } from '../components/Sheet';
import { TextField } from '../components/TextField';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { usePartner } from '../store/PartnerContext';
import { useRefresh } from '../hooks/useRefresh';
import { api } from '../services/api';

const FLOORS = ['Ground Floor', '1st Floor', '2nd Floor'];

export default function PracticeLocationsScreen() {
  const { currentEstablishment, practiceLocations, refreshLocations } = usePartner();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [floor, setFloor] = useState(FLOORS[0]);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { refreshing, onRefresh } = useRefresh(useCallback(() => refreshLocations(), [refreshLocations]));

  const openForm = () => {
    setName('');
    setDesignation('');
    setFloor(FLOORS[0]);
    setProblem(null);
    setOpen(true);
  };

  const save = async () => {
    if (!currentEstablishment) return;
    if (!name.trim() || !designation.trim()) {
      setProblem('Enter a room name and what patients should look for.');
      return;
    }
    setSaving(true);
    const res = await api.addPracticeLocation(currentEstablishment.id, { name: name.trim(), roomDesignation: designation.trim(), floor });
    setSaving(false);
    if (!res.success) {
      setProblem(res.error?.message || 'Not saved. Please try again.');
      return;
    }
    setOpen(false);
    await refreshLocations();
  };

  return (
    <Screen
      title="Rooms"
      subtitle={currentEstablishment?.name}
      refreshing={refreshing}
      onRefresh={onRefresh}
      rightAction={<Button label="Add" icon={Plus} size="sm" onPress={openForm} accessibilityLabel="Add room" />}
      overlay={
        <Sheet visible={open} title="Add a room" subtitle={currentEstablishment?.name} onClose={() => setOpen(false)}>
          <TextField label="Room name" value={name} onChangeText={v => {
                  setName(v);
                  setProblem(null);
                }} placeholder="e.g. Chamber 3" maxLength={100} />
          <TextField
            label="Shown to patients as"
            value={designation}
            onChangeText={v => {
                  setDesignation(v);
                  setProblem(null);
                }}
            placeholder="e.g. Chamber 3, OPD cabin"
            hint="Helps patients find the right door."
            maxLength={150}
          />
          <View style={styles.group}>
            <Text style={styles.label}>Floor</Text>
            <View style={styles.chips}>
              {FLOORS.map(f => (
                <Chip key={f} label={f} selected={floor === f} onPress={() => setFloor(f)} />
              ))}
            </View>
          </View>
          {problem ? <Notice tone="error" message={problem} /> : null}
          <Button label="Save room" onPress={save} loading={saving} fullWidth />
        </Sheet>
      }
    >
      <Notice message="Pick a room when you add a doctor’s weekly session so patients know where to go." />

      <SectionLabel>Rooms ({practiceLocations.length})</SectionLabel>
      {practiceLocations.length === 0 ? (
        <EmptyState icon={DoorOpen} title="No rooms yet" message="Add the chambers or cabins where doctors see patients." actionLabel="Add room" onAction={openForm} />
      ) : (
        practiceLocations.map(loc => (
          <Card key={loc.id} style={styles.room}>
            <View style={styles.roomIcon}>
              <DoorOpen size={20} color={Colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.roomName}>{loc.name}</Text>
              <Text style={styles.meta}>{[loc.roomDesignation !== loc.name ? loc.roomDesignation : null, loc.floor].filter(Boolean).join(' · ')}</Text>
            </View>
            {!loc.isActive ? <StatusBadge status="unknown" label="Inactive" /> : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: Spacing.sm },
  label: { ...Typography.labelMd, color: Colors.textPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  room: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  roomIcon: { width: 44, height: 44, borderRadius: Radius.lg, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  roomName: { ...Typography.labelLg, color: Colors.textPrimary },
  meta: { ...Typography.bodySm, marginTop: 2 },
});
