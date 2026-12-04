import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { NEUTRAL_TINT, TINTS, useTheme } from '../theme';
import type { Tint } from '../theme';
import type { DrinkType } from '../types';

const isWeb = Platform.OS === 'web';

const webBlur = (px: number, saturate = 1.8): any =>
  isWeb ? { backdropFilter: `blur(${px}px) saturate(${saturate})`, WebkitBackdropFilter: `blur(${px}px) saturate(${saturate})` } : null;

/**
 * Panel de cristal líquido: fondo translúcido que desenfoca lo que hay detrás,
 * borde con brillo y sombra suave. En móvil usa expo-blur; en web, backdrop-filter.
 */
export function Glass({
  children,
  style,
  contentStyle,
  radius = 24,
  strong = false,
  blur = 28,
  tintColor,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  strong?: boolean;
  blur?: number;
  /** Color (con transparencia) que tiñe el cristal. */
  tintColor?: string;
}) {
  const { c, isDark } = useTheme();
  const shadow: any = isWeb
    ? { boxShadow: `inset 0 1px 0 ${c.glassHi}, 0 12px 32px ${c.shadow}` }
    : { shadowColor: '#000', shadowOpacity: isDark ? 0.4 : 0.12, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } };
  return (
    <View style={[{ borderRadius: radius }, shadow, style]}>
      <View
        style={[
          { borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: c.glassBorder },
          isWeb && { backgroundColor: strong ? c.glassStrong : c.glass },
          webBlur(blur),
        ]}
      >
        {!isWeb && (
          <>
            <BlurView intensity={blur * 2} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: strong ? c.glassStrong : c.glass }]} />
          </>
        )}
        {tintColor ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]} /> : null}
        <View style={contentStyle}>{children}</View>
      </View>
    </View>
  );
}

/** Fondo de manchas de color suavizadas. Cambia de tono con la bebida elegida. */
export function GlassBackground({ tint }: { tint: DrinkType | null }) {
  const { c, isDark } = useTheme();
  const target: Tint = tint ? TINTS[tint] : NEUTRAL_TINT;
  const [pair, setPair] = useState<{ from: Tint; to: Tint }>({ from: target, to: target });
  const progress = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setPair((cur) => ({ from: cur.to, to: target }));
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [tint]); // eslint-disable-line react-hooks/exhaustive-deps

  const col = (k: keyof Tint) => progress.interpolate({ inputRange: [0, 1], outputRange: [pair.from[k], pair.to[k]] });
  const opacity = isDark ? 0.5 : 0.62;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, overflow: 'hidden' }]}>
      <Animated.View style={[styles.blob, { width: 440, height: 440, top: -150, left: -120, backgroundColor: col('main'), opacity }]} />
      <Animated.View style={[styles.blob, { width: 400, height: 400, top: 280, right: -170, backgroundColor: col('alt'), opacity }]} />
      <Animated.View style={[styles.blob, { width: 360, height: 360, bottom: -140, left: -90, backgroundColor: col('main'), opacity: opacity * 0.85 }]} />
      {isWeb ? (
        <View style={[StyleSheet.absoluteFill, webBlur(90, 1.2)]} />
      ) : (
        <BlurView intensity={100} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999 },
});
