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
            // Un solo canto: la luz de arriba y la de abajo van difuminadas, sin líneas que dibujen otro botón dentro.
            boxShadow: [
              `inset 0 6px 8px -5px ${light(0.5)}`,
              `inset 0 -7px 9px -6px ${light(0.28)}`,
              `0 4px 14px ${isDark ? 'rgba(0,0,0,.35)' : a(0.28)}`,
            ].join(', '),
          } as any,
        ]}
      />
    </View>
  );
}
