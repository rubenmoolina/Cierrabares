import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { reduceMotion } from '../motion';
import { useTheme } from '../theme';

/**
 * Lupa de cristal (como la de iOS 26) para lo que se desliza: la barra inferior y los selectores. Sale al arrastrar y marca
 * las opciones solo donde las tapa.
 * De momento solo en la web. Safari no deja doblar lo que hay detrás, así que el canto de vidrio es imitado.
 */
const HIDE_MS = 260;

/** Sin lupa si el móvil pide menos movimiento: se ve la píldora de siempre. */
export const lensAllowed = () => Platform.OS === 'web' && !reduceMotion();

interface Props {
  on: boolean;
  pos: Animated.Value;
  /** Cuántas opciones hay, y lo que miden. */
  count: number;
  itemW: number;
  itemH: number;
  /** Dónde empieza la fila dentro de su contenedor. */
  left: number;
  top: number;
  /** Lo que la lupa sobresale por arriba y por abajo, y lo que es más ancha que una opción. */
  out: number;
  extra: number;
  /** Cómo se ve cada opción marcada. */
  render: (i: number) => React.ReactNode;
}

/** Al tocar: la lupa sale un momento, viaja hasta la opción nueva y se deshace. */
export function useTrip(): [boolean, (distance: number) => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<any>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (distance: number) => {
    if (!lensAllowed()) return;
    clearTimeout(timer.current);
    setOn(true);
    timer.current = setTimeout(() => setOn(false), 300 + 45 * Math.abs(distance));
  };
  return [on, go];
}

/** Solo existe mientras se usa: un cristal invisible también costaría en cada fotograma. */
export function Lupa(props: Props) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (props.on) return setShown(true);
    const t = setTimeout(() => setShown(false), HIDE_MS + 60);
    return () => clearTimeout(t);
  }, [props.on]);
  return props.on || shown ? <Lens {...props} /> : null;
}

const layer = (style: React.CSSProperties) => React.createElement('div', { style: { position: 'absolute', inset: 0, borderRadius: 999, pointerEvents: 'none', ...style } });

function Lens({ on, pos, count, itemW, itemH, left, top, out, extra, render }: Props) {
  const { isDark } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (on) Animated.spring(v, { toValue: 1, stiffness: 260, damping: 18, mass: 1, useNativeDriver: false }).start();
    else Animated.timing(v, { toValue: 0, duration: HIDE_MS, easing: Easing.bezier(0.32, 0.72, 0, 1), useNativeDriver: false }).start();
  }, [on, v]);

  // Se estira al ir deprisa y vuelve sola a su forma.
  const speed = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let last: number | null = null;
    const id = pos.addListener(({ value }) => {
      speed.setValue(last === null ? 0 : Math.min(1, Math.abs(value - last) * 5));
      last = value;
      Animated.spring(speed, { toValue: 0, stiffness: 120, damping: 14, useNativeDriver: false }).start();
    });
    return () => pos.removeListener(id);
  }, [pos, speed]);

  const W = Math.round(itemW + extra);
  const H = Math.round(itemH + out * 2);
  const inputs = Array.from({ length: count }, (_, i) => i);
  const x = pos.interpolate({ inputRange: inputs, outputRange: inputs.map((i) => i * itemW - extra / 2) });
  const back = pos.interpolate({ inputRange: inputs, outputRange: inputs.map((i) => extra / 2 - i * itemW) });
  const size = (small: number, stretched: number) =>
    Animated.multiply(v.interpolate({ inputRange: [0, 1], outputRange: [small, 1] }), speed.interpolate({ inputRange: [0, 1], outputRange: [1, stretched] })) as any;
  const glow = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.95)';

  return (
    <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left, width: itemW * count, top: top - out, height: H }}>
      <Animated.View
        style={{
          position: 'absolute', left: 0, top: 0, width: W, height: H, borderRadius: H / 2,
          opacity: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
          transform: [{ translateX: x }, { scaleX: size(0.78, 1.14) }, { scaleY: size(0.8, 0.92) }],
          ...({ boxShadow: isDark ? '0 10px 26px rgba(0,0,0,.5)' : '0 10px 26px rgba(30,30,80,.2)' } as any),
        }}
      >
        {layer({ backdropFilter: 'blur(9px) saturate(1.5)', WebkitBackdropFilter: 'blur(9px) saturate(1.5)', background: isDark ? 'rgba(52,52,78,.66)' : 'rgba(255,255,255,.66)' })}
        {/* Los iconos marcados van quietos respecto a la barra: la lupa los destapa al pasar. */}
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: H / 2, overflow: 'hidden', ...({ isolation: 'isolate' } as any) }}>
          <Animated.View style={{ position: 'absolute', left: 0, top: out, width: itemW * count, height: itemH, flexDirection: 'row', transform: [{ translateX: back }] }}>
            {inputs.map((i) => {
              // Al acercarse al canto se aplastan hacia fuera, como a través de un vidrio curvo.
              const near = (at: number[], out: number[]) => pos.interpolate({ inputRange: at.map((q) => i + q), outputRange: out, extrapolate: 'clamp' });
              return (
                <Animated.View
                  key={i}
                  style={{
                    width: itemW, height: itemH, alignItems: 'center', justifyContent: 'center',
                    transform: [
                      { translateX: near([-1, -0.55, 0, 0.55, 1], [-16, -7, 0, 7, 16]) },
                      { scaleX: near([-0.9, -0.55, 0, 0.55, 0.9], [0.55, 0.95, 1.16, 0.95, 0.55]) },
                      { scaleY: near([-0.9, -0.55, 0, 0.55, 0.9], [1.3, 1.2, 1.16, 1.2, 1.3]) },
                    ],
                  }}
                >
                  {render(i)}
                </Animated.View>
              );
            })}
          </Animated.View>
        </View>
        {/* El color casi no se ve en reposo; asoma al mover, en azul y ámbar por los costados, como la luz al partirse en un canto de vidrio. */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: speed.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.6], extrapolate: 'clamp' }) }}>
          {layer({
            padding: 3, boxSizing: 'border-box', filter: 'blur(1.2px)',
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude',
            background: 'conic-gradient(from 0deg, #ffffff00 0 16%, #ffc07a 21%, #ffffff00 26%, #ffffff00 29%, #7db4ff 33%, #ffffff00 38% 64%, #ffc07a 69%, #ffffff00 73% 77%, #7db4ff 81%, #ffffff00 86%)',
          })}
        </Animated.View>
        {layer({ boxShadow: `inset 0 1.5px 1.5px ${glow}, inset 0 -1.5px 1.5px ${glow}, inset 0 9px 12px -8px ${isDark ? 'rgba(255,255,255,.35)' : 'rgba(60,60,110,.28)'}, inset 0 -8px 12px -9px rgba(60,60,110,.3), 0 0 0 .5px ${isDark ? 'rgba(255,255,255,.3)' : 'rgba(40,40,80,.22)'}` })}
      </Animated.View>
    </View>
  );
}
