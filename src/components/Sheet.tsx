import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Glass } from './Glass';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets, useKeyboardHeight } from '../insets';

const useNative = Platform.OS !== 'web';

/**
 * Hoja que sube desde abajo, como las de iOS. Se cierra pulsando fuera,
 * con el botón de cada pantalla o arrastrando hacia abajo la cabecera.
 */
export function Sheet({
  open,
  onClose,
  header,
  children,
  footer,
  onExpand,
}: {
  open: boolean;
  onClose: () => void;
  /** Cabecera fija; arrastrarla hacia abajo cierra la hoja. */
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Si existe, deslizar el contenido hacia arriba lo llama (hoja a medias → formulario completo). */
  onExpand?: () => void;
}) {
  const { c } = useTheme();
  const { pb } = useInsets();
  const height = useWindowDimensions().height;
  const kb = useKeyboardHeight();
  const y = useRef(new Animated.Value(height)).current;
  const [mounted, setMounted] = useState(open);
  const expandRef = useRef(onExpand);
  expandRef.current = onExpand;

  useEffect(() => {
    if (open) {
      setMounted(true);
      y.setValue(height);
      Animated.timing(y, { toValue: 0, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: useNative }).start();
    } else if (mounted) {
      Animated.timing(y, { toValue: height, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: useNative }).start(() => setMounted(false));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx) && (g.dy > 0 || !!expandRef.current),
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy < -40 || (g.dy < -12 && g.vy < -0.6)) {
            Animated.spring(y, { toValue: 0, useNativeDriver: useNative, bounciness: 0 }).start();
            expandRef.current?.();
          } else if (g.dy > 120 || g.vy > 0.9) onClose();
          else Animated.spring(y, { toValue: 0, useNativeDriver: useNative, bounciness: 4 }).start();
        },
      }),
    [onClose, y],
  );

  if (!mounted) return null;

  const scrim = y.interpolate({ inputRange: [0, height], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: kb }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim, opacity: scrim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
      </Animated.View>
      <Animated.View style={{ width: '100%', maxWidth: MAX_WIDTH, maxHeight: kb ? height - kb - 8 : '94%', transform: [{ translateY: y }] }}>
        <Glass strong radius={34} blur={40} style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          <View {...pan.panHandlers} style={{ paddingTop: 8 }}>
            <View style={{ alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: c.textTertiary, marginBottom: 6 }} />
            {header}
          </View>
          <View style={{ flexShrink: 1 }} {...(onExpand ? pan.panHandlers : {})}>{children}</View>
          {footer ? <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: (kb ? 12 : pb(12)) as any }}>{footer}</View> : null}
        </Glass>
      </Animated.View>
    </View>
  );
}
