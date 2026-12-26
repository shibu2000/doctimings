import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { X, MapPin, Crosshair, Search, Check, AlertTriangle, RefreshCw, WifiOff } from 'lucide-react-native';
import { ThemeColors } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { LocationStatus, useApp } from '../store/AppContext';
import { LocationFailure } from '../services/location';
import { Town } from '../services/api';

const CURRENT_LOCATION_ID = 'current-location';

const FAILURE_COPY: Record<LocationFailure, { title: string; body: string; settings: boolean }> = {
  denied: { title: 'location.deniedTitle', body: 'location.deniedBody', settings: true },
  off: { title: 'location.offTitle', body: 'location.offBody', settings: true },
  timeout: { title: 'location.timeoutTitle', body: 'location.timeoutBody', settings: false },
  error: { title: 'location.errorTitle', body: 'location.errorBody', settings: false },
};

const isFailure = (status: LocationStatus): status is LocationFailure => status !== 'ready' && status !== 'detecting';

const groupByDistrict = (towns: Town[]) => {
  const groups = new Map<string, Town[]>();
  for (const town of towns) groups.set(town.district, [...(groups.get(town.district) ?? []), town]);
  return [...groups.entries()]
    .map(([district, items]) => ({ district, items, doctors: items.reduce((sum, t) => sum + t.doctorCount, 0) }))
    .sort((a, b) => b.doctors - a.doctors);
};

export default function LocationSelectScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    currentLocation,
    setCurrentLocation,
    detectLocation,
    locationStatus,
    language,
    towns,
    townsStatus,
    reloadTowns,
    theme,
    isDark,
  } = useApp();
  const styles = useThemedStyles(createStyles);

  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [failure, setFailure] = useState<LocationFailure | null>(
    isFailure(locationStatus) && currentLocation.id !== CURRENT_LOCATION_ID ? locationStatus : null
  );

  const usingGps = currentLocation.id === CURRENT_LOCATION_ID;
  const term = query.trim().toLowerCase();
  const groups = useMemo(
    () =>
      groupByDistrict(
        term
          ? towns.filter((town) =>
              [town.name, town.nameBn, town.district, town.districtBn].some((value) => value.toLowerCase().includes(term))
            )
          : towns
      ),
    [towns, term]
  );
  const matchCount = groups.reduce((sum, g) => sum + g.items.length, 0);

  const handleUseGps = async () => {
    setDetecting(true);
    setFailure(null);
    const status = await detectLocation();
    setDetecting(false);
    if (status === 'ready') {
      router.back();
      return;
    }
    if (isFailure(status)) setFailure(status);
  };

  const handleSelectTown = (town: Town) => {
    setCurrentLocation(town);
    router.back();
  };

  const nameOf = (item: { name: string; nameBn: string }) => (language === 'bn' ? item.nameBn : item.name);
  const altNameOf = (item: { name: string; nameBn: string }) => (language === 'bn' ? item.name : item.nameBn);

  const failureCopy = failure ? FAILURE_COPY[failure] : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('location.title')}</Text>
        <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={() => router.back()} hitSlop={8}>
          <X size={20} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.introText}>{t('location.intro')}</Text>

        <TouchableOpacity
          style={[styles.gpsCard, usingGps && styles.cardSelected]}
          activeOpacity={0.8}
          onPress={handleUseGps}
          disabled={detecting}
          accessibilityRole="button"
        >
          <View style={styles.gpsIconCircle}>
            {detecting ? (
              <ActivityIndicator size="small" color={theme.textInverse} />
            ) : (
              <Crosshair size={20} color={theme.textInverse} />
            )}
          </View>
          <View style={styles.flex}>
            <Text style={styles.gpsTitle}>{t('location.useCurrentLocation')}</Text>
            <Text style={styles.gpsSubtitle}>
              {detecting
                ? t('location.detectingShort')
                : usingGps
                  ? `${t('location.usingCurrent')} · ${nameOf(currentLocation)}`
                  : t('location.useCurrentLocationDesc')}
            </Text>
          </View>
          {usingGps && !detecting && <Check size={18} color={theme.primary} strokeWidth={2.5} />}
        </TouchableOpacity>

        {failureCopy && (
          <View style={styles.noticeBox}>
            <AlertTriangle size={18} color={theme.warning} />
            <View style={styles.flex}>
              <Text style={styles.noticeTitle}>{t(failureCopy.title)}</Text>
              <Text style={styles.noticeText}>{t(failureCopy.body)}</Text>
              <View style={styles.noticeActions}>
                {failureCopy.settings && (
                  <TouchableOpacity style={styles.noticeButton} activeOpacity={0.7} onPress={() => Linking.openSettings()}>
                    <Text style={styles.noticeButtonText}>{t('common.openSettings')}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.noticeButton} activeOpacity={0.7} onPress={handleUseGps} disabled={detecting}>
                  <Text style={styles.noticeButtonText}>{t('common.retry')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        <View style={styles.searchBar}>
          <Search size={18} color={theme.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder={t('location.searchPlaceholder')}
            placeholderTextColor={theme.textMuted}
            selectionColor={theme.primary}
            keyboardAppearance={isDark ? 'dark' : 'light'}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={10}>
              <X size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {townsStatus === 'offline' && (
          <View style={styles.offlineBanner}>
            <WifiOff size={14} color={theme.warningText} />
            <Text style={styles.offlineText}>{t('location.townsOffline')}</Text>
            <TouchableOpacity onPress={reloadTowns} hitSlop={8}>
              <RefreshCw size={14} color={theme.warningText} />
            </TouchableOpacity>
          </View>
        )}

        {townsStatus === 'loading' && towns.length === 0 ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={theme.primary} />
            <Text style={styles.stateText}>{t('location.townsLoading')}</Text>
          </View>
        ) : townsStatus === 'error' ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateText}>{t('location.townsFailed')}</Text>
            <TouchableOpacity style={styles.retryButton} activeOpacity={0.8} onPress={reloadTowns}>
              <RefreshCw size={14} color={theme.textInverse} />
              <Text style={styles.retryButtonText}>{t('common.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : matchCount === 0 ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateText}>{t('location.noMatch', { query: query.trim() })}</Text>
          </View>
        ) : (
          groups.map((group) => (
            <View key={group.district} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupTitle}>{language === 'bn' ? group.items[0].districtBn : group.district}</Text>
                <Text style={styles.groupCount}>{t('location.townsCount', { count: group.items.length })}</Text>
              </View>
              {group.items.map((town) => {
                const selected = town.id === currentLocation.id;
                return (
                  <TouchableOpacity
                    key={town.id}
                    style={[styles.townRow, selected && styles.cardSelected]}
                    activeOpacity={0.7}
                    onPress={() => handleSelectTown(town)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <View style={[styles.townIcon, selected && styles.townIconSelected]}>
                      <MapPin size={16} color={selected ? theme.textInverse : theme.textSecondary} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={[styles.townName, selected && styles.townNameSelected]}>{nameOf(town)}</Text>
                      <Text style={styles.townMeta}>
                        {altNameOf(town) !== nameOf(town) ? `${altNameOf(town)} · ` : ''}
                        {t('location.doctorCount', { count: town.doctorCount })}
                      </Text>
                    </View>
                    {selected ? (
                      <View style={styles.selectedBadge}>
                        <Check size={12} color={theme.primaryDark} strokeWidth={3} />
                        <Text style={styles.selectedText}>{t('location.selected')}</Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))
        )}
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
    flex: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scroll: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      padding: 16,
      paddingBottom: 32,
      gap: 12,
    },
    introText: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    gpsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    cardSelected: {
      borderColor: theme.primary,
      backgroundColor: theme.primaryMuted,
    },
    gpsIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    gpsTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    gpsSubtitle: {
      fontSize: 12,
      color: theme.textSecondary,
      marginTop: 2,
    },
    noticeBox: {
      flexDirection: 'row',
      gap: 10,
      padding: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.warning,
      backgroundColor: theme.warningLight,
    },
    noticeTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.warningText,
    },
    noticeText: {
      fontSize: 12,
      color: theme.warningText,
      marginTop: 2,
      lineHeight: 17,
    },
    noticeActions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 10,
    },
    noticeButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.warning,
      backgroundColor: theme.surface,
    },
    noticeButtonText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.warningText,
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      height: 46,
      paddingHorizontal: 12,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: theme.textPrimary,
    },
    offlineBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: theme.warningLight,
    },
    offlineText: {
      flex: 1,
      fontSize: 12,
      color: theme.warningText,
    },
    stateBox: {
      alignItems: 'center',
      gap: 12,
      paddingVertical: 32,
    },
    stateText: {
      fontSize: 13,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    retryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 8,
      backgroundColor: theme.primary,
    },
    retryButtonText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.textInverse,
    },
    group: {
      gap: 8,
    },
    groupHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    groupTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    groupCount: {
      fontSize: 12,
      color: theme.textMuted,
    },
    townRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    townIcon: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surfaceVariant,
    },
    townIconSelected: {
      backgroundColor: theme.primary,
    },
    townName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    townNameSelected: {
      fontWeight: '700',
      color: theme.primaryDark,
    },
    townMeta: {
      fontSize: 12,
      color: theme.textSecondary,
      marginTop: 2,
    },
    selectedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 9999,
      backgroundColor: theme.primaryLight,
    },
    selectedText: {
      fontSize: 11,
      fontWeight: '700',
      color: theme.primaryDark,
    },
  });
