import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { AlertCircle, CheckCircle2, ChevronRight, Lock, LogOut, MessageSquare, Plus, RotateCcw, Timer, X } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { usePartner } from '../store/PartnerContext';
import { LivePatch, LiveSitting, LiveStatus } from '../types';
import { formatRange, formatTime12, formatUpdatedAgo } from '../utils/date';
import { NOTE_LIMIT, STATUS_TEXT, lateOptions } from '../utils/live';
import { TimeField } from './TimeField';

interface LiveControlsProps {
  sitting: LiveSitting;
  showDoctor?: boolean;
  showPlace?: boolean;
  onOpen?: () => void;
}

const ERROR_VISIBLE_MS = 8000;

const TONES: Record<LiveStatus, { color: string; text: string; light: string }> = {
  arrived: { color: Colors.success, text: Colors.successText, light: Colors.successLight },
  late: { color: Colors.warning, text: Colors.warningText, light: Colors.warningLight },
  left: { color: Colors.statusUnknown, text: Colors.textSecondary, light: Colors.statusUnknownLight },
};

const STATUS_BUTTONS: { status: LiveStatus; label: string; icon: typeof Timer }[] = [
  { status: 'arrived', label: 'Arrived', icon: CheckCircle2 },
  { status: 'late', label: 'Running late', icon: Timer },
  { status: 'left', label: 'Left', icon: LogOut },
];

const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};

const sessionText = (sitting: LiveSitting) =>
  sitting.sessions
    .map(s => `${formatRange(s.start, s.end)}${s.kind === 'changed' ? ' (changed today)' : s.kind === 'extra' ? ' (extra)' : ''}`)
    .join(', ');

const patientLine = (sitting: LiveSitting) => {
  const live = sitting.live;
  if (!live) return 'No live update yet. Patients see the regular timing.';
  if (live.status === 'late') return `Running late${live.expectedAt ? `, expected ${formatTime12(live.expectedAt)}` : ''}`;
  if (live.status === 'left') return STATUS_TEXT.left;
  const token = live.currentToken !== null ? ` · Token ${live.currentToken}` : '';
  return `${STATUS_TEXT.arrived}${token}${live.tokensFull ? ' · Tokens full' : ''}`;
};

export const LiveControls: React.FC<LiveControlsProps> = ({ sitting, showDoctor = true, showPlace = false, onOpen }) => {
  const { updateLive, clearLive } = usePartner();
  const now = useNow(30000);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lateOpen, setLateOpen] = useState(false);
  const [tokenDraft, setTokenDraft] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);

  const { doctorId, establishmentId, live } = sitting;
  const status = live?.status ?? null;
  const tone = status ? TONES[status] : null;
  const who = showDoctor ? sitting.doctorName : 'the doctor';
  const quickLate = useMemo(() => lateOptions(sitting.sessions), [sitting.sessions, now]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), ERROR_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [error]);

  const send = async (action: string, patch: LivePatch) => {
    setBusy(action);
    setError(null);
    const res = await updateLive(doctorId, establishmentId, patch);
    setBusy(current => (current === action ? null : current));
    if (!res.ok) setError(res.message);
    return res.ok;
  };

  const setStatus = (next: LiveStatus) => {
    if (next === 'late') {
      setLateOpen(open => !open);
      return;
    }
    setLateOpen(false);
    if (status !== next) send(next, { status: next });
  };

  const markLate = async (expectedAt: string) => {
    if (await send('late', { status: 'late', expectedAt })) setLateOpen(false);
  };

  const nextToken = async () => {
    setError(null);
    const res = await updateLive(doctorId, establishmentId, { advanceToken: true });
    if (!res.ok) setError(res.message);
  };

  const saveToken = async () => {
    if (tokenDraft === null) return;
    const trimmed = tokenDraft.trim();
    const value = trimmed === '' ? null : Number(trimmed);
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > 999)) {
      setError('Enter a token number between 0 and 999.');
      return;
    }
    if (await send('token', { currentToken: value })) setTokenDraft(null);
  };

  const saveNote = async () => {
    if (noteDraft === null) return;
    if (await send('note', { note: noteDraft.trim() })) setNoteDraft(null);
  };

  const confirmClear = () =>
    Alert.alert('Clear live status?', `Patients will see the regular timing for ${who} again.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setBusy('clear');
          setError(null);
          const res = await clearLive(doctorId, establishmentId);
          setBusy(null);
          if (!res.ok) setError(res.message);
          else {
            setLateOpen(false);
            setTokenDraft(null);
            setNoteDraft(null);
          }
        },
      },
    ]);

  const heading = (
    <View style={styles.head}>
      <TouchableOpacity
        style={styles.flex}
        onPress={onOpen}
        disabled={!onOpen}
        accessibilityRole={onOpen ? 'button' : undefined}
        accessibilityLabel={onOpen ? `Open ${sitting.doctorName}` : undefined}
      >
        {showDoctor ? (
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {sitting.doctorName}
            </Text>
            {onOpen ? <ChevronRight size={16} color={Colors.textMuted} /> : null}
          </View>
        ) : null}
        {showPlace ? <Text style={showDoctor ? styles.meta : styles.name}>{sitting.establishmentName}</Text> : null}
        <Text style={styles.meta}>Today {sessionText(sitting)}</Text>
      </TouchableOpacity>
      {sitting.canUse ? (
        <View style={[styles.pill, { backgroundColor: tone?.light ?? Colors.surfaceVariant }]}>
          <View style={[styles.dot, { backgroundColor: tone?.color ?? Colors.textMuted }]} />
          <Text style={[styles.pillText, { color: tone?.text ?? Colors.textSecondary }]}>{status ? STATUS_TEXT[status] : 'No update'}</Text>
        </View>
      ) : (
        <View style={[styles.pill, styles.lockedPill]}>
          <Lock size={12} color={Colors.textSecondary} />
          <Text style={[styles.pillText, { color: Colors.textSecondary }]}>Locked</Text>
        </View>
      )}
    </View>
  );

  if (!sitting.canUse) {
    return (
      <View style={[styles.card, styles.locked]} accessibilityLabel={`Live status locked for ${sitting.doctorName}`}>
        {heading}
        <View style={styles.statusRow} importantForAccessibility="no-hide-descendants">
          {STATUS_BUTTONS.map(b => (
            <View key={b.status} style={[styles.statusButton, styles.statusDisabled]}>
              <b.icon size={20} color={Colors.textMuted} />
              <Text style={[styles.statusLabel, { color: Colors.textMuted }]} numberOfLines={1}>
                {b.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, tone && { borderColor: tone.color, borderLeftWidth: 4 }]}>
      {heading}

      <View style={styles.patients}>
        <Text style={styles.patientsLabel}>Patients see</Text>
        <Text style={styles.patientsText}>{patientLine(sitting)}</Text>
        {live?.note ? <Text style={styles.noteText}>“{live.note}”</Text> : null}
        {live ? (
          <Text style={styles.updated}>
            {busy ? 'Saving…' : `${formatUpdatedAgo(live.updatedAt, now)}${live.updatedBy ? ` by ${live.updatedBy}` : ''}`}
          </Text>
        ) : null}
      </View>

      <View style={styles.statusRow}>
        {STATUS_BUTTONS.map(b => {
          const on = status === b.status;
          const t = TONES[b.status];
          const loading = busy === b.status;
          return (
            <TouchableOpacity
              key={b.status}
              style={[styles.statusButton, on && { backgroundColor: t.color, borderColor: t.color }, b.status === 'late' && lateOpen && !on && { borderColor: t.color }]}
              onPress={() => setStatus(b.status)}
              disabled={Boolean(busy) && busy !== 'note'}
              accessibilityRole="button"
              accessibilityLabel={
                b.status === 'late'
                  ? `Mark ${who} as running late`
                  : b.status === 'arrived'
                    ? `Mark ${who} as arrived`
                    : `Mark ${who} as left for the day`
              }
              accessibilityState={{ selected: on, busy: loading, expanded: b.status === 'late' ? lateOpen : undefined }}
            >
              {loading ? (
                <ActivityIndicator color={on ? Colors.textInverse : t.color} />
              ) : (
                <b.icon size={20} color={on ? Colors.textInverse : t.text} />
              )}
              <Text style={[styles.statusLabel, { color: on ? Colors.textInverse : Colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                {b.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {lateOpen && (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Expected to arrive</Text>
          <View style={styles.grid}>
            {quickLate.map(o => (
              <TouchableOpacity
                key={o.step}
                style={[styles.lateChip, !o.time && styles.statusDisabled]}
                disabled={!o.time || busy === 'late'}
                onPress={() => o.time && markLate(o.time)}
                accessibilityRole="button"
                accessibilityLabel={o.time ? `Running ${o.step} minutes late, expected ${formatTime12(o.time)}` : `${o.step} minutes is past midnight`}
              >
                <Text style={styles.lateStep}>+{o.step} min</Text>
                {o.time ? <Text style={styles.lateTime}>{formatTime12(o.time)}</Text> : null}
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            <TimeField label="Or pick a time" value={live?.status === 'late' ? live.expectedAt ?? '' : ''} onChange={markLate} />
          </View>
          {busy === 'late' ? <ActivityIndicator color={Colors.warning} /> : null}
          <TouchableOpacity style={styles.textButton} onPress={() => setLateOpen(false)} accessibilityRole="button" accessibilityLabel="Cancel running late">
            <Text style={styles.textButtonLabel}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {status === 'arrived' && (
        <View style={styles.tokens}>
          <View style={styles.row}>
            {tokenDraft === null ? (
              <TouchableOpacity
                style={styles.tokenBox}
                onPress={() => setTokenDraft(live?.currentToken !== null && live?.currentToken !== undefined ? String(live.currentToken) : '')}
                accessibilityRole="button"
                accessibilityLabel={`Now serving token ${live?.currentToken ?? 'not set'}. Tap to change`}
              >
                <Text style={styles.tokenLabel}>Now serving</Text>
                <Text style={styles.tokenNumber}>{live?.currentToken ?? '–'}</Text>
                <Text style={styles.tokenHint}>Tap to set</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.tokenBox}>
                <Text style={styles.tokenLabel}>Token number</Text>
                <TextInput
                  style={styles.tokenInput}
                  value={tokenDraft}
                  onChangeText={v => setTokenDraft(v.replace(/[^0-9]/g, '').slice(0, 3))}
                  keyboardType="number-pad"
                  autoFocus
                  selectTextOnFocus
                  returnKeyType="done"
                  onSubmitEditing={saveToken}
                  accessibilityLabel="Token number now being served"
                  placeholder="–"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            )}
            {tokenDraft === null ? (
              <TouchableOpacity style={styles.nextButton} onPress={nextToken} accessibilityRole="button" accessibilityLabel={`Next token for ${who}`}>
                <Plus size={22} color={Colors.textInverse} />
                <Text style={styles.nextText}>Next token</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.tokenActions}>
                <TouchableOpacity style={styles.saveButton} onPress={saveToken} disabled={busy === 'token'} accessibilityRole="button" accessibilityLabel="Save token number">
                  {busy === 'token' ? <ActivityIndicator color={Colors.textInverse} /> : <Text style={styles.saveText}>Set</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelButton} onPress={() => setTokenDraft(null)} accessibilityRole="button" accessibilityLabel="Cancel token change">
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={[styles.toggle, live?.tokensFull && styles.toggleOn]}
            onPress={() => send('full', { tokensFull: !live?.tokensFull })}
            disabled={busy === 'full'}
            accessibilityRole="switch"
            accessibilityLabel="Tokens full"
            accessibilityState={{ checked: Boolean(live?.tokensFull), busy: busy === 'full' }}
          >
            <View style={[styles.switchTrack, live?.tokensFull && styles.switchTrackOn]}>
              <View style={[styles.switchThumb, live?.tokensFull && styles.switchThumbOn]} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.toggleTitle}>Tokens full</Text>
              <Text style={styles.meta}>{live?.tokensFull ? 'Patients are told no more tokens today' : 'Turn on when no more patients can be seen'}</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {live && noteDraft !== null && (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Short note for patients</Text>
          <TextInput
            style={styles.noteInput}
            value={noteDraft}
            onChangeText={setNoteDraft}
            maxLength={NOTE_LIMIT}
            multiline
            autoFocus
            placeholder="e.g. Doctor is in OT, will start by 11"
            placeholderTextColor={Colors.textMuted}
            accessibilityLabel="Note for patients"
          />
          <Text style={styles.counter}>
            {noteDraft.length}/{NOTE_LIMIT}
          </Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setNoteDraft(null)} accessibilityRole="button" accessibilityLabel="Cancel note">
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveButton, styles.flex]} onPress={saveNote} disabled={busy === 'note'} accessibilityRole="button" accessibilityLabel="Save note for patients">
              {busy === 'note' ? <ActivityIndicator color={Colors.textInverse} /> : <Text style={styles.saveText}>Save note</Text>}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {error ? (
        <View style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
          <AlertCircle size={16} color={Colors.errorText} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => setError(null)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Dismiss message">
            <X size={16} color={Colors.errorText} />
          </TouchableOpacity>
        </View>
      ) : null}

      {live && (
        <View style={styles.footer}>
          {noteDraft === null ? (
            <TouchableOpacity style={styles.footerButton} onPress={() => setNoteDraft(live.note)} accessibilityRole="button" accessibilityLabel={live.note ? 'Edit note for patients' : 'Add a note for patients'}>
              <MessageSquare size={16} color={Colors.primary} />
              <Text style={styles.footerText}>{live.note ? 'Edit note' : 'Add note'}</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}
          <TouchableOpacity
            style={styles.footerButton}
            onPress={confirmClear}
            disabled={busy === 'clear'}
            accessibilityRole="button"
            accessibilityLabel={`Clear live status for ${who}`}
          >
            {busy === 'clear' ? <ActivityIndicator color={Colors.textSecondary} /> : <RotateCcw size={16} color={Colors.textSecondary} />}
            <Text style={[styles.footerText, { color: Colors.textSecondary }]}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, gap: Spacing.md },
  locked: { opacity: 0.85 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.sm },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  name: { ...Typography.h4, flexShrink: 1 },
  meta: { ...Typography.bodySm, marginTop: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  lockedPill: { backgroundColor: Colors.surfaceVariant },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { ...Typography.labelSm },
  patients: { backgroundColor: Colors.background, borderRadius: Radius.lg, padding: Spacing.md, gap: 2 },
  patientsLabel: { ...Typography.labelSm, color: Colors.textMuted, textTransform: 'uppercase' },
  patientsText: { ...Typography.labelLg, color: Colors.textPrimary },
  noteText: { ...Typography.bodyMd, color: Colors.textSecondary, fontStyle: 'italic' },
  updated: { ...Typography.bodySm, color: Colors.textMuted, marginTop: 2 },
  statusRow: { flexDirection: 'row', gap: Spacing.sm },
  statusButton: {
    flex: 1,
    minHeight: 64,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.xs,
  },
  statusDisabled: { opacity: 0.5 },
  statusLabel: { ...Typography.labelMd },
  panel: { backgroundColor: Colors.background, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  panelTitle: { ...Typography.labelMd, color: Colors.textPrimary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  lateChip: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 56,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.warning,
    backgroundColor: Colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lateStep: { ...Typography.labelLg, color: Colors.warningText },
  lateTime: { ...Typography.bodySm, color: Colors.warningText },
  textButton: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.lg },
  textButtonLabel: { ...Typography.labelMd, color: Colors.textSecondary },
  tokens: { gap: Spacing.sm },
  tokenBox: {
    flex: 1,
    minHeight: 88,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.successLight,
    backgroundColor: Colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.sm,
  },
  tokenLabel: { ...Typography.labelSm, color: Colors.successText, textTransform: 'uppercase' },
  tokenNumber: { fontSize: 34, lineHeight: 40, fontWeight: '800', color: Colors.successText },
  tokenHint: { ...Typography.bodySm, color: Colors.successText },
  tokenInput: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.successText,
    textAlign: 'center',
    minWidth: 96,
    minHeight: 48,
    borderBottomWidth: 2,
    borderBottomColor: Colors.success,
    paddingVertical: 0,
  },
  tokenActions: { flex: 1, gap: Spacing.sm },
  nextButton: {
    flex: 1.2,
    minHeight: 88,
    borderRadius: Radius.lg,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  nextText: { ...Typography.h4, color: Colors.textInverse },
  saveButton: { flex: 1, minHeight: 48, borderRadius: Radius.lg, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg },
  saveText: { ...Typography.labelLg, color: Colors.textInverse },
  cancelButton: {
    minHeight: 48,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
  },
  cancelText: { ...Typography.labelLg, color: Colors.textPrimary },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 56,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  toggleOn: { borderColor: Colors.error, backgroundColor: Colors.errorLight },
  toggleTitle: { ...Typography.labelLg, color: Colors.textPrimary },
  switchTrack: { width: 44, height: 26, borderRadius: 13, backgroundColor: Colors.borderDark, padding: 3, justifyContent: 'center' },
  switchTrackOn: { backgroundColor: Colors.error },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.surface },
  switchThumbOn: { alignSelf: 'flex-end' },
  noteInput: {
    minHeight: 72,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    textAlignVertical: 'top',
    ...Typography.bodyMd,
  },
  counter: { ...Typography.bodySm, color: Colors.textMuted, alignSelf: 'flex-end' },
  error: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.errorLight, borderRadius: Radius.md, padding: Spacing.sm },
  errorText: { ...Typography.bodyMd, color: Colors.errorText, flex: 1 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: Spacing.xs },
  footerText: { ...Typography.labelMd, color: Colors.primary },
});
