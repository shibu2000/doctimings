import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { BadgeCheck, BarChart3, CalendarRange, CheckCircle2, Lock, PhoneOff, Stethoscope, Ticket, Timer, TrendingUp } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';
import { upgradeContact } from '../utils/plan';
import { Button } from './Button';

interface UpsellProps {
  placeName?: string;
  expired?: boolean;
  compact?: boolean;
}

interface UpsellCardProps extends UpsellProps {
  title: string;
  expiredTitle: string;
  expiredBody: string;
  benefits: { icon: LucideIcon; text: string }[];
}

const LIVE_BENEFITS = [
  { icon: CheckCircle2, text: 'Patients see the moment the doctor arrives, before they leave home' },
  { icon: Timer, text: 'Post “Running late” with the expected time in one tap' },
  { icon: Ticket, text: 'Show which token is being served and when tokens are full' },
  { icon: PhoneOff, text: 'Fewer calls to the counter asking “Has the doctor come?”' },
  { icon: BadgeCheck, text: 'Patients see a Live badge on your doctors' },
];

const INSIGHT_BENEFITS = [
  { icon: TrendingUp, text: 'Trends against the previous period for views, calls, directions and shares' },
  { icon: BarChart3, text: 'Day-by-day chart of patient interest' },
  { icon: Stethoscope, text: 'Numbers for each doctor at your place' },
  { icon: CalendarRange, text: '30 and 90 day history' },
];

const UpsellCard: React.FC<UpsellCardProps> = ({ placeName, expired = false, compact = false, title, expiredTitle, expiredBody, benefits }) => {
  const contact = upgradeContact(placeName);
  const shown = compact ? benefits.slice(0, 3) : benefits;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.lock}>
          <Lock size={18} color={Colors.primaryDark} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} accessibilityRole="header">
            {expired ? expiredTitle : title}
          </Text>
          {placeName ? <Text style={styles.place}>{placeName}</Text> : null}
        </View>
      </View>
      {expired ? <Text style={styles.body}>{expiredBody}</Text> : null}
      <View style={styles.list}>
        {shown.map(b => (
          <View key={b.text} style={styles.benefit}>
            <b.icon size={16} color={Colors.primary} />
            <Text style={styles.benefitText}>{b.text}</Text>
          </View>
        ))}
      </View>
      {contact ? (
        <Button
          label={contact.label}
          onPress={() => Linking.openURL(contact.href).catch(() => undefined)}
          accessibilityLabel={`${contact.label} to ${expired ? 'renew' : 'get'} the Partner plan`}
        />
      ) : (
        <Text style={styles.ask}>Ask your DocTimings contact to {expired ? 'renew' : 'upgrade'}.</Text>
      )}
    </View>
  );
};

export const LiveUpsell: React.FC<UpsellProps> = props => (
  <UpsellCard
    {...props}
    title="Live status is part of the DocTimings Partner plan"
    expiredTitle="Your Partner plan has expired"
    expiredBody="Renew the plan to post live updates for patients again."
    benefits={LIVE_BENEFITS}
  />
);

export const InsightsUpsell: React.FC<UpsellProps> = props => (
  <UpsellCard
    {...props}
    title="See the full picture with the Partner plan"
    expiredTitle="Your Partner plan has expired"
    expiredBody="Renew the plan to see trends, per-doctor numbers and longer history again."
    benefits={INSIGHT_BENEFITS}
  />
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  lock: { width: 36, height: 36, borderRadius: Radius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  title: { ...Typography.h4 },
  place: { ...Typography.bodySm, marginTop: 2 },
  body: { ...Typography.bodyMd, color: Colors.textSecondary },
  list: { gap: Spacing.sm },
  benefit: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  benefitText: { ...Typography.bodyMd, color: Colors.textPrimary, flex: 1 },
  ask: { ...Typography.labelMd, color: Colors.primaryDark },
});
