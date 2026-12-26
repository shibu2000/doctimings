import { useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { payloadOf } from '../services/notifications';
import { useApp } from '../store/AppContext';

const responseKey = (response: Notifications.NotificationResponse) =>
  `${response.notification.request.identifier}_${response.notification.date}_${response.actionIdentifier}`;

export const useNotificationNavigation = () => {
  const router = useRouter();
  const { isHydrated, markNotificationRead } = useApp();
  const handled = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isHydrated) return;

    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const key = responseKey(response);
      if (handled.current.has(key)) return;
      handled.current.add(key);
      Notifications.clearLastNotificationResponse();
      const payload = payloadOf(response);
      if (!payload) return;
      markNotificationRead(payload.notificationId);
      if (payload.kind === 'alert' && payload.doctorId) {
        router.push(`/doctor/${payload.doctorId}`);
      } else {
        router.push('/(tabs)/visits');
      }
    };

    open(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [isHydrated]);
};
