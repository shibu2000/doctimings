import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { LocationItem, MyVisit, AppNotification, LanguageCode, ThemeMode } from '../types';
import i18n, { loadStoredLanguage, setAppLanguage } from '../locales/i18n';
import { ThemeColors, getThemeColors } from '../constants/theme';
import { api, Town } from '../services/api';
import { detectCoords, locationFromCoords, LocationFailure, MEDINIPUR } from '../services/location';
import { formatTimeOfDay, istToday } from '../services/doctorMapper';
import {
  cancelAllScheduledNotifications,
  cancelScheduledNotification,
  hasNotificationPermission,
  presentNotificationNow,
  requestNotificationPermission,
  scheduleNotificationAt,
  setReminderChannelName
} from '../services/notifications';
import {
  detectVisitAlerts,
  formatVisitDate,
  isUpcomingVisit,
  reminderTime,
  VisitAlert,
  visitStartTime
} from '../services/visitSchedule';

export type LocationStatus = 'detecting' | 'ready' | LocationFailure;
export type TownsStatus = 'loading' | 'ready' | 'offline' | 'error';
export type ReminderOutcome = 'scheduled' | 'none' | 'disabled' | 'denied' | 'past' | 'failed';
export type VisitInput = Omit<MyVisit, 'id' | 'createdAt' | 'status' | 'reminderAt' | 'notificationId'>;

interface AppContextType {
  isHydrated: boolean;
  currentLocation: LocationItem;
  setCurrentLocation: (loc: LocationItem) => Promise<void>;
  locationStatus: LocationStatus;
  detectLocation: () => Promise<LocationStatus>;
  towns: Town[];
  townsStatus: TownsStatus;
  reloadTowns: () => Promise<void>;
  searchRadius: number;
  setSearchRadius: (radius: number) => void;
  language: LanguageCode;
  changeLanguage: (lang: LanguageCode) => Promise<void>;
  themeMode: ThemeMode;
  isDark: boolean;
  theme: ThemeColors;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  visits: MyVisit[];
  saveVisit: (input: VisitInput, visitId?: string) => Promise<{ visit: MyVisit; reminder: ReminderOutcome }>;
  cancelVisit: (id: string) => Promise<void>;
  remindersEnabled: boolean;
  setRemindersEnabled: (enabled: boolean) => Promise<boolean>;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  clearLocalData: () => Promise<void>;
  isOffline: boolean;
  lastSyncedAt: number | null;
  refreshSync: () => Promise<boolean>;
  submitReport: (reportData: {
    doctorId?: string;
    establishmentId?: string;
    issueType: string;
    issueTitle: string;
    description: string;
    severity?: 'low' | 'medium' | 'high';
    reporterPhone?: string;
  }) => Promise<{ success: boolean; data?: any; error?: string }>;
}

const STORAGE_KEYS = {
  LOCATION: 'user_selected_location',
  TOWNS: 'cached_towns_v2',
  RADIUS: 'user_search_radius',
  VISITS: 'user_saved_visits',
  NOTIFICATIONS: 'user_notifications',
  DELIVERED: 'delivered_notification_keys',
  REMINDERS_ENABLED: 'visit_reminders_enabled',
  THEME_MODE: 'user_theme_preference',
};

const LEGACY_SAMPLE_IDS = new Set(['visit-1', 'notif-1', 'notif-2', 'notif-3']);
const CURRENT_LOCATION_ID = 'current-location';
const ALERT_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const MAX_DELIVERED_KEYS = 500;

const loadStoredList = async <T extends { id: string }>(key: string): Promise<T[]> => {
  const stored = await AsyncStorage.getItem(key);
  if (!stored) return [];
  const items = JSON.parse(stored) as T[];
  const kept = items.filter((item) => !LEGACY_SAMPLE_IDS.has(item.id));
  if (kept.length !== items.length) await AsyncStorage.setItem(key, JSON.stringify(kept));
  return kept;
};

const persist = (key: string, value: unknown) => {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => undefined);
};

const withoutReminder = (visit: MyVisit): MyVisit => ({ ...visit, reminderAt: undefined, notificationId: undefined });

const sortByNewest = (items: AppNotification[]) =>
  [...items].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

const reminderText = (visit: MyVisit, language: LanguageCode) => {
  const t = i18n.getFixedT(language);
  const start = visitStartTime(visit);
  return {
    title: t('notifications.reminderTitle', { doctor: visit.doctorName }),
    body: t('notifications.reminderBody', {
      date: formatVisitDate(visit.visitDate, language),
      time: start ? formatTimeOfDay(start, language) : visit.visitTime,
      place: visit.establishmentName
    })
  };
};

const alertText = (visit: MyVisit, alert: VisitAlert, language: LanguageCode) => {
  const t = i18n.getFixedT(language);
  const base = { doctor: visit.doctorName, date: formatVisitDate(visit.visitDate, language), place: visit.establishmentName };
  const reason = alert.reason ? t('notifications.reasonSuffix', { reason: alert.reason }) : '';
  if (alert.type === 'unavailable') {
    return { title: t('notifications.unavailableTitle', base), body: t('notifications.unavailableBody', base) + reason };
  }
  if (alert.type === 'changed') {
    const time = alert.startTime
      ? [alert.startTime, alert.endTime].filter((v): v is string => Boolean(v)).map((v) => formatTimeOfDay(v, language)).join(' – ')
      : '';
    return {
      title: t('notifications.changedTitle', base),
      body: (time ? t('notifications.changedBody', { ...base, time }) : t('notifications.changedBodyNoTime', base)) + reason
    };
  }
  return {
    title: t('notifications.lateTitle', base),
    body:
      (alert.expectedAt
        ? t('notifications.lateBody', { ...base, time: formatTimeOfDay(alert.expectedAt, language) })
        : t('notifications.lateBodyNoTime', base)) + reason
  };
};

const reminderNotification = (visit: MyVisit, reminderAt: string): AppNotification => {
  const en = reminderText(visit, 'en');
  const bn = reminderText(visit, 'bn');
  return {
    id: `reminder_${visit.id}_${Date.parse(reminderAt)}`,
    type: 'visit_reminder',
    title: en.title,
    titleBn: bn.title,
    message: en.body,
    messageBn: bn.body,
    timestamp: reminderAt,
    read: false,
    targetId: visit.id,
    targetType: 'visit',
    visitId: visit.id,
  };
};

const alertNotification = (visit: MyVisit, alert: VisitAlert): AppNotification => {
  const en = alertText(visit, alert, 'en');
  const bn = alertText(visit, alert, 'bn');
  return {
    id: `alert_${visit.id}_${visit.visitDate}_${alert.type}`,
    type: 'chamber_update',
    title: en.title,
    titleBn: bn.title,
    message: en.body,
    messageBn: bn.body,
    timestamp: new Date().toISOString(),
    read: false,
    targetId: visit.doctorId,
    targetType: 'doctor',
    visitId: visit.id,
  };
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [isHydrated, setIsHydrated] = useState(false);
  const [currentLocation, setCurrentLocationState] = useState<LocationItem>(MEDINIPUR);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('detecting');
  const [towns, setTowns] = useState<Town[]>([]);
  const [townsStatus, setTownsStatus] = useState<TownsStatus>('loading');
  const [searchRadius, setSearchRadiusState] = useState<number>(15);
  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [visits, setVisits] = useState<MyVisit[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [remindersEnabled, setRemindersEnabledState] = useState<boolean>(true);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const visitsRef = useRef<MyVisit[]>([]);
  const notificationsRef = useRef<AppNotification[]>([]);
  const deliveredRef = useRef<Set<string>>(new Set());
  const remindersEnabledRef = useRef(true);
  const languageRef = useRef<LanguageCode>('en');
  const alertCheckRef = useRef<{ running: boolean; lastRun: number }>({ running: false, lastRun: 0 });

  const isDark = themeMode === 'system' ? systemColorScheme === 'dark' : themeMode === 'dark';
  const theme = getThemeColors(isDark);

  const commitVisits = (next: MyVisit[]) => {
    visitsRef.current = next;
    setVisits(next);
    persist(STORAGE_KEYS.VISITS, next);
  };

  const commitNotifications = (next: AppNotification[]) => {
    notificationsRef.current = next;
    setNotifications(next);
    persist(STORAGE_KEYS.NOTIFICATIONS, next);
  };

  const addNotifications = (items: AppNotification[]) => {
    const fresh = items.filter((item) => !deliveredRef.current.has(item.id));
    if (!fresh.length) return [];
    fresh.forEach((item) => deliveredRef.current.add(item.id));
    persist(STORAGE_KEYS.DELIVERED, [...deliveredRef.current].slice(-MAX_DELIVERED_KEYS));
    commitNotifications(sortByNewest([...fresh, ...notificationsRef.current]));
    return fresh;
  };

  const syncFiredReminders = () => {
    const now = Date.now();
    addNotifications(
      visitsRef.current
        .filter((v) => v.status === 'planned' && v.notificationId && v.reminderAt && Date.parse(v.reminderAt) <= now)
        .map((v) => reminderNotification(v, v.reminderAt as string))
    );
  };

  const checkVisitUpdates = async () => {
    const state = alertCheckRef.current;
    if (state.running || Date.now() - state.lastRun < ALERT_CHECK_INTERVAL_MS) return;
    const today = istToday().date;
    const upcoming = visitsRef.current.filter((v) => isUpcomingVisit(v, today));
    if (!upcoming.length) return;
    state.running = true;
    try {
      const doctorIds = [...new Set(upcoming.map((v) => v.doctorId))];
      const results = await Promise.allSettled(doctorIds.map(async (id) => [id, await api.getDoctorUpdates(id)] as const));
      const updates = new Map(results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])));
      if (!updates.size) return;
      state.lastRun = Date.now();
      const candidates = upcoming.flatMap((visit) => {
        const doctorUpdates = updates.get(visit.doctorId);
        return doctorUpdates ? detectVisitAlerts(visit, doctorUpdates, today).map((alert) => ({ visit, alert })) : [];
      });
      const fresh = addNotifications(candidates.map(({ visit, alert }) => alertNotification(visit, alert)));
      if (!fresh.length || !remindersEnabledRef.current || !(await hasNotificationPermission())) return;
      await Promise.all(
        fresh.map((item) =>
          presentNotificationNow({
            identifier: item.id,
            title: languageRef.current === 'bn' ? item.titleBn : item.title,
            body: languageRef.current === 'bn' ? item.messageBn : item.message,
            data: { kind: 'alert', notificationId: item.id, visitId: item.visitId, doctorId: item.targetId },
          })
        )
      );
    } finally {
      state.running = false;
    }
  };

  const refreshBackgroundState = () => {
    syncFiredReminders();
    checkVisitUpdates().catch(() => undefined);
  };

  useEffect(() => {
    const initializeState = async () => {
      try {
        const storedLang = (await loadStoredLanguage()) as LanguageCode;
        languageRef.current = storedLang;
        setLanguageState(storedLang);
        setReminderChannelName(i18n.t('notifications.channelName'));

        const storedTheme = await AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE);
        if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
          setThemeModeState(storedTheme);
        }

        const storedRadius = await AsyncStorage.getItem(STORAGE_KEYS.RADIUS);
        if (storedRadius) setSearchRadiusState(Number(storedRadius));

        const storedReminders = await AsyncStorage.getItem(STORAGE_KEYS.REMINDERS_ENABLED);
        const enabled = storedReminders !== 'false';
        remindersEnabledRef.current = enabled;
        setRemindersEnabledState(enabled);

        const storedVisits = await loadStoredList<MyVisit>(STORAGE_KEYS.VISITS);
        visitsRef.current = storedVisits;
        setVisits(storedVisits);

        const storedNotifications = await loadStoredList<AppNotification>(STORAGE_KEYS.NOTIFICATIONS);
        notificationsRef.current = storedNotifications;
        setNotifications(storedNotifications);

        const delivered = await AsyncStorage.getItem(STORAGE_KEYS.DELIVERED);
        deliveredRef.current = new Set([
          ...(delivered ? (JSON.parse(delivered) as string[]) : []),
          ...storedNotifications.map((n) => n.id),
        ]);
      } catch {}

      setIsHydrated(true);
      resolveLocation();
      refreshSync();
      refreshBackgroundState();
    };

    initializeState();

    const appStateSub = AppState.addEventListener('change', (next) => {
      if (next === 'active') refreshBackgroundState();
    });
    const receivedSub = Notifications.addNotificationReceivedListener(() => syncFiredReminders());
    return () => {
      appStateSub.remove();
      receivedSub.remove();
    };
  }, []);

  const loadTowns = async (): Promise<{ towns: Town[]; fallback: LocationItem }> => {
    setTownsStatus('loading');
    try {
      const result = await api.towns();
      setTowns(result.towns);
      setTownsStatus('ready');
      persist(STORAGE_KEYS.TOWNS, result.towns);
      return { towns: result.towns, fallback: { ...MEDINIPUR, ...result.defaultLocation } };
    } catch {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.TOWNS).catch(() => null);
      const list = cached ? (JSON.parse(cached) as Town[]) : [];
      setTowns(list);
      setTownsStatus(list.length ? 'offline' : 'error');
      return { towns: list, fallback: MEDINIPUR };
    }
  };

  const reloadTowns = async () => {
    await loadTowns();
  };

  const resolveLocation = async () => {
    setLocationStatus('detecting');
    const [{ towns: list, fallback }, position, saved] = await Promise.all([
      loadTowns(),
      detectCoords(),
      AsyncStorage.getItem(STORAGE_KEYS.LOCATION).catch(() => null)
    ]);
    if (position.ok) {
      setCurrentLocationState(locationFromCoords(list, position.latitude, position.longitude));
      setLocationStatus('ready');
      return;
    }
    const manual = saved ? (JSON.parse(saved) as LocationItem) : null;
    const savedTown = manual && manual.id !== CURRENT_LOCATION_ID ? list.find((town) => town.id === manual.id) ?? manual : null;
    setCurrentLocationState(savedTown ?? fallback);
    setLocationStatus(position.reason);
  };

  const detectLocation = async (): Promise<LocationStatus> => {
    const position = await detectCoords();
    if (!position.ok) return position.reason;
    const list = towns.length ? towns : (await loadTowns()).towns;
    setCurrentLocationState(locationFromCoords(list, position.latitude, position.longitude));
    setLocationStatus('ready');
    return 'ready';
  };

  const setCurrentLocation = async (loc: LocationItem) => {
    setCurrentLocationState(loc);
    setLocationStatus('ready');
    if (loc.id === CURRENT_LOCATION_ID) return;
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LOCATION, JSON.stringify(loc));
    } catch {}
  };

  const setSearchRadius = async (radius: number) => {
    setSearchRadiusState(radius);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.RADIUS, String(radius));
    } catch {}
  };

  const changeLanguage = async (lang: LanguageCode) => {
    languageRef.current = lang;
    setLanguageState(lang);
    await setAppLanguage(lang);
    setReminderChannelName(i18n.t('notifications.channelName'));
  };

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, mode);
    } catch {}
  };

  const scheduleReminder = async (visit: MyVisit, askPermission: boolean): Promise<{ visit: MyVisit; outcome: ReminderOutcome }> => {
    const option = visit.reminder ?? 'none';
    if (option === 'none') return { visit, outcome: 'none' };
    if (!remindersEnabledRef.current) return { visit, outcome: 'disabled' };
    const start = visitStartTime(visit);
    const at = start ? reminderTime(visit.visitDate, start, option) : null;
    if (!at || at.getTime() <= Date.now()) return { visit, outcome: 'past' };
    const granted = askPermission ? await requestNotificationPermission() : await hasNotificationPermission();
    if (!granted) return { visit, outcome: 'denied' };
    const reminderAt = at.toISOString();
    const text = reminderText(visit, languageRef.current);
    const notificationId = await scheduleNotificationAt(
      {
        identifier: `reminder_${visit.id}`,
        title: text.title,
        body: text.body,
        data: { kind: 'reminder', notificationId: reminderNotification(visit, reminderAt).id, visitId: visit.id, doctorId: visit.doctorId },
      },
      at
    );
    if (!notificationId) return { visit, outcome: 'failed' };
    return { visit: { ...visit, reminderAt, notificationId }, outcome: 'scheduled' };
  };

  const saveVisit = async (input: VisitInput, visitId?: string) => {
    const existing = visitId ? visitsRef.current.find((v) => v.id === visitId) : undefined;
    syncFiredReminders();
    if (existing?.notificationId) await cancelScheduledNotification(existing.notificationId);
    const draft: MyVisit = withoutReminder({
      ...existing,
      ...input,
      id: existing?.id ?? `visit-${Date.now()}`,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      status: 'planned',
    });
    const { visit, outcome } = await scheduleReminder(draft, true);
    commitVisits(existing ? visitsRef.current.map((v) => (v.id === visit.id ? visit : v)) : [visit, ...visitsRef.current]);
    alertCheckRef.current.lastRun = 0;
    checkVisitUpdates().catch(() => undefined);
    return { visit, reminder: outcome };
  };

  const cancelVisit = async (id: string) => {
    const visit = visitsRef.current.find((v) => v.id === id);
    syncFiredReminders();
    if (visit?.notificationId) await cancelScheduledNotification(visit.notificationId);
    commitVisits(visitsRef.current.map((v) => (v.id === id ? { ...withoutReminder(v), status: 'cancelled' as const } : v)));
  };

  const setRemindersEnabled = async (enabled: boolean) => {
    if (!enabled) {
      syncFiredReminders();
      remindersEnabledRef.current = false;
      setRemindersEnabledState(false);
      persist(STORAGE_KEYS.REMINDERS_ENABLED, false);
      await cancelAllScheduledNotifications();
      commitVisits(visitsRef.current.map(withoutReminder));
      return true;
    }
    if (!(await requestNotificationPermission())) return false;
    remindersEnabledRef.current = true;
    setRemindersEnabledState(true);
    persist(STORAGE_KEYS.REMINDERS_ENABLED, true);
    const today = istToday().date;
    const rescheduled = await Promise.all(
      visitsRef.current.map(async (v) => (isUpcomingVisit(v, today) && !v.notificationId ? (await scheduleReminder(v, false)).visit : v))
    );
    commitVisits(rescheduled);
    return true;
  };

  const markNotificationRead = (id: string) => {
    if (!notificationsRef.current.some((n) => n.id === id)) syncFiredReminders();
    commitNotifications(notificationsRef.current.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    commitNotifications(notificationsRef.current.map((n) => ({ ...n, read: true })));
  };

  const clearNotifications = () => {
    commitNotifications([]);
  };

  const clearLocalData = async () => {
    await cancelAllScheduledNotifications();
    visitsRef.current = [];
    notificationsRef.current = [];
    deliveredRef.current = new Set();
    setVisits([]);
    setNotifications([]);
    try {
      await AsyncStorage.multiRemove([STORAGE_KEYS.VISITS, STORAGE_KEYS.NOTIFICATIONS, STORAGE_KEYS.DELIVERED]);
    } catch {}
  };

  const refreshSync = async () => {
    const healthy = await api.checkHealth();
    setIsOffline(!healthy);
    if (healthy) setLastSyncedAt(Date.now());
    return healthy;
  };

  const submitReport = async (reportData: {
    doctorId?: string;
    establishmentId?: string;
    issueType: string;
    issueTitle: string;
    description: string;
    severity?: 'low' | 'medium' | 'high';
    reporterPhone?: string;
  }) => {
    return api.submitReport(reportData);
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        currentLocation,
        setCurrentLocation,
        locationStatus,
        detectLocation,
        towns,
        townsStatus,
        reloadTowns,
        searchRadius,
        setSearchRadius,
        language,
        changeLanguage,
        themeMode,
        isDark,
        theme,
        setThemeMode,
        visits,
        saveVisit,
        cancelVisit,
        remindersEnabled,
        setRemindersEnabled,
        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        clearLocalData,
        isOffline,
        lastSyncedAt,
        refreshSync,
        submitReport,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
