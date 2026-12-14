import React, { useEffect, useRef } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets } from '../insets';
import { ms, spring } from '../motion';

const useNative = Platform.OS !== 'web';

export interface ToastData {
  id: number;
  title: string;
  text?: string;
  /** Frase larga bajo el texto: nunca se corta. */
  detail?: string;
  icon?: string;
  color?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Si se pasa, el aviso se queda hasta que se cierre o se pulse (resúmenes). */
  onPress?: () => void;
  sticky?: boolean;
}

/** Aviso emergente de cristal, arriba, al estilo de las notificaciones de iOS. */
export function Toast({ toast, onDismiss }: { toast: ToastData | null; onDismiss: (id: number) => void }) {
  const { c } = useTheme();
  const { pt } = useInsets();
  const y = useRef(new Animated.Value(-160)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const dismissRef = useRef<() => void>(() => {});
  // Deslizar el aviso hacia arriba lo quita (si no, tapa los botones de debajo, como «Compartir»).
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy < -6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.min(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy < -28 || g.vy < -0.5) dismissRef.current();
        else Animated.timing(drag, { toValue: 0, duration: ms(160), useNativeDriver: useNative }).start();
      },
      onPanResponderTerminate: () => Animated.timing(drag, { toValue: 0, duration: ms(160), useNativeDriver: useNative }).start(),
    }),
  ).current;

  useEffect(() => {
    if (!toast) return;
    y.setValue(-160);
    drag.setValue(0);
    spring(y, { toValue: 0, useNativeDriver: useNative, bounciness: 6, speed: 14 }).start();
    if (toast.sticky) return;
    const t = setTimeout(() => dismiss(), 4200);
    return () => clearTimeout(t);
  }, [toast?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function dismiss() {
    if (!toast) return;
    const id = toast.id;
    Animated.timing(drag, { toValue: -200, duration: ms(220), easing: Easing.in(Easing.cubic), useNativeDriver: useNative }).start();
    Animated.timing(y, { toValue: -160, duration: ms(220), easing: Easing.in(Easing.cubic), useNativeDriver: useNative }).start(() => onDismiss(id));
  }

  dismissRef.current = dismiss;
  if (!toast) return null;
  const color = toast.color ?? c.accent;
  return (
    <Animated.View
      pointerEvents="box-none"
      {...pan.panHandlers}
      style={{ position: 'absolute', top: pt(8) as any, left: 0, right: 0, alignItems: 'center', zIndex: 100, transform: [{ translateY: Animated.add(y, drag) }] }}
    >
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 12 }}>
        <Glass strong radius={26} blur={40} tintColor={c.glassStrong}>
          <Pressable
            onPress={() => {
              toast.onPress?.();
              if (toast.onPress) dismiss();
            }}
            accessibilityRole={toast.onPress ? 'button' : 'alert'}
            style={{ padding: 14 }}
          >
            <View style={{ flexDirection: 'row', alignItems: toast.text || toast.detail ? 'flex-start' : 'center', gap: 12 }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: color + '2E', alignItems: 'center', justifyContent: 'center', marginTop: toast.text || toast.detail ? 1 : 0 }}>
              <Icon name={toast.icon ?? 'check'} size={22} color={color} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ color: c.text, fontSize: 15, lineHeight: 20, fontWeight: '700', flexShrink: 0 }} numberOfLines={1}>
                  {toast.title}
                </Text>
                {toast.text && toast.detail ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1, minWidth: 0 }}>
                    <Icon name="chapa" size={16} color="#F5B83D" />
                    <Text style={{ color, fontSize: 15, lineHeight: 20, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>
                      {toast.text}
                    </Text>
                  </View>
                ) : null}
              </View>
              {toast.text && !toast.detail ? (
                <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19, marginTop: 1 }} numberOfLines={3}>
                  {toast.text}
                </Text>
              ) : null}
              {toast.detail ? (
                <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19, marginTop: 1 }}>{toast.detail}</Text>
              ) : null}
            </View>
            {toast.sticky ? (
              <Pressable onPress={dismiss} hitSlop={10} accessibilityLabel="Cerrar aviso">
                <Icon name="x" size={18} color={c.textSecondary} />
              </Pressable>
            ) : null}
            </View>
              {toast.actionLabel ? (
                <Pressable
                  onPress={() => {
                    toast.onAction?.();
                    dismiss();
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  style={{ alignSelf: 'flex-end', marginTop: 8, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, backgroundColor: color + '24', borderWidth: 1, borderColor: color + '55' }}
                >
                  <Text style={{ color, fontSize: 14, fontWeight: '700' }}>{toast.actionLabel}</Text>
                </Pressable>
              ) : null}
          </Pressable>
        </Glass>
      </View>
    </Animated.View>
  );
}
