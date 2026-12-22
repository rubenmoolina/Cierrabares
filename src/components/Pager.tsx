import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, View } from 'react-native';
import { EnterContext, useSwallowClicks } from './Rise';
import { MAX_WIDTH } from '../theme';

/**
 * Mientras el dedo está sobre algo que se desliza en horizontal (la fila de filtros del Diario), el pager no
 * debe interpretarlo como «pasar de pestaña». Esas filas llaman a `usePagerLock()` y pasan los props a su ScrollView.
 */
const PagerLock = createContext<{ current: boolean }>({ current: false });
export function usePagerLock() {
  const lock = useContext(PagerLock);
  return useMemo(() => {
    const off = () => setTimeout(() => (lock.current = false), 60);
    return { onTouchStart: () => (lock.current = true), onTouchEnd: off, onTouchCancel: off, onScrollBeginDrag: () => (lock.current = true), onScrollEndDrag: off };
  }, [lock]);
}

/**
 * Pestañas deslizables como en iOS: las páginas siguen al dedo, se asientan con un muelle
 * y las vecinas se atenúan un poco. `pos` es la posición continua (0 = primera pestaña, 1.5 = entre la segunda y la tercera).
 * Lo comparten la barra inferior y las páginas para moverse a la vez.
 */
export function Pager({
  pos,
  index,
  pages,
  onSwipeStart,
  onSwipeEnd,
}: {
  pos: Animated.Value;
  index: number;
  pages: React.ReactNode[];
  onSwipeStart: () => void;
  onSwipeEnd: (target: number, velocity: number) => void;
}) {
  const [w, setW] = useState(Math.min(MAX_WIDTH, 400));
  const wRef = useRef(w);
  wRef.current = w;
  const cur = useRef(0);
  const start = useRef(0);
  // En la web, soltar tras un deslizamiento generaría un «clic» sobre lo que hubiera debajo del dedo: lo descartamos.
  const blockUntil = useRef(0);
  const rootRef = useRef<any>(null);
  const lock = useRef(false);
  useSwallowClicks(rootRef, blockUntil);
  const count = pages.length;
  const posNow = useRef(0);
  // En la web las páginas que no se ven no se pintan (siguen montadas, con su desplazamiento y su estado).
  const [shown, setShown] = useState<boolean[]>(() => pages.map((_, i) => i === index));
  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      posNow.current = value;
      if (Platform.OS !== 'web') return;
      setShown((cur) => {
        const next = pages.map((_, i) => Math.abs(value - i) < 1);
        return next.every((v, i) => v === cur[i]) ? cur : next;
      });
    });
    return () => pos.removeListener(id);
  }, [pos, pages.length]); // eslint-disable-line react-hooks/exhaustive-deps
  cur.current = index;

  // Cuántas veces ha pasado a ser visible cada página: hace que su contenido vuelva a entrar.
  const enters = useRef<number[]>(pages.map(() => 0));
  const last = useRef(-1);
  if (last.current !== index) {
    // Si ya se estaba viendo (se ha llegado arrastrando), no vuelve a entrar: se borraba entera y aparecía otra vez.
    if (last.current !== -1 && Math.abs(posNow.current - index) > 0.5) enters.current[index] += 1;
    last.current = index;
  }

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => !lock.current && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderGrant: () => {
          blockUntil.current = Infinity;
          pos.stopAnimation((v) => (start.current = v));
          onSwipeStart();
        },
        onPanResponderMove: (_, g) => {
          let p = start.current - g.dx / wRef.current;
          if (p < 0) p *= 0.35;
          if (p > count - 1) p = count - 1 + (p - (count - 1)) * 0.35;
          pos.setValue(p);
        },
        onPanResponderRelease: (_, g) => {
          const vx = -g.vx / wRef.current * 1000; // páginas por segundo
          const p = start.current - g.dx / wRef.current;
          const target = Math.round(Math.max(0, Math.min(count - 1, p + vx * 0.12)));
          blockUntil.current = Date.now() + 300;
          onSwipeEnd(target, vx);
        },
        onPanResponderTerminate: () => (blockUntil.current = Date.now() + 300, onSwipeEnd(Math.round(Math.max(0, Math.min(count - 1, posNow.current))), 0)),
      }),
    [pos, count, onSwipeStart, onSwipeEnd],
  );

  return (
    <View ref={rootRef} style={{ flex: 1 }} onLayout={(e) => setW(e.nativeEvent.layout.width || w)} {...pan.panHandlers}>
      {pages.map((page, i) => {
        const range = [i - 1, i, i + 1];
        const translateX = pos.interpolate({ inputRange: range, outputRange: [w, 0, -w], extrapolate: 'clamp' });
        const scale = pos.interpolate({ inputRange: range, outputRange: [0.94, 1, 0.94], extrapolate: 'clamp' });
        const opacity = pos.interpolate({ inputRange: range, outputRange: [0.35, 1, 0.35], extrapolate: 'clamp' });
        return (
          <Animated.View
            key={i}
            pointerEvents={i === index ? 'auto' : 'none'}
            style={[StyleSheet.absoluteFill, { opacity, transform: [{ translateX }, { scale }] }, Platform.OS === 'web' && !shown[i] && i !== index ? ({ visibility: 'hidden' } as any) : null]}
          >
            <PagerLock.Provider value={lock}><EnterContext.Provider value={enters.current[i]}>{page}</EnterContext.Provider></PagerLock.Provider>
          </Animated.View>
        );
      })}
    </View>
  );
}
