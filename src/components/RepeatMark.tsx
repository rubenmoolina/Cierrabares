import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';
import { Icon } from './Icon';
import { ms, spring } from '../motion';

/** Lo que dura la confirmación al repetir. */
export const DONE_MS = 1100;
/** Cuándo se ha visto ya la marca entera: a partir de aquí la ficha se puede cerrar. */
export const MARK_MS = 620;

/** Flechas de repetir. Al usarlas dan una vuelta, el círculo se llena del color de la bebida y sale una marca: apuntada. */
export function RepeatMark({ color, n }: { color: string; n: number }) {
  const v = useRef(new Animated.Value(0)).current; // 0 flechas, 1 marca
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!n) return;
    const native = Platform.OS !== 'web';
    v.setValue(0);
    pop.setValue(0.82);
    spring(pop, { toValue: 1, stiffness: 300, damping: 9, mass: 0.7, useNativeDriver: native }).start();
    const run = Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: ms(380), easing: Easing.bezier(0.3, 0.7, 0.2, 1), useNativeDriver: native }),
      Animated.delay(DONE_MS - 380 - 240),
      Animated.timing(v, { toValue: 0, duration: ms(240), easing: Easing.out(Easing.quad), useNativeDriver: native }),
    ]);
    run.start();
    return () => run.stop();
  }, [n, v, pop]);
  const to = (inputRange: number[], outputRange: any[]) => v.interpolate({ inputRange, outputRange });
  const center: any = [StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }];
  return (
    <Animated.View style={{ width: 36, height: 36, borderRadius: 18, overflow: 'hidden', backgroundColor: color + '26', transform: [{ scale: pop }] }}>
      <Animated.View style={[center, { backgroundColor: color, opacity: to([0, 0.6, 1], [0, 1, 1]) }]} />
      <Animated.View style={[center, { opacity: to([0, 0.5, 0.75], [1, 1, 0]), transform: [{ rotate: to([0, 1], ['0deg', '360deg']) }] }]}>
        <Icon name="repeat" size={20} color={color} strokeWidth={2.1} />
      </Animated.View>
      <Animated.View style={[center, { opacity: to([0, 0.55, 0.8], [0, 0, 1]), transform: [{ scale: to([0, 0.55, 0.9, 1], [0.4, 0.4, 1.15, 1]) }] }]}>
        <Icon name="check" size={21} color="#fff" strokeWidth={2.8} />
      </Animated.View>
    </Animated.View>
  );
}
