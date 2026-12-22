import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { NEUTRAL_TINT, TINTS, useTheme } from '../theme';
import type { Tint } from '../theme';
import type { DrinkType } from '../types';
import { ms } from '../motion';

const isWeb = Platform.OS === 'web';

const webBlur = (px: number, saturate = 1.8): any =>
  isWeb && px > 0 ? { backdropFilter: `blur(${px}px) saturate(${saturate})`, WebkitBackdropFilter: `blur(${px}px) saturate(${saturate})` } : null;

/**
 * Panel de cristal líquido: fondo translúcido con borde con brillo y sombra suave.
 * El desenfoque de lo que hay detrás es caro (en web, backdrop-filter; en móvil, expo-blur) y sobre el fondo
 * en degradado apenas se aprecia, así que solo se activa con `blur` en lo que flota sobre contenido: barra, hojas y avisos.
 */
export function Glass({
  children,
  style,
  contentStyle,
  radius = 24,
  strong = false,
  blur = 0,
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
        ]}
      >
        {/* El desenfoque va en una capa aparte, detrás del contenido: pegado al contenedor, Safari de iPhone lo pintaba sobre el borde de arriba del texto. */}
        {isWeb && blur > 0 ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, webBlur(blur)]} /> : null}
        {!isWeb && (
          <>
            {blur > 0 ? <BlurView intensity={blur * 2} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} /> : null}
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
export function GradientLayer({ tint, id, dark, topSoft = 1, topUp = 0 }: { tint: Tint; id: string; dark: boolean; /** Sube el velo de arriba (negativo = más fuera de la pantalla). */ topUp?: number; /** Multiplica la fuerza del velo de arriba (menos = menos color detrás de los títulos). */ topSoft?: number }) {
  const a = dark ? [0.8, 0.54, 0.34] : [0.3, 0.24, 0.16];
  // [cx, cy, rx, ry, color, alpha] en fracciones de la pantalla.
  const blobs: [number, number, number, number, string, number][] = [
    [0.22, 0.04 + topUp, 0.7, 0.4, tint.main, a[0] * topSoft],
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

/** En la web el fondo va en porcentajes y no necesita medidas: pedirlas lo redibujaba al salir el teclado. */
const useBackdropSize: () => { width: number; height: number } = isWeb ? () => ({ width: 0, height: 0 }) : useWindowDimensions;

/** Fondo de la app: degradado suave que cambia de tono con la bebida elegida. */
export function GlassBackground({ tint }: { tint: DrinkType | null }) {
  const { c, isDark } = useTheme();
  const { width: W, height: H } = useBackdropSize();
  const target: Tint = tint ? TINTS[tint] : NEUTRAL_TINT;
  const [layers, setLayers] = useState<{ prev: Tint | null; cur: Tint; n: number }>({ prev: null, cur: target, n: 0 });
  const fade = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setLayers((l) => ({ prev: l.cur, cur: target, n: l.n + 1 }));
    if (isWeb) return;
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: ms(700), easing: Easing.out(Easing.cubic), useNativeDriver: !isWeb }).start();
  }, [tint]); // eslint-disable-line react-hooks/exhaustive-deps

  // Capa un poco más grande que la pantalla, fija: moverla sin parar obligaba a repintar todo cada fotograma.
  // En la web, en porcentaje: las medidas de la ventana encogen con el teclado abierto y el fondo se quedaba cortado.
  const movement: any = isWeb ? { position: 'absolute', left: '-6%', top: '-6%', width: '112%', height: '112%' } : { position: 'absolute', left: -0.06 * W, top: -0.06 * H, width: 1.12 * W, height: 1.12 * H };

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, overflow: 'hidden' }]}>
      {layers.prev ? (
        // La capa anterior se va a la vez que entra la nueva; si se queda debajo, su color ensucia el fondo para siempre.
        <Animated.View
          key={`p${layers.n}`}
          style={[movement, isWeb ? ({ animationKeyframes: [{ from: { opacity: 1 }, to: { opacity: 0 } }], animationDuration: `${ms(600)}ms`, animationTimingFunction: 'ease-out', animationFillMode: 'forwards', opacity: 0 } as any) : { opacity: fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}
        >
          <GradientLayer tint={layers.prev} id={`p${layers.n}`} dark={isDark} topSoft={0} topUp={-0.12} />
        </Animated.View>
      ) : null}
      <Animated.View
        key={isWeb ? `c${layers.n}` : 'cur'}
        style={[movement, isWeb ? (layers.prev && ({ animationKeyframes: [{ from: { opacity: 0 }, to: { opacity: 1 } }], animationDuration: `${ms(600)}ms`, animationTimingFunction: 'ease-out' } as any)) : { opacity: layers.prev ? fade : 1 }]}
      >
        <GradientLayer tint={layers.cur} id={`c${layers.n}`} dark={isDark} topSoft={0} topUp={-0.12} />
      </Animated.View>
      {isWeb ? <View style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.035 : 0.025, backgroundImage: GRAIN } as any]} /> : null}
    </View>
  );
}
