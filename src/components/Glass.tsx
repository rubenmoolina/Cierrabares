import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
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

/**
 * Un velo de color hecho solo con degradados radiales enormes y suaves (sin círculos ni bordes).
 * Se dibuja con SVG, así que se ve igual en iPhone, Android y web y no necesita desenfoque.
 */
export function GradientLayer({ tint, id, dark }: { tint: Tint; id: string; dark: boolean }) {
  const a = dark ? [0.8, 0.54, 0.34] : [0.3, 0.24, 0.16];
  // [cx, cy, rx, ry, color, alpha] en fracciones de la pantalla.
  const blobs: [number, number, number, number, string, number][] = [
    [0.22, 0.08, 0.7, 0.46, tint.main, a[0]],
    [0.92, 0.52, 0.64, 0.48, tint.alt, a[1]],
    [0.08, 0.98, 0.7, 0.42, tint.main, a[2]],
  ];
  return (
    <Svg width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        {blobs.map(([cx, cy, rx, ry, color, alpha], i) => (
          <RadialGradient key={i} id={`${id}${i}`} cx={cx} cy={cy} r={rx} gradientTransform={`translate(${cx} ${cy}) scale(1 ${ry / rx}) translate(${-cx} ${-cy})`}>
            <Stop offset="0" stopColor={color} stopOpacity={alpha} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {blobs.map((_, i) => (
        <Rect key={i} x="0" y="0" width="100%" height="100%" fill={`url(#${id}${i})`} />
      ))}
    </Svg>
  );
}

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")";

/** Fondo de la app: degradado suave que cambia de tono con la bebida elegida y se desplaza muy despacio. */
export function GlassBackground({ tint }: { tint: DrinkType | null }) {
  const { c, isDark } = useTheme();
  const { width: W, height: H } = useWindowDimensions();
  const target: Tint = tint ? TINTS[tint] : NEUTRAL_TINT;
  const [layers, setLayers] = useState<{ prev: Tint | null; cur: Tint; n: number }>({ prev: null, cur: target, n: 0 });
  const fade = useRef(new Animated.Value(1)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setLayers((l) => ({ prev: l.cur, cur: target, n: l.n + 1 }));
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: !isWeb }).start();
  }, [tint]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 26000, easing: Easing.inOut(Easing.sin), useNativeDriver: !isWeb }),
        Animated.timing(drift, { toValue: 0, duration: 26000, easing: Easing.inOut(Easing.sin), useNativeDriver: !isWeb }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [drift]);

  const movement = {
    position: 'absolute' as const,
    left: -0.18 * W,
    top: -0.18 * H,
    width: 1.36 * W,
    height: 1.36 * H,
    transform: [
      { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-0.02 * W, 0.03 * W] }) },
      { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [-0.01 * H, 0.02 * H] }) },
      { scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
    ],
  };

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, overflow: 'hidden' }]}>
      {layers.prev ? (
        <Animated.View style={movement}>
          <GradientLayer tint={layers.prev} id={`p${layers.n}`} dark={isDark} />
        </Animated.View>
      ) : null}
      <Animated.View style={[movement, { opacity: layers.prev ? fade : 1 }]}>
        <GradientLayer tint={layers.cur} id={`c${layers.n}`} dark={isDark} />
      </Animated.View>
      {isWeb ? <View style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.07 : 0.05, mixBlendMode: 'overlay', backgroundImage: GRAIN } as any]} /> : null}
    </View>
  );
}
