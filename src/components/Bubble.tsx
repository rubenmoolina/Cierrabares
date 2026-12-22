import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Burbuja de cristal quieta, para el fondo de un botón: el mismo canto de vidrio que la lupa de la barra (Lupa.web.tsx).
 * No se mueve ni desenfoca lo de detrás, así que no cuesta nada. En el móvil se queda en un fondo teñido normal.
 */
export function Bubble({ color, radius }: { color: string; radius: number }) {
  const { isDark } = useTheme();
  const fill = [StyleSheet.absoluteFill, { borderRadius: radius }];
  if (Platform.OS !== 'web') return <View pointerEvents="none" style={[fill, { backgroundColor: color + '2B', borderWidth: 1, borderColor: color + '66' }]} />;
  const a = (n: number) => color + Math.round(n * 255).toString(16).padStart(2, '0');
  // Cuerpo casi opaco: el color mezclado con blanco (o con la noche), no transparente.
  const mix = (n: number) => {
    const base = isDark ? [18, 20, 38] : [255, 255, 255];
    const rgb = [1, 3, 5].map((i, k) => Math.round(parseInt(color.slice(i, i + 2), 16) * n + base[k] * (1 - n)));
    return `rgba(${rgb.join(',')},0.96)`;
  };
  const light = (n: number) => `rgba(255,255,255,${n})`;
  return (
    <View pointerEvents="none" style={fill}>
      {/* cuerpo: más claro en el centro y teñido hacia el canto, como una gota */}
      <View
        style={[
          fill,
          {
            backgroundImage: isDark
              ? `radial-gradient(120% 90% at 50% 0%, ${light(0.2)}, ${light(0)} 60%), linear-gradient(${mix(0.42)}, ${mix(0.26)})`
              : `radial-gradient(90% 80% at 50% 42%, ${light(0.45)}, ${light(0)} 100%), linear-gradient(${mix(0.2)}, ${mix(0.38)})`,
            boxShadow: [
              `inset 0 1.5px 1.5px ${light(isDark ? 0.55 : 0.95)}`,
              `inset 0 -1.5px 1.5px ${light(isDark ? 0.3 : 0.9)}`,
              `inset 0 7px 10px -7px ${isDark ? light(0.35) : a(0.45)}`,
              `inset 0 -7px 10px -7px ${a(isDark ? 0.7 : 0.55)}`,
              `0 0 0 0.5px ${isDark ? light(0.28) : a(0.4)}`,
              `0 6px 16px ${isDark ? 'rgba(0,0,0,.4)' : a(0.22)}`,
            ].join(', '),
          } as any,
        ]}
      />
      {/* la luz partida en los costados */}
      <View
        style={[
          fill,
          {
            padding: 2.5, opacity: isDark ? 0.55 : 0.6, boxSizing: 'border-box',
            WebkitMaskImage: 'linear-gradient(#000 0 0), linear-gradient(#000 0 0)', WebkitMaskClip: 'content-box, border-box', WebkitMaskComposite: 'xor', maskImage: 'linear-gradient(#000 0 0), linear-gradient(#000 0 0)', maskClip: 'content-box, border-box', maskComposite: 'exclude',
            backgroundImage: 'conic-gradient(from 0deg, #ffffff00 0 14%, #ffc07a 20%, #ffffff00 26%, #ffffff00 28%, #7db4ff 33%, #ffffff00 39% 64%, #ffc07a 70%, #ffffff00 75% 77%, #7db4ff 82%, #ffffff00 88%)',
          } as any,
        ]}
      />
    </View>
  );
}
