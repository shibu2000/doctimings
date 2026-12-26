import React, { useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp, ExternalLink, Mail, MessageCircle, Phone } from 'lucide-react-native';
import { Screen } from '../components/Screen';
import { SectionLabel } from '../components/Card';
import { MenuGroup, MenuRow } from '../components/MenuRow';
import { Notice } from '../components/Notice';
import { Colors, Radius, Spacing, TAP_TARGET, Typography } from '../constants/theme';
import { SUPPORT, hasSupportContact } from '../constants/support';

const FAQS = [
  {
    question: 'How do I tell patients a doctor is not coming today?',
    answer:
      'On Home, tap "Not available" next to the doctor’s session. You can also open the doctor and tap "Not available today". Patients see the session as cancelled for that day only. Tap "Undo" if plans change.',
  },
  {
    question: 'How do I tell patients the doctor has arrived or is running late?',
    answer:
      'On Home, under "Live now", tap "Arrived", "Running late" or "Left" for the doctor. For running late, pick +15, +30, +45 or +60 min, or choose a time. Patients see it straight away. Live now is part of the DocTimings Partner plan.',
  },
  {
    question: 'How do I show which token is being served?',
    answer:
      'After tapping "Arrived", use the big "Next token" button each time a patient goes in. Tap the number to set it directly, and turn on "Tokens full" when no more patients can be seen today.',
  },
  {
    question: 'The doctor will start late on a future date. What should I do?',
    answer:
      'Open the doctor, go to Changes & leave and tap "Add a change". Pick the date, choose "Later start" and select how much later. Patients see the shifted timing for that day. For delays today, use "Running late" in Live now instead.',
  },
  {
    question: 'How do I add an extra session or different hours for one day?',
    answer:
      'In Changes & leave, choose "Extra session" to add a session on top of the regular ones, or "Different hours" to replace the regular session for that date. Regular weekly timing comes back automatically the next week.',
  },
  {
    question: 'How do I change a doctor’s weekly timing?',
    answer:
      'Open the doctor and tap "Weekly timing". Add, edit or remove sessions by day, start time, end time and room. Use this only for permanent changes; use Changes & leave for one-off dates.',
  },
  {
    question: 'I added a doctor. Why don’t patients see them yet?',
    answer:
      'New doctors are reviewed by DocTimings before they appear in patient search. Adding the medical registration number helps us verify faster.',
  },
  {
    question: 'Why can’t I change a doctor’s profile?',
    answer:
      'Doctors who have claimed their DocTimings profile manage it themselves. You can still update their weekly timing and changes at your establishment.',
  },
  {
    question: 'How do I give access to counter staff?',
    answer:
      'Owners can open Establishment → Counter team and tap "Add counter staff". Share the one-time code with the person; they enter it in the app to set up their own sign-in.',
  },
  {
    question: 'What is "Check your details"?',
    answer:
      'It lists your establishment and doctors with their weekly timing. Tap "Details are correct" after checking each one so patients know the information is current. Items not checked for 45 days are highlighted.',
  },
  {
    question: 'What do the numbers in Insights mean?',
    answer:
      'Views count how often patients opened one of your doctors on DocTimings. Calls, Directions and Shares count taps on those buttons. Patients stay anonymous. Every listing gets the last 7 days in total; trends, a daily chart, per-doctor numbers and 30 or 90 day history come with the Partner plan.',
  },
  {
    question: 'Does the Partner plan move my clinic up in search?',
    answer: 'No. Patients always see results by distance and relevance. The plan, live status and insights never change where your listing appears.',
  },
  {
    question: 'Does this app hold patient medical records?',
    answer: 'No. The partner app only manages doctors, rooms and timings. It does not store any patient health information.',
  },
];

export default function HelpSupportScreen() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const channels = [
    SUPPORT.phone && { icon: Phone, title: 'Call us', value: SUPPORT.phone, href: `tel:${SUPPORT.phone.replace(/\s+/g, '')}` },
    SUPPORT.whatsapp && { icon: MessageCircle, title: 'WhatsApp', value: SUPPORT.whatsapp, href: `https://wa.me/${SUPPORT.whatsapp.replace(/[^0-9]/g, '')}` },
    SUPPORT.email && { icon: Mail, title: 'Email', value: SUPPORT.email, href: `mailto:${SUPPORT.email}` },
  ].filter(Boolean) as { icon: typeof Phone; title: string; value: string; href: string }[];

  return (
    <Screen title="Help & support">
      {hasSupportContact ? (
        <>
          <SectionLabel>Contact DocTimings</SectionLabel>
          {SUPPORT.hours ? <Text style={styles.hours}>{SUPPORT.hours}</Text> : null}
          <MenuGroup>
            {channels.map(c => (
              <MenuRow key={c.title} icon={c.icon} title={c.title} description={c.value} external={ExternalLink} onPress={() => Linking.openURL(c.href).catch(() => undefined)} />
            ))}
          </MenuGroup>
        </>
      ) : (
        <Notice message="Ask your DocTimings contact for help with anything not answered below." />
      )}

      <SectionLabel>Common questions</SectionLabel>
      {FAQS.map((faq, index) => {
        const open = openIndex === index;
        return (
          <View key={faq.question} style={styles.faq}>
            <TouchableOpacity
              style={styles.faqHeader}
              onPress={() => setOpenIndex(open ? null : index)}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
            >
              <Text style={styles.question}>{faq.question}</Text>
              {open ? <ChevronUp size={20} color={Colors.primary} /> : <ChevronDown size={20} color={Colors.textMuted} />}
            </TouchableOpacity>
            {open ? <Text style={styles.answer}>{faq.answer}</Text> : null}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hours: { ...Typography.bodySm, marginTop: -Spacing.xs },
  faq: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  faqHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, minHeight: TAP_TARGET + 8 },
  question: { ...Typography.labelLg, color: Colors.textPrimary, flex: 1 },
  answer: { ...Typography.bodyMd, color: Colors.textSecondary, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
