// Vibración al pulsar, al guardar y al sacar una chapa. Se puede apagar en Ajustes.
// En el móvil usa expo-haptics. En la web, navigator.vibrate en Android; en iPhone Safari no lo tiene (ver HapticTap.web.tsx).
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

let enabled = true;
export const hapticsOn = () => enabled;
export const setHapticsEnabled = (on: boolean) => {
  enabled = on;
};

// iPhone con iOS 17.4 a 26.4: un interruptor <input type="checkbox" switch> da un golpecito al pulsarlo por código. Apple lo cerró en iOS 26.5,
// así que solo queda para lo que no nace de un toque (las chapas); al guardar una bebida lo da HapticTap.
function iosPulse() {
  // Como hacen las librerías que lo usan (ios-haptics): se crea una etiqueta oculta con un interruptor, se pulsa y se quita.
  try {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    // Invisible pero dentro de la página (algunos Safari no dan golpecito si el control tiene display:none).
    label.style.cssText = 'position:fixed;left:-100px;top:-100px;width:1px;height:1px;opacity:0;pointer-events:none;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    label.appendChild(input);
    document.body.appendChild(label);
    label.click();
    label.remove();
  } catch {
    /* sin vibración */
  }
}

function webVibrate(pattern: number | number[]) {
  try {
    if (typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
      return;
    }
    // Un golpecito por cada tramo de vibración del patrón.
    const parts = Array.isArray(pattern) ? pattern : [pattern];
    let t = 0;
    parts.forEach((ms, i) => {
      if (i % 2 === 0) {
        if (t === 0) iosPulse();
        else setTimeout(iosPulse, t);
      }
      t += ms;
    });
  } catch {
    /* sin vibración */
  }
}

/** Toque corto al pulsar un botón que abre algo. En iPhone lo da el propio botón (HapticTap). */
export function tapFeedback(): void {
  if (!enabled) return;
  if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') webVibrate(14);
}

/** Bebida guardada. */
export function success(): void {
  if (!enabled) return;
  if (Platform.OS === 'web') {
    // En iPhone el golpecito ya lo ha dado el propio botón (HapticTap): repetirlo aquí sonaría doble.
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') webVibrate([14, 40, 14]);
  }
  else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Sale una chapa o subes de rango: golpe seco y una ráfaga corta. */
export function chapa(): void {
  if (!enabled) return;
  if (Platform.OS === 'web') webVibrate([30, 50, 15, 40, 15]);
  else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).then(() => setTimeout(() => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}), 140)).catch(() => {});
}
