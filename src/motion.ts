// «Reducir movimiento»: si el móvil o el navegador lo tienen activado, las animaciones decorativas pasan a duración 0.
import { AccessibilityInfo, Animated, Platform } from 'react-native';

let reduce = false;

export const reduceMotion = () => reduce;

/** Duración efectiva: 0 si la persona pidió menos movimiento. */
export const ms = (n: number) => (reduce ? 0 : n);

/** Muelle normal, o salto directo si se pidió menos movimiento. */
export function spring(v: Animated.Value, cfg: Animated.SpringAnimationConfig): Animated.CompositeAnimation {
  if (reduce) return Animated.timing(v, { toValue: cfg.toValue as number, duration: 0, useNativeDriver: cfg.useNativeDriver });
  return Animated.spring(v, cfg);
}

function init() {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reduce = mq.matches;
      mq.addEventListener?.('change', (e) => {
        reduce = e.matches;
      });
      return;
    }
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      reduce = v;
    });
    AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => {
      reduce = v;
    });
  } catch {
    // Sin soporte: se deja el movimiento normal.
  }
}

init();
