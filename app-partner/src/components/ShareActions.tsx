import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MessageCircle, Share2 } from 'lucide-react-native';
import { Button } from './Button';
import { Spacing } from '../constants/theme';
import { shareNative, shareOnWhatsApp } from '../utils/share';

interface ShareActionsProps {
  message: string;
  subject: string;
}

export const ShareActions: React.FC<ShareActionsProps> = ({ message, subject }) => (
  <View style={styles.row}>
    <Button
      label="WhatsApp"
      icon={MessageCircle}
      onPress={() => shareOnWhatsApp(message)}
      style={styles.flex}
      accessibilityLabel={`Share ${subject} on WhatsApp`}
    />
    <Button
      label="Share"
      icon={Share2}
      variant="secondary"
      onPress={() => shareNative(message)}
      style={styles.flex}
      accessibilityLabel={`Share ${subject}`}
    />
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1 },
});
