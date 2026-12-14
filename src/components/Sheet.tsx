import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, PanResponder, Platform, Pressable, StyleSheet, UIManager, useWindowDimensions, View } from 'react-native';
import { Glass } from './Glass';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets, useKeyboardBox } from '../insets';
import { ms, spring } from '../motion';

const useNative = Platform.OS !== 'web';
if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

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
  /** Si existe, arrastrar la cabecera hacia arriba lo llama (hoja a medias → formulario completo). El contenido se desplaza libremente. */
  onExpand?: () => void;
}) {
  const { c } = useTheme();
  const { pb } = useInsets();
  const height = useWindowDimensions().height;
  const box = useKeyboardBox();
  const kb = box.kb;
  // En la web con el teclado abierto la hoja se fija a la zona visible (Safari desplaza la página y la ventana no cambia).
  const pinned = Platform.OS === 'web' && kb > 0;
  // Al salir o esconderse el teclado, la hoja cambia de tamaño con suavidad (en el móvil; en la web lo hace el CSS de abajo).
  const lastKb = useRef(kb);
  if (lastKb.current !== kb) {
    lastKb.current = kb;
    if (Platform.OS !== 'web') LayoutAnimation.configureNext({ duration: ms(240), update: { type: LayoutAnimation.Types.easeInEaseOut } });
  }
  const y = useRef(new Animated.Value(height)).current;
  const [mounted, setMounted] = useState(open);
  const expandRef = useRef(onExpand);
  expandRef.current = onExpand;

  useEffect(() => {
    if (open) {
      setMounted(true);
      y.setValue(height);
      Animated.timing(y, { toValue: 0, duration: ms(360), easing: Easing.out(Easing.cubic), useNativeDriver: useNative }).start();
    } else if (mounted) {
      Animated.timing(y, { toValue: height, duration: ms(260), easing: Easing.in(Easing.cubic), useNativeDriver: useNative }).start(() => setMounted(false));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx) && (g.dy > 0 || !!expandRef.current),
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy < -40 || (g.dy < -12 && g.vy < -0.6)) {
            spring(y, { toValue: 0, useNativeDriver: useNative, bounciness: 0 }).start();
            expandRef.current?.();
          } else if (g.dy > 120 || g.vy > 0.9) onClose();
          else spring(y, { toValue: 0, useNativeDriver: useNative, bounciness: 4 }).start();
        },
      }),
    [onClose, y],
  );

  if (!mounted) return null;

  const scrim = y.interpolate({ inputRange: [0, height], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={[pinned ? ({ position: 'fixed', left: 0, right: 0, top: box.top, height: box.height } as any) : StyleSheet.absoluteFill, { zIndex: 50, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: pinned ? 0 : kb }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim, opacity: scrim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
      </Animated.View>
      <Animated.View style={{ width: '100%', maxWidth: MAX_WIDTH, maxHeight: kb ? (pinned ? box.height : height - kb) - 8 : '94%', transform: [{ translateY: y }], ...(Platform.OS === 'web' ? ({ transitionProperty: 'max-height', transitionDuration: `${ms(240)}ms`, transitionTimingFunction: 'ease-out' } as any) : null) }}>
        <Glass strong radius={34} blur={40} style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          <View {...pan.panHandlers} style={{ paddingTop: 8 }}>
            <View style={{ alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: c.textTertiary, marginBottom: 6 }} />
            {header}
          </View>
          <View style={{ flexShrink: 1 }}>{children}</View>
          {footer ? <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: (kb ? 12 : pb(12)) as any }}>{footer}</View> : null}
        </Glass>
      </Animated.View>
    </View>
  );
}
