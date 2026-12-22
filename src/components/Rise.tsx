import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { ms } from '../motion';

const useNative = Platform.OS !== 'web';

/** Número que sube cada vez que la pestaña pasa a ser la visible. Hace que su contenido vuelva a entrar en cascada. */
export const EnterContext = createContext(0);

/** Entrada suave: sube unos píxeles y aparece. Se repite cada vez que se entra en la pestaña. */
export function Rise({ index = 0, children, style }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const key = useContext(EnterContext);
  // Si nace con la pestaña a la vista, empieza invisible: pintarlo entero un instante y luego hacerlo entrar era otro destello.
  const v = useRef(new Animated.Value(key > 0 && index <= 8 ? 0 : 1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (key === 0) return; // primera carga de una pestaña que no es la visible
    }
    // Solo se anima lo primero que se ve: animar decenas de bloques a la vez (Diario) hacía ir a trompicones.
    if (index > 8) {
      v.setValue(1);
      return;
    }
    v.setValue(0);
    Animated.timing(v, {
      toValue: 1,
      duration: ms(320),
      delay: Math.min(index, 9) * 30,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: useNative,
    }).start();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Animated.View
      style={[style, {
        opacity: v,
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
        ],
      }]}
    >
      {children}
    </Animated.View>
  );
}

/** Web: tras arrastrar, el navegador lanza un «clic» sobre lo que quede bajo el dedo; lo descartamos en la fase de captura. */
export function useSwallowClicks(ref: React.RefObject<any>, blockUntil: React.MutableRefObject<number>) {
  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (Platform.OS !== 'web' || !el || !el.addEventListener) return;
    const h = (e: Event) => {
      if (Date.now() < blockUntil.current) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    el.addEventListener('click', h, true);
    return () => el.removeEventListener('click', h, true);
  }, [ref, blockUntil]);
}

/**
 * Expande los fragmentos para poder numerar cada bloque de una pantalla. Cada bloque lleva una clave según su sitio, contando los
 * que ahora no se ven: si no, al aparecer uno los de debajo cambiaban de clave, se borraban y volvían a entrar (un destello).
 */
export function flatten(children: React.ReactNode, at = ''): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  React.Children.forEach(children, (c, i) => {
    if (React.isValidElement(c) && c.type === React.Fragment) out.push(...flatten((c.props as any).children, `${at}${i}.`));
    else if (React.isValidElement(c)) out.push(React.cloneElement(c, { key: c.key ?? `${at}${i}` }));
    else if (c !== null && c !== undefined && c !== false) out.push(c);
  });
  return out;
}
