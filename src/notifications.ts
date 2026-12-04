// Avisos de resumen programados en el propio móvil (sin servidor).
// Solo en la app nativa: en la web de iPhone las notificaciones programadas necesitan un servidor.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const notificationsSupported = Platform.OS !== 'web';

export async function enableSummaryNotifications(): Promise<'ok' | 'denied' | 'unsupported'> {
  if (!notificationsSupported) return 'unsupported';
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('resumenes', {
      name: 'Resúmenes',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  const T = Notifications.SchedulableTriggerInputTypes;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Tu resumen semanal', body: 'Mira cómo ha ido tu semana.' },
    trigger: { type: T.WEEKLY, weekday: 2, hour: 10, minute: 0, channelId: 'resumenes' },
  });
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Tu resumen mensual', body: 'Ya puedes ver tu mes en bebidas.' },
    trigger: { type: T.MONTHLY, day: 1, hour: 10, minute: 0, channelId: 'resumenes' },
  });
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Tu rewind del año', body: 'Tu año en bebidas está listo.' },
    trigger: { type: T.YEARLY, day: 31, month: 12, hour: 20, minute: 0, channelId: 'resumenes' },
  });
  return 'ok';
}

export async function disableSummaryNotifications(): Promise<void> {
  if (!notificationsSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
