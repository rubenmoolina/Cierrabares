import { Platform, useColorScheme } from 'react-native';
import type { DrinkType, StatKind } from './types';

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
  /** Fondo macizo de las hojas en la web. */
  sheet: string;
  separator: string;
  /** Relleno de campos, chips y pistas de barras. */
  fill: string;
  shadow: string;
  scrim: string;
  accent: string;
  /** Azul para texto pequeño sobre un tinte azul (se lee mejor que el acento puro). */
  accentText: string;
  danger: string;
  ok: string;
}

const light: Palette = {
  bg: '#EEF0F6',
  text: '#15151C',
  textSecondary: 'rgba(60,60,75,0.80)',
  textTertiary: 'rgba(60,60,75,0.76)',
  glass: 'rgba(255,255,255,0.52)',
  glassStrong: 'rgba(255,255,255,0.74)',
  glassBorder: 'rgba(255,255,255,0.75)',
  glassHi: 'rgba(255,255,255,0.9)',
  sheet: '#F4F4FA',
  separator: 'rgba(60,60,75,0.16)',
  fill: 'rgba(120,120,140,0.14)',
  shadow: 'rgba(30,30,70,0.14)',
  scrim: 'rgba(10,10,20,0.28)',
  accent: '#0A6CF0',
  accentText: '#004FB0',
  danger: '#C42B22',
  ok: '#22A354',
};

const dark: Palette = {
  bg: '#08080D',
  text: '#F5F5FA',
  textSecondary: 'rgba(235,235,250,0.72)',
  textTertiary: 'rgba(235,235,250,0.66)',
  glass: 'rgba(38,38,52,0.55)',
  glassStrong: 'rgba(44,44,62,0.84)',
  glassBorder: 'rgba(255,255,255,0.12)',
  glassHi: 'rgba(255,255,255,0.22)',
  sheet: '#232138',
  separator: 'rgba(255,255,255,0.12)',
  fill: 'rgba(150,150,180,0.22)',
  shadow: 'rgba(0,0,0,0.5)',
  scrim: 'rgba(0,0,0,0.5)',
  accent: '#3D95FF',
  accentText: '#8FC2FF',
  danger: '#FF6B62',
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
  coctel: { main: '#FF7A3D', alt: '#FFB020' },
  licor: { main: '#A855F7', alt: '#FF5CA8' },
  sidra: { main: '#8FB339', alt: '#E0C23A' },
  otros: { main: '#8A93A8', alt: '#5AA2FF' },
};

/** El carajillo cuenta aparte del licor, con su propio color (café). */
export const KIND_TINTS: Record<StatKind, Tint> = { ...TINTS, carajillo: { main: '#B07A4F', alt: '#E0A66B' } };
export const kindTint = (k: StatKind): Tint => KIND_TINTS[k];

export const NEUTRAL_TINT: Tint = { main: '#2F6FD0', alt: '#7C4AE0' };

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { c: isDark ? dark : light, isDark };
}

export const MAX_WIDTH = 560;

/** Cifras grandes con aspecto redondeado de iOS (solo Safari/Chrome en web). */
export const roundedFont: string | undefined =
  Platform.OS === 'web' ? 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif' : undefined;

/** Poppins para títulos y cifras grandes (como el logo). Solo en web por ahora; en móvil sigue la del sistema. */
export const titleFont: string | undefined = Platform.OS === 'web' ? "Poppins, ui-rounded, system-ui, -apple-system, sans-serif" : undefined;
