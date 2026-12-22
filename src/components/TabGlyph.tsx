import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { ms } from '../motion';

/**
 * Color del icono de la pestaña activa. Dos pasos: primero se desliza la píldora y, cuando llega, se colorea el icono
 * línea a línea. Solo se mueven transform y opacity, y en la web lo hace el navegador con CSS: así no da tirones
 * aunque la página nueva esté cargando a la vez.
 */
/** Espera hasta que la píldora está casi encima del icono, según las pestañas que tenga que recorrer. */
export const waitFor = (tabs: number) => (tabs < 0.5 ? 20 : tabs < 1.5 ? 90 : tabs < 2.5 ? 140 : 170);
const TOTAL = 600; // lo que dura el coloreo
const FADE = 160; // apagado de la pestaña que se deja
const CURVE = [0.25, 0.4, 0.3, 1] as const;
const BOUNCE = [0.34, 2.6, 0.5, 1] as const; // se pasa un poco y vuelve
const WEB = Platform.OS === 'web';

const K = 22 / 24; // los iconos se dibujan sobre una cuadrícula de 24 y se muestran a 22
const W = 2.1; // grosor del trazo activo

type Dir = 'right' | 'down' | 'up';
type Piece = { at: number; line: [number, number, number, number]; dir: Dir } | { at: number; dot: [number, number] } | { at: number; ring: [number, number, number] };

/** Mismas líneas que en Icon.tsx. `at` es el turno en que se colorea cada una. */
const GLYPHS: Record<string, Piece[]> = {
  plus: [
    { at: 0, line: [12, 5, 12, 19], dir: 'down' },
    { at: 1, line: [5, 12, 19, 12], dir: 'right' },
  ],
  list: [6, 12, 18].flatMap((y, i): Piece[] => [
    { at: i, dot: [4.5, y] },
    { at: i, line: [9, y, 20, y], dir: 'right' },
  ]),
  chart: [
    { at: 0, line: [5, 13, 5, 20], dir: 'up' },
    { at: 1, line: [12, 5, 12, 20], dir: 'up' },
    { at: 2, line: [19, 10, 19, 20], dir: 'up' },
  ],
  sliders: [
    { at: 0, line: [4, 7, 13, 7], dir: 'right' },
    { at: 1, ring: [15, 7, 2] },
    { at: 2, line: [17, 7, 20, 7], dir: 'right' },
    { at: 3, line: [4, 17, 7, 17], dir: 'right' },
    { at: 4, ring: [9, 17, 2] },
    { at: 5, line: [11, 17, 20, 17], dir: 'right' },
  ],
};

type Pose = { x?: number; y?: number; scale?: number; opacity?: number };

/** Pasa de la postura `from` a la normal cuando `on` se activa. Al desactivarse vuelve de golpe o en `offMs`. */
function Move({ on, from, delay, dur, offMs = 0, offDelay = 0, offCurve = CURVE, style, children }: { on: boolean; from: Pose; delay: number; dur: number; offMs?: number; offDelay?: number; offCurve?: readonly [number, number, number, number]; style?: any; children?: React.ReactNode }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  const first = useRef(true);
  useEffect(() => {
    if (WEB) return;
    if (first.current) {
      first.current = false;
      return;
    }
    Animated.timing(v, { toValue: on ? 1 : 0, duration: ms(on ? dur : offMs), delay: ms(on ? delay : offDelay), easing: Easing.bezier(...(on ? CURVE : offCurve)), useNativeDriver: true }).start();
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps

  const { x = 0, y = 0, scale = 1, opacity = 1 } = from;
  if (WEB) {
    const css = {
      opacity: on ? 1 : opacity,
      transform: [{ translateX: on ? 0 : x }, { translateY: on ? 0 : y }, { scale: on ? 1 : scale }],
      transitionProperty: 'transform, opacity',
      transitionDuration: `${ms(on ? dur : offMs)}ms`,
      transitionDelay: `${ms(on ? delay : offDelay)}ms`,
      transitionTimingFunction: `cubic-bezier(${(on ? CURVE : offCurve).join(',')})`,
    } as any;
    return <View style={[style, css]}>{children}</View>;
  }
  const to = (a: number, b: number) => v.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  return <Animated.View style={[style, { opacity: to(opacity, 1), transform: [{ translateX: to(x, 0) }, { translateY: to(y, 0) }, { scale: to(scale, 1) }] }]}>{children}</Animated.View>;
}

/** Capa que se apaga entera y rápido al dejar la pestaña. */
function Lit({ on, style, children }: { on: boolean; style: any; children: React.ReactNode }) {
  return (
    <Move on={on} from={{ opacity: 0 }} delay={0} dur={0} offMs={FADE} style={style}>
      {children}
    </Move>
  );
}

/** Icono activo: va encima del gris y cada línea se rellena por separado, una tras otra. */
export function GlyphFill({ name, on, wait, color, instant }: { name: string; on: boolean; wait: number; color: string; /** Aparece ya coloreado (la lupa lo trae marcado). */ instant?: boolean }) {
  const pieces = GLYPHS[name] ?? [];
  const turns = Math.max(1, ...pieces.map((p) => p.at + 1));
  // Cada línea empieza cuando la anterior va por el 65 %.
  const dur = instant ? 0 : TOTAL / (1 + (turns - 1) * 0.65);
  return (
    <Lit on={on} style={{ position: 'absolute', left: 0, top: 0, width: 22, height: 22 }}>
      {pieces.map((p, i) => {
        const t = { on, dur, delay: wait + p.at * dur * 0.65, offDelay: FADE };
        if ('line' in p) {
          const [x1, y1, x2, y2] = p.line;
          const w = (x2 - x1 + W) * K;
          const h = (y2 - y1 + W) * K;
          const from: Pose = p.dir === 'right' ? { x: -w } : { y: p.dir === 'down' ? -h : h };
          return (
            <View key={i} style={{ position: 'absolute', left: (x1 - W / 2) * K, top: (y1 - W / 2) * K, width: w, height: h, borderRadius: (W / 2) * K, overflow: 'hidden' }}>
              <Move {...t} from={from} style={{ width: w, height: h, borderRadius: (W / 2) * K, backgroundColor: color }} />
            </View>
          );
        }
        const [cx, cy, r] = 'dot' in p ? [...p.dot, 0] : p.ring;
        const d = (2 * r + W) * K;
        return (
          <Move
            key={i}
            {...t}
            from={{ scale: 0.2, opacity: 0 }}
            style={{ position: 'absolute', left: cx * K - d / 2, top: cy * K - d / 2, width: d, height: d, borderRadius: d / 2, ...('dot' in p ? { backgroundColor: color } : { borderWidth: W * K, borderColor: color }) }}
          />
        );
      })}
    </Lit>
  );
}

/** Pequeño salto del icono al recibir el color; se queda un pelín más grande mientras la pestaña está activa. */
export function Pop({ on, wait, children }: { on: boolean; wait: number; children: React.ReactNode }) {
  return (
    <Move on={!on} from={{ scale: 1.12 }} delay={0} dur={FADE} offMs={380} offDelay={wait} offCurve={BOUNCE}>
      {children}
    </Move>
  );
}
