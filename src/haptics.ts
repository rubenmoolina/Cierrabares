// Vibración al pulsar, al guardar y al sacar una chapa. Se puede apagar en Ajustes.
// En el móvil usa expo-haptics. En la web usa navigator.vibrate: funciona en Android (Chrome) y NO en iPhone (Safari no lo permite).
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

let enabled = true;
export const setHapticsEnabled = (on: boolean) => {
  enabled = on;
};

function webVibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* sin vibración */
  }
}

/** Toque suave. */
export function tap(): void {
  if (!enabled) return;
  if (Platform.OS === 'web') webVibrate(8);
  else void Haptics.selectionAsync().catch(() => {});
}

/** Bebida guardada. */
export function success(): void {
  if (!enabled) return;
  if (Platform.OS === 'web') webVibrate([14, 40, 14]);
  else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Sale una chapa o subes de rango: golpe seco y una ráfaga corta. */
export function chapa(): void {
  if (!enabled) return;
  if (Platform.OS === 'web') webVibrate([30, 50, 15, 40, 15]);
  else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).then(() => setTimeout(() => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}), 140)).catch(() => {});
}
