import { initialWindowMetrics } from 'react-native-safe-area-context';
import { Platform, StatusBar, useColorScheme } from 'react-native';
import type { DrinkType } from './types';

export interface Palette {
  bg: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  /** Cristal normal y reforzado (hojas, barra de pestañas). */
  glass: string;
  glassStrong: string;
  glassBorder: string;
  /** Brillo del borde superior del cristal. */
  glassHi: string;
  separator: string;
  /** Relleno de campos, chips y pistas de barras. */
  fill: string;
  shadow: string;
  scrim: string;
  accent: string;
  danger: string;
  ok: string;
}

const light: Palette = {
  bg: '#EEF0F6',
  text: '#15151C',
  textSecondary: 'rgba(60,60,75,0.68)',
  textTertiary: 'rgba(60,60,75,0.42)',
  glass: 'rgba(255,255,255,0.52)',
  glassStrong: 'rgba(255,255,255,0.74)',
  glassBorder: 'rgba(255,255,255,0.75)',
  glassHi: 'rgba(255,255,255,0.9)',
  separator: 'rgba(60,60,75,0.16)',
  fill: 'rgba(120,120,140,0.14)',
  shadow: 'rgba(30,30,70,0.14)',
  scrim: 'rgba(10,10,20,0.28)',
  accent: '#0A7AFF',
  danger: '#E5372D',
  ok: '#22A354',
};

const dark: Palette = {
  bg: '#08080D',
  text: '#F5F5FA',
  textSecondary: 'rgba(235,235,250,0.66)',
  textTertiary: 'rgba(235,235,250,0.38)',
  glass: 'rgba(38,38,52,0.46)',
  glassStrong: 'rgba(48,48,64,0.7)',
  glassBorder: 'rgba(255,255,255,0.14)',
  glassHi: 'rgba(255,255,255,0.22)',
  separator: 'rgba(255,255,255,0.12)',
  fill: 'rgba(150,150,180,0.22)',
  shadow: 'rgba(0,0,0,0.5)',
  scrim: 'rgba(0,0,0,0.5)',
  accent: '#3D95FF',
  danger: '#FF6259',
  ok: '#4CD07D',
};

export interface Tint {
  main: string;
  alt: string;
}

/** Cada bebida tiene su color; el fondo y los acentos cambian con él. */
export const TINTS: Record<DrinkType, Tint> = {
  cerveza: { main: '#F5A30B', alt: '#FF6A3D' },
  vino: { main: '#B3264F', alt: '#6D2BC0' },
  chupito: { main: '#14B8A6', alt: '#2F7BFF' },
  cubata: { main: '#4C6BFF', alt: '#9A4DFF' },
  coctel: { main: '#FF4F8B', alt: '#FF9A3D' },
  licor: { main: '#A855F7', alt: '#FF5CA8' },
  sidra: { main: '#8FB339', alt: '#E0C23A' },
  otros: { main: '#8A93A8', alt: '#5AA2FF' },
};

export const NEUTRAL_TINT: Tint = { main: '#2F6FD0', alt: '#7C4AE0' };

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { c: isDark ? dark : light, isDark };
}

/** Márgenes de seguridad (notch, barra de gestos). En web se usan las variables CSS env(). */
export function padTop(extra = 0): number | string {
  if (Platform.OS === 'web') return `calc(env(safe-area-inset-top, 0px) + ${extra}px)`;
  const base = Platform.OS === 'ios' ? 54 : StatusBar.currentHeight ?? 28;
  return base + extra;
}

export function padBottom(extra = 0): number | string {
  if (Platform.OS === 'web') return `calc(env(safe-area-inset-bottom, 0px) + ${extra}px)`;
  if (Platform.OS === 'android') {
    // Android 15+ dibuja la app bajo la barra de navegación (3 botones o gestos): se suma su altura real.
    return Math.max(initialWindowMetrics?.insets.bottom ?? 0, 10) + extra;
  }
  return 22 + extra;
}

export const MAX_WIDTH = 560;

/** Cifras grandes con aspecto redondeado de iOS (solo Safari/Chrome en web). */
export const roundedFont: string | undefined =
  Platform.OS === 'web' ? 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif' : undefined;
