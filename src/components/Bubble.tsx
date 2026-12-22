import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Burbuja de cristal de color, para el fondo de un botón: el mismo canto de vidrio que la lupa de la barra (Lupa.web.tsx).
 * No se mueve ni desenfoca lo de detrás, así que no cuesta nada. En el móvil se queda en un fondo liso del mismo color.
 */
export function Bubble({ color, radius }: { color: string; radius: number }) {
  const { isDark } = useTheme();
  const fill = [StyleSheet.absoluteFill, { borderRadius: radius }];
  if (Platform.OS !== 'web') return <View pointerEvents="none" style={[fill, { backgroundColor: color }]} />;
  const a = (n: number) => color + Math.round(n * 255).toString(16).padStart(2, '0');
  // Cuerpo macizo, del color del botón: `n` mayor que 1 lo oscurece.
  const mix = (n: number) => {
    const rgb = [1, 3, 5].map((i) => {
      const v = parseInt(color.slice(i, i + 2), 16);
      return Math.round(n > 1 ? v / n : v * n + 255 * (1 - n));
    });
    return `rgb(${rgb.join(',')})`;
  };
  const light = (n: number) => `rgba(255,255,255,${n})`;
  return (
    <View pointerEvents="none" style={fill}>
      {/* cuerpo: más claro en el centro y teñido hacia el canto, como una gota */}
      <View
        style={[
          fill,
          {
            backgroundImage: `radial-gradient(85% 60% at 50% 0%, ${light(0.34)}, ${light(0)} 100%), linear-gradient(${mix(0.92)}, ${mix(1.14)})`,
            boxShadow: [
              `inset 0 1.5px 1.5px ${light(0.65)}`,
              `inset 0 -1.5px 1.5px ${light(0.35)}`,
              `inset 0 -8px 10px -7px ${light(0.35)}`,
              `0 0 0 0.5px ${isDark ? light(0.25) : a(0.5)}`,
              `0 6px 16px ${isDark ? 'rgba(0,0,0,.4)' : a(0.32)}`,
            ].join(', '),
          } as any,
        ]}
      />
      {/* la luz en los costados; sin ámbar, que sobre un color macizo ensucia */}
      <View
        style={[
          fill,
          {
            padding: 2.5, opacity: isDark ? 0.55 : 0.6, boxSizing: 'border-box',
            WebkitMaskImage: 'linear-gradient(#000 0 0), linear-gradient(#000 0 0)', WebkitMaskClip: 'content-box, border-box', WebkitMaskComposite: 'xor', maskImage: 'linear-gradient(#000 0 0), linear-gradient(#000 0 0)', maskClip: 'content-box, border-box', maskComposite: 'exclude',
            backgroundImage: 'conic-gradient(from 0deg, #ffffff00 0 14%, #ffffff 20%, #ffffff00 26%, #ffffff00 28%, #a8dcff 33%, #ffffff00 39% 64%, #ffffff 70%, #ffffff00 75% 77%, #a8dcff 82%, #ffffff00 88%)',
          } as any,
        ]}
      />
    </View>
  );
}
