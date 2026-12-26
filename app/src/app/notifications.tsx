import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bell, BellRing, Clock, Calendar, AlertCircle, ChevronRight } from 'lucide-react-native';
import { ThemeColors } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useApp } from '../store/AppContext';
import { AppNotification, MyVisit } from '../types';
import { formatDateTime, hasPendingReminder } from '../services/visitSchedule';

type Filter = 'all' | 'visits' | 'changes';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'notifications.filterAll' },
  { id: 'visits', label: 'notifications.filterVisits' },
  { id: 'changes', label: 'notifications.filterChanges' },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    notifications,
    visits,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    language,
    theme,
  } = useApp();
  const styles = useThemedStyles(createStyles);
  const [activeFilter, setActiveFilter] = useState<Filter>('all');

  const upcoming = visits
    .filter(hasPendingReminder)
    .sort((a, b) => Date.parse(a.reminderAt ?? '') - Date.parse(b.reminderAt ?? ''));

  const filtered = notifications.filter((item) => {
    if (activeFilter === 'visits') return item.type === 'visit_reminder';
    if (activeFilter === 'changes') return item.type === 'chamber_update';
    return true;
  });
  const showUpcoming = upcoming.length > 0 && activeFilter !== 'changes';
  const hasUnread = notifications.some((item) => !item.read);

  const openTarget = (targetType: AppNotification['targetType'], targetId?: string) => {
    if (targetType === 'doctor' && targetId) {
      router.push(`/doctor/${targetId}`);
    } else {
      router.push('/(tabs)/visits');
    }
  };

  const handleNotificationPress = (item: AppNotification) => {
    markNotificationRead(item.id);
    openTarget(item.targetType, item.targetId);
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'visit_reminder':
        return <Calendar size={18} color={theme.primary} />;
      case 'chamber_update':
        return <Clock size={18} color={theme.warning} />;
      default:
        return <AlertCircle size={18} color={theme.info} />;
    }
  };

  const renderUpcoming = (visit: MyVisit) => (
    <TouchableOpacity key={visit.id} style={styles.card} activeOpacity={0.8} onPress={() => openTarget('visit')}>
      <View style={styles.iconBox}>
        <BellRing size={18} color={theme.primary} />
      </View>
      <View style={styles.content}>
        <Text style={styles.cardTitle}>{visit.doctorName}</Text>
        <Text style={styles.cardMessage}>{visit.establishmentName}</Text>
        <Text style={styles.cardHighlight}>
          {t('notifications.upcomingItem', { time: formatDateTime(visit.reminderAt ?? '', language) })}
        </Text>
      </View>
      <ChevronRight size={16} color={theme.textMuted} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} activeOpacity={0.7} onPress={() => router.back()}>
          <ArrowLeft size={20} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('notifications.title')}</Text>
        <View style={styles.headerActions}>
          {hasUnread && (
            <TouchableOpacity style={styles.headerAction} activeOpacity={0.7} onPress={markAllNotificationsRead}>
              <Text style={styles.headerActionText}>{t('notifications.markAllRead')}</Text>
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity style={styles.headerAction} activeOpacity={0.7} onPress={clearNotifications}>
              <Text style={[styles.headerActionText, styles.clearText]}>{t('notifications.clearAll')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.subHeader}>
          <Text style={styles.title}>{t('notifications.subtitle')}</Text>
          <View style={styles.filterRow}>
            {FILTERS.map((filter) => {
              const active = activeFilter === filter.id;
              return (
                <TouchableOpacity
                  key={filter.id}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  activeOpacity={0.7}
                  onPress={() => setActiveFilter(filter.id)}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{t(filter.label)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {showUpcoming && (
          <View style={styles.list}>
            <Text style={styles.sectionTitle}>{t('notifications.upcomingTitle')}</Text>
            {upcoming.map(renderUpcoming)}
          </View>
        )}

        <View style={styles.list}>
          {filtered.length > 0 ? (
            filtered.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.card, !item.read && styles.cardUnread]}
                activeOpacity={0.8}
                onPress={() => handleNotificationPress(item)}
              >
                <View style={styles.iconBox}>{getIcon(item.type)}</View>
                <View style={styles.content}>
                  <View style={styles.cardTop}>
                    <Text style={[styles.cardTitle, !item.read && styles.cardTitleUnread]}>
                      {language === 'bn' ? item.titleBn : item.title}
                    </Text>
                    {!item.read && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.cardMessage}>{language === 'bn' ? item.messageBn : item.message}</Text>
                  <Text style={styles.cardTime}>{formatDateTime(item.timestamp, language)}</Text>
                </View>
                <ChevronRight size={16} color={theme.textMuted} />
              </TouchableOpacity>
            ))
          ) : !showUpcoming ? (
            <View style={styles.emptyBox}>
              <Bell size={36} color={theme.textMuted} />
              <Text style={styles.emptyTitle}>{t('notifications.empty')}</Text>
              <Text style={styles.emptyText}>{t('notifications.emptyHint')}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.surface,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      backgroundColor: theme.surface,
      gap: 8,
    },
    backButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      flex: 1,
      fontSize: 16,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    headerAction: {
      paddingVertical: 4,
    },
    headerActionText: {
      fontSize: 12,
      color: theme.primary,
      fontWeight: '600',
    },
    clearText: {
      color: theme.error,
    },
    scroll: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingBottom: 40,
    },
    subHeader: {
      backgroundColor: theme.surface,
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    title: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textPrimary,
      marginBottom: 10,
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.border,
    },
    filterChipActive: {
      backgroundColor: theme.primaryLight,
      borderColor: theme.primary,
    },
    filterChipText: {
      fontSize: 12,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    filterChipTextActive: {
      color: theme.primaryDark,
      fontWeight: '700',
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    list: {
      paddingHorizontal: 16,
      paddingTop: 16,
      gap: 10,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.surface,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 12,
      gap: 12,
    },
    cardUnread: {
      borderColor: theme.primary,
      backgroundColor: theme.primaryMuted,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: theme.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      flex: 1,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cardTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textPrimary,
      flex: 1,
    },
    cardTitleUnread: {
      fontWeight: '700',
      color: theme.primaryDark,
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.primary,
      marginLeft: 6,
    },
    cardMessage: {
      fontSize: 12,
      color: theme.textSecondary,
      marginTop: 3,
      lineHeight: 16,
    },
    cardHighlight: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primaryDark,
      marginTop: 4,
    },
    cardTime: {
      fontSize: 11,
      color: theme.textMuted,
      marginTop: 4,
    },
    emptyBox: {
      alignItems: 'center',
      paddingVertical: 40,
      gap: 8,
    },
    emptyTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    emptyText: {
      fontSize: 13,
      color: theme.textMuted,
      textAlign: 'center',
      paddingHorizontal: 24,
      lineHeight: 18,
    },
  });
