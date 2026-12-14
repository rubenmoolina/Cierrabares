import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets } from '../insets';
import { tap } from '../haptics';
import { useSwallowClicks } from './Rise';
import { ms } from '../motion';

export type Tab = 'add' | 'history' | 'summary' | 'settings';

export const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'add', label: 'Añadir', icon: 'plus' },
  { key: 'history', label: 'Diario', icon: 'list' },
  { key: 'summary', label: 'Resumen', icon: 'chart' },
  { key: 'settings', label: 'Ajustes', icon: 'sliders' },
];


/**
 * Barra de pestañas flotante de cristal (iOS 26). La píldora sigue al dedo de forma continua:
 * se puede arrastrar de una punta a otra y las páginas de arriba se mueven con ella.
 */
export function TabBar({
  pos,
  index,
  onChange,
  onScrubStart,
  onScrubEnd,
  accent,
  badge,
  hidden,
}: {
  pos: Animated.Value;
  index: number;
  onChange: (i: number) => void;
  onScrubStart: () => void;
  onScrubEnd: (target: number, velocity: number) => void;
  accent: string;
  badge?: Tab | null;
  /** Se esconde (con fundido) mientras hay una hoja abierta encima, para que no tape su contenido. */
  hidden?: boolean;
}) {
  const { c } = useTheme();
  const { pb } = useInsets();
  const [rowW, setRowW] = useState(300);
  const tabW = rowW / TABS.length;
  const geo = useRef({ tabW, left: 0, ok: false });
  geo.current.tabW = tabW;
  const rowRef = useRef<any>(null);
  const scrubbing = useRef(false);
  const blockUntil = useRef(0);
  useSwallowClicks(rowRef, blockUntil);
  const posNow = useRef(0);
  const [live, setLive] = useState(index);

  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      posNow.current = value;
      const r = Math.max(0, Math.min(TABS.length - 1, Math.round(value)));
      setLive((prev) => {
        if (prev !== r && scrubbing.current) tap();
        return r;
      });
    });
    return () => pos.removeListener(id);
  }, [pos]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 7 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          scrubbing.current = true;
          blockUntil.current = Infinity;
          geo.current.ok = false;
          onScrubStart();
          rowRef.current?.measureInWindow?.((x: number) => {
            geo.current.left = x;
            geo.current.ok = true;
          });
        },
        onPanResponderMove: (_, g) => {
          if (!geo.current.ok) return;
          const p = (g.moveX - geo.current.left) / geo.current.tabW - 0.5;
          pos.setValue(Math.max(0, Math.min(TABS.length - 1, p)));
        },
        onPanResponderRelease: (_, g) => {
          scrubbing.current = false;
          blockUntil.current = Date.now() + 300;
          const v = (g.vx * 1000) / geo.current.tabW;
          const target = Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current + v * 0.08)));
          onScrubEnd(target, v);
        },
        onPanResponderTerminate: () => {
          scrubbing.current = false;
          blockUntil.current = Date.now() + 300;
          onScrubEnd(Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current))), 0);
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [pos, onScrubStart, onScrubEnd],
  );

  const inputs = TABS.map((_, i) => i);
  const translateX = pos.interpolate({ inputRange: inputs, outputRange: inputs.map((i) => i * tabW), extrapolate: 'clamp' });
  const stretchIn: number[] = [];
  const stretchOut: number[] = [];
  for (let i = 0; i < TABS.length; i++) {
    stretchIn.push(i, i + 0.5);
    stretchOut.push(1, 1.2);
  }
  stretchIn.pop();
  stretchOut.pop();
  const scaleX = pos.interpolate({ inputRange: stretchIn, outputRange: stretchOut, extrapolate: 'clamp' });

  const hide = useRef(new Animated.Value(hidden ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(hide, { toValue: hidden ? 1 : 0, duration: ms(220), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [hidden, hide]);

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: pb(10) as any, zIndex: 20, opacity: hide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: hide.interpolate({ inputRange: [0, 1], outputRange: [0, 60] }) }] }}
    >
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 16 }}>
        <Glass radius={32} strong blur={34} tintColor={c.glass} contentStyle={{ padding: 6 }}>
          <View ref={rowRef} style={{ flexDirection: 'row' }} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}
            {...pan.panHandlers}
          >
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: tabW,
                borderRadius: 26,
                backgroundColor: accent + '2A',
                transform: [{ translateX }, { scaleX }],
              }}
            />
            {TABS.map((t, i) => {
              const active = i === live;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => {
                    tap();
                    onChange(i);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: i === index }}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}
                >
                  <View>
                    <Icon name={t.icon} size={24} color={active ? accent : c.textSecondary} strokeWidth={active ? 2.1 : 1.8} />
                    {badge === t.key ? (
                      <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, borderWidth: 1.5, borderColor: c.glassStrong }} />
                    ) : null}
                  </View>
                  <Text style={{ color: active ? accent : c.textSecondary, fontSize: 11, fontWeight: active ? '700' : '500', marginTop: 3 }}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Glass>
      </View>
    </Animated.View>
  );
}
