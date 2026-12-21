import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

type Part = string | { c: [number, number, number] };

// Iconos de línea sobre una cuadrícula de 24. Los de bebida se dibujan a mano.
const ICONS: Record<string, Part[]> = {
  cerveza: [
    'M6 8h9v10.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 6 18.5V8z',
    'M15 10h1.5a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H15',
    'M6 8V6.5A2.5 2.5 0 0 1 8.5 4h4A2.5 2.5 0 0 1 15 6.5V8',
    'M9.2 11.5v5M11.8 11.5v5',
  ],
  vino: ['M7.5 3h9c.3 4.5-.8 8-4.5 8S7.2 7.5 7.5 3z', 'M12 11v9', 'M8.5 20.5h7', 'M7.8 7h8.4'],
  chupito: ['M7 4h10l-1.4 14.6a2 2 0 0 1-2 1.8h-3.2a2 2 0 0 1-2-1.8L7 4z', 'M7.5 9.5h9'],
  cubata: [
    'M7 3.5h10l-1.2 15.6a1.8 1.8 0 0 1-1.8 1.7h-4a1.8 1.8 0 0 1-1.8-1.7L7 3.5z',
    'M13.5 3.5L16 1',
    'M9.6 9.2h3v3h-3z',
    'M12.4 13.4h3v3h-3z',
  ],
  coctel: ['M4 4.5h16L12 13 4 4.5z', 'M12 13v7', 'M8 20.5h8', 'M7.6 8h8.8'],
  licor: ['M10 2.5h4v3.2l1.6 2.8V19a2 2 0 0 1-2 2h-3.2a2 2 0 0 1-2-2V8.5L10 5.7V2.5z', 'M8.4 13h7.2'],
  sidra: ['M12 8.5C10 6.6 5.8 7.4 5.8 12c0 4 2 8.5 4.2 8.5 1 0 1.2-.7 2-.7s1 .7 2 .7c2.2 0 4.2-4.500 4.200-8.500 0-4.600-4.200-5.400-6.200-3.500z', 'M12 8.5c0-2 .9-3.800 3-5'],
  otros: [{ c: [12, 12, 8.5] }, 'M8.500 12h.01', 'M12 12h.01', 'M15.500 12h.01'],
  plus: ['M12 5v14', 'M5 12h14'],
  chapa: [
    'M3 9a9 3.3 0 1 0 18 0a9 3.3 0 1 0-18 0',
    'M6.6 9a5.4 1.8 0 1 0 10.8 0a5.4 1.8 0 1 0-10.8 0',
    'M3 9.3 L2.8 15.00 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 q1.15 2.1 2.30 0 L21 9.3',
    'M5.10 11.52V15.00',
    'M7.40 12.24V15.00',
    'M9.70 12.59V15.00',
    'M12.00 12.70V15.00',
    'M14.30 12.59V15.00',
    'M16.60 12.24V15.00',
    'M18.90 11.52V15.00',
  ],
  list: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4.5 6h.01', 'M4.5 12h.01', 'M4.5 18h.01'],
  chart: ['M5 20v-7', 'M12 20V5', 'M19 20v-10'],
  sliders: ['M4 7h9', 'M17 7h3', 'M4 17h3', 'M11 17h9', { c: [15, 7, 2] }, { c: [9, 17, 2] }],
  search: [{ c: [11, 11, 6.5] }, 'M16 16l4.5 4.5'],
  back: ['M14.5 5L7.5 12l7 7'],
  next: ['M9.5 5l7 7-7 7'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  scan: ['M4 8V6a2 2 0 0 1 2-2h2', 'M16 4h2a2 2 0 0 1 2 2v2', 'M20 16v2a2 2 0 0 1-2 2h-2', 'M8 20H6a2 2 0 0 1-2-2v-2', 'M7 12h10'],
  trash: ['M5 7h14', 'M9 7V5h6v2', 'M7 7l1 12h8l1-12'],
  pencil: ['M4 20l1-4L16 5l3 3L8 19l-4 1z'],
  repeat: ['M17 3l3 3-3 3', 'M4 11V9a3 3 0 0 1 3-3h13', 'M7 21l-3-3 3-3', 'M20 13v2a3 3 0 0 1-3 3H4'],
  bell: ['M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z', 'M10 20.5a2 2 0 0 0 4 0'],
  star: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8L12 3.5z'],
  download: ['M12 4v11', 'M7.5 11L12 15.5 16.5 11', 'M5 20h14'],
  upload: ['M12 16V5', 'M7.5 9L12 4.5 16.5 9', 'M5 20h14'],
  share: ['M12 15V4', 'M8 8l4-4 4 4', 'M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'],
  vibrate: ['M8 4h8a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M3.5 9v6', 'M20.5 9v6'],
  sparkle: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', 'M19 16v4', 'M17 18h4'],
  info: [{ c: [12, 12, 9] }, 'M12 11v5', 'M12 8h.01'],
  // Insignias de los rangos del Ascómetro: objetos sencillos, no los personajes.
  r_taza: ['M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z', 'M16 10h1.5a2.5 2.5 0 0 1 0 5H16', 'M8.5 3.5c0 1 1 1 1 2M12.5 3.5c0 1 1 1 1 2', 'M10.5 9V6.5', 'M9.6 5h1.8v1.5H9.6z'],
  r_venda: ['M4.5 14.5l9.5-9.5a3.2 3.2 0 0 1 4.5 4.5l-9.5 9.5a3.2 3.2 0 0 1-4.5-4.5z', 'M9.5 12l2.500-2.500 2.500 2.500-2.500 2.500z', 'M7.500 14.500h.01M16.500 9.500h.01'],
  r_tirantes: ['M7 3v13M17 3v13', 'M4 16h16', 'M5.5 16v3.500h3V16M15.500 16v3.500h3V16'],
  r_sombrero: ['M6.500 11a5.500 5.500 0 0 1 11 0c0 2.200-1 3.200-2.200 3.800V18H8.700v-3.200C7.500 14.200 6.500 13.200 6.500 11z', { c: [9.500, 11.200, 1.200] }, { c: [14.500, 11.200, 1.200] }, 'M10.800 18v-2M13.200 18v-2', 'M12 13.500h.01'],
  r_taburete: ['M5 7h14v2.500H5z', 'M7 9.500l-1.500 10.500M17 9.500l1.500 10.500M12 9.500V20', 'M6.300 15h11.400'],
  r_leon: [{ c: [12, 12.5, 8.5] }, { c: [12, 13, 5] }, 'M5.500 6.500L4 4M18.500 6.500L20 4', 'M10 12h.01M14 12h.01', 'M11 14h2l-1 1.200z', 'M10.300 16.600c.9.600 2.500.6 3.400 0'],
  r_robot: ['M7.500 8h9a1.500 1.500 0 0 1 1.500 1.500V16a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 6 16V9.500A1.500 1.500 0 0 1 7.500 8z', 'M12 8V5.500', { c: [12, 4.5, 1] }, 'M8.500 11h7v2h-7z', 'M9.500 15.500h5'],
  r_matraz: ['M9.500 3h5', 'M10.500 3v6l-5 9a2 2 0 0 0 1.800 3h9.400a2 2 0 0 0 1.800-3l-5-9V3', 'M7.800 15.500h8.400', { c: [11, 18, 0.7] }, 'M14 18.500h.01'],
  r_placa: ['M12 3l7 3v5.500c0 4.500-3 7.500-7 9.500-4-2-7-5-7-9.500V6l7-3z', 'M12 8.500l1 2.200 2.400.3-1.800 1.600.5 2.400L12 13.800l-2.100 1.200.5-2.400-1.800-1.600 2.400-.3z'],
  r_vaso: ['M6 5h12l-1.300 14a1.500 1.500 0 0 1-1.500 1.300H8.800A1.500 1.500 0 0 1 7.300 19L6 5z', 'M9.500 9h3v3h-3z', 'M13 12.500h2.500V15H13z', 'M6.400 8h11.200'],
  r_cuba: ['M7 9.500c-1.500 2-1.500 6.500 0 8.500h10c1.500-2 1.500-6.500 0-8.500H7z', 'M6.700 12h10.600M6.700 15.500h10.600', 'M8.500 5.500a3.500 1.200 0 1 0 7 0a3.500 1.200 0 1 0-7 0'],
};

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 24,
  color,
  strokeWidth = 1.8,
  filled = false,
}: {
  name: string;
  size?: number;
  color: string;
  strokeWidth?: number;
  filled?: boolean;
}) {
  if (name === 'chapa') {
    // Chapa de botella vista desde arriba: disco dentado macizo con aro interior y un brillo.
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12.00 1.70 A1.95 1.95 0 0 1 15.18 2.20 A1.95 1.95 0 0 1 18.05 3.67 A1.95 1.95 0 0 1 20.33 5.95 A1.95 1.95 0 0 1 21.80 8.82 A1.95 1.95 0 0 1 22.30 12.00 A1.95 1.95 0 0 1 21.80 15.18 A1.95 1.95 0 0 1 20.33 18.05 A1.95 1.95 0 0 1 18.05 20.33 A1.95 1.95 0 0 1 15.18 21.80 A1.95 1.95 0 0 1 12.00 22.30 A1.95 1.95 0 0 1 8.82 21.80 A1.95 1.95 0 0 1 5.95 20.33 A1.95 1.95 0 0 1 3.67 18.05 A1.95 1.95 0 0 1 2.20 15.18 A1.95 1.95 0 0 1 1.70 12.00 A1.95 1.95 0 0 1 2.20 8.82 A1.95 1.95 0 0 1 3.67 5.95 A1.95 1.95 0 0 1 5.95 3.67 A1.95 1.95 0 0 1 8.82 2.20 A1.95 1.95 0 0 1 12.00 1.70z" fill={color} />
        <Circle cx={12} cy={12} r={7.6} stroke="rgba(0,0,0,0.3)" strokeWidth={1} fill="rgba(25,18,10,0.62)" />
        <Circle cx={12} cy={12} r={5.6} stroke={color} strokeWidth={0.9} fill="none" opacity={0.85} />
        <Path d="M7.6 10.6c.7-1.9 2.1-3 4-3.3" stroke="rgba(255,255,255,0.55)" strokeWidth={1.1} strokeLinecap="round" />
      </Svg>
    );
  }
  const parts = ICONS[name] ?? [];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {parts.map((p, i) =>
        typeof p === 'string' ? (
          <Path
            key={i}
            d={p}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={filled ? color : 'none'}
          />
        ) : (
          <Circle key={i} cx={p.c[0]} cy={p.c[1]} r={p.c[2]} stroke={color} strokeWidth={strokeWidth} fill="none" />
        ),
      )}
    </Svg>
  );
}

// Longitud de cada trazo (0 = punto) y orden en que se dibujan los iconos de la barra inferior.
const DRAW: Record<string, { len: number[]; slots: number[][] }> = {
  plus: { len: [14, 14], slots: [[0], [1]] },
  list: { len: [11, 11, 11, 0, 0, 0], slots: [[3, 0], [4, 1], [5, 2]] },
  chart: { len: [7, 15, 10], slots: [[0], [1], [2]] },
  sliders: { len: [9, 3, 3, 9, 12.6, 12.6], slots: [[0], [4], [1], [2], [5], [3]] },
};

/**
 * Icono que se dibuja trazo a trazo, uno detrás de otro. `p` va de 0 a 1.
 * mode 'in': se va trazando. mode 'out': se va borrando en el mismo orden.
 */
export function DrawnIcon({ name, size = 22, color, strokeWidth = 2.1, p, mode }: { name: string; size?: number; color: string; strokeWidth?: number; p: number; mode: 'in' | 'out' }) {
  const parts = ICONS[name] ?? [];
  const spec = DRAW[name];
  if (!spec) return null;
  const N = spec.slots.length;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {parts.map((part, i) => {
        const k = spec.slots.findIndex((s) => s.includes(i));
        const s = Math.max(0, Math.min(1, (p - k / N) * N));
        const L = spec.len[i];
        const hidden = L < 1 ? (mode === 'in' ? s <= 0 : s > 0) : mode === 'in' ? s <= 0 : s >= 1;
        const common = {
          stroke: color,
          strokeWidth,
          fill: 'none' as const,
          opacity: hidden ? 0 : 1,
          ...(L >= 1 ? { strokeDasharray: [L, L + 2], strokeDashoffset: mode === 'in' ? L * (1 - s) : -L * s } : {}),
        };
        return typeof part === 'string' ? (
          <Path key={i} d={part} strokeLinecap="round" strokeLinejoin="round" {...common} />
        ) : (
          <Circle key={i} cx={part.c[0]} cy={part.c[1]} r={part.c[2]} {...common} />
        );
      })}
    </Svg>
  );
}
