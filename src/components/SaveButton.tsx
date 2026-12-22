import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { HapticTap } from './HapticTap';
import { Icon } from './Icon';
import { ms, spring } from '../motion';
import { useTheme } from '../theme';

const native = Platform.OS !== 'web';
/** Lo que se ve la confirmación antes de que la ficha empiece a cerrarse. */
export const SAVED_MS = 460;

/** Brillo de un color, de 0 a 1 (fórmula de contraste WCAG). */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** De noche, el blanco no se lee sobre los colores claros (cerveza, chupito, cóctel): ahí el texto va oscuro. */
const inkOn = (color: string, isDark: boolean) => (isDark && 1.05 / (luminance(color) + 0.05) < 3 ? '#1A1206' : '#FFFFFF');

/** Botón de guardar de la ficha. Al guardar se hunde y rebota, y el texto deja paso a una marca: apuntada. */
export function SaveButton({ label, done, saved, color, height = 54, haptic, onPress }: {
  label: string;
  /** Texto de la confirmación. */
  done: string;
  saved: boolean;
  color: string;
  height?: number;
  /** El toque va a guardar (si va a dar error, no vibra). */
  haptic: boolean;
  onPress: () => void;
}) {
  const { isDark } = useTheme();
  const ink = inkOn(color, isDark);
  const v = useRef(new Animated.Value(0)).current;
  const mark = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!saved) return;
    pop.setValue(0.94);
    Animated.timing(v, { toValue: 1, duration: ms(170), easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
    spring(pop, { toValue: 1, stiffness: 320, damping: 11, mass: 0.7, useNativeDriver: native }).start();
    spring(mark, { toValue: 1, stiffness: 340, damping: 14, mass: 0.7, useNativeDriver: native }).start();
  }, [saved, v, mark, pop]);
  return (
    <Animated.View style={{ transform: [{ scale: pop }] }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={saved ? done : label}
        style={({ pressed }) => ({ height, borderRadius: height / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center', opacity: pressed && !saved ? 0.8 : 1, transform: [{ scale: pressed && !saved ? 0.97 : 1 }] })}
      >
        <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }] }}>
          <Text style={[styles.text, { color: ink }]}>{label}</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.done, { opacity: v.interpolate({ inputRange: [0.3, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
          <Animated.View style={{ transform: [{ scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
            <View style={[styles.dot, { backgroundColor: ink }]}>
              <Icon name="check" size={18} color={color} strokeWidth={3} />
            </View>
          </Animated.View>
          <Text style={[styles.text, { color: ink }]}>{done}</Text>
        </Animated.View>
        {haptic ? <HapticTap /> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 17, fontWeight: '700' },
  done: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
