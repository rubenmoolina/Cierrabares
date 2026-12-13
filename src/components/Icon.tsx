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
  sparkle: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', 'M19 16v4', 'M17 18h4'],
  info: [{ c: [12, 12, 9] }, 'M12 11v5', 'M12 8h.01'],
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
