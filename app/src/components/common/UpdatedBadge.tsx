import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, RefreshCw } from 'lucide-react-native';
import { useApp } from '../../store/AppContext';

interface UpdatedBadgeProps {
  date?: string;
  isStale?: boolean;
}

export const UpdatedBadge: React.FC<UpdatedBadgeProps> = ({ date, isStale = false }) => {
  const { t } = useTranslation();
  const { theme, language } = useApp();

  if (isStale) {
    return (
      <View style={[styles.staleContainer, { backgroundColor: theme.warningLight }]}>
        <AlertTriangle size={12} color={theme.warning} strokeWidth={2.5} />
        <Text style={[styles.text, { color: theme.warningText }]}>{t('common.callToConfirm')}</Text>
      </View>
    );
  }

  const parsed = date ? new Date(date) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return null;

  const label = parsed.toLocaleDateString(language === 'bn' ? 'bn-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <RefreshCw size={11} color={theme.textMuted} strokeWidth={2.5} />
      <Text style={[styles.text, { color: theme.textMuted }]}>{t('common.updatedOn', { date: label })}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  staleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  text: {
    fontSize: 11,
    fontWeight: '500',
  },
});
