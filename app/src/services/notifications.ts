import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const REMINDER_CHANNEL_ID = 'reminders';
const BRAND_COLOR = '#0F766E';

export interface NotificationPayload {
  kind: 'reminder' | 'alert';
  notificationId: string;
  visitId?: string;
  doctorId?: string;
}

export interface LocalNotification {
  identifier: string;
  title: string;
  body: string;
  data: NotificationPayload;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

let channelName = 'Visit reminders';

export const setReminderChannelName = (name: string) => {
  channelName = name;
};

const ensureChannel = async () => {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: channelName,
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: BRAND_COLOR,
    vibrationPattern: [0, 250, 250, 250]
  });
};

export const hasNotificationPermission = async (): Promise<boolean> => {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

const toContent = ({ title, body, data }: LocalNotification): Notifications.NotificationContentInput => ({
  title,
  body,
  data: { ...data },
  color: BRAND_COLOR
});

export const scheduleNotificationAt = async (notification: LocalNotification, date: Date): Promise<string | null> => {
  try {
    await ensureChannel();
    return await Notifications.scheduleNotificationAsync({
      identifier: notification.identifier,
      content: toContent(notification),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: REMINDER_CHANNEL_ID }
    });
  } catch {
    return null;
  }
};

export const presentNotificationNow = async (notification: LocalNotification): Promise<void> => {
  try {
    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      identifier: notification.identifier,
      content: toContent(notification),
      trigger: { channelId: REMINDER_CHANNEL_ID }
    });
  } catch {}
};

export const cancelScheduledNotification = async (identifier: string): Promise<void> => {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {}
};

export const cancelAllScheduledNotifications = async (): Promise<void> => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
};

export const payloadOf = (response: Notifications.NotificationResponse | null): NotificationPayload | null => {
  const data = response?.notification.request.content.data as Partial<NotificationPayload> | undefined;
  if (!data || (data.kind !== 'reminder' && data.kind !== 'alert') || typeof data.notificationId !== 'string') return null;
  return {
    kind: data.kind,
    notificationId: data.notificationId,
    visitId: typeof data.visitId === 'string' ? data.visitId : undefined,
    doctorId: typeof data.doctorId === 'string' ? data.doctorId : undefined
  };
};
