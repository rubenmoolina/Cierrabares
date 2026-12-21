import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { DrawnIcon, Icon } from './Icon';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets } from '../insets';
import { useSwallowClicks } from './Rise';
import { ms } from '../motion';

export type Tab = 'add' | 'history' | 'summary' | 'settings';

export const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'add', label: 'Añadir', icon: 'plus' },
  { key: 'history', label: 'Diario', icon: 'list' },
  { key: 'summary', label: 'Resumen', icon: 'chart' },
  { key: 'settings', label: 'Ajustes', icon: 'sliders' },
];


/** Dibuja un icono trazo a trazo siguiendo el progreso `prog` (se repinta en cada fotograma; son pocos trazos). */
function DrawOverlay({ prog, name, color, mode, left }: { prog: Animated.Value; name: string; color: string; mode: 'in' | 'out'; left: number }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    setP((prog as unknown as { _value: number })._value ?? 0);
    const id = prog.addListener(({ value }) => setP(value));
    return () => prog.removeListener(id);
  }, [prog]);
  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ position: 'absolute', top: 5, left, width: 22, height: 22 }}>
      <DrawnIcon name={name} size={22} color={color} p={p} mode={mode} />
    </View>
  );
}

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
  const { c, isDark } = useTheme();
  const { pb } = useInsets();
  const [rowW, setRowW] = useState(300);
  // Hasta medir la barra de verdad, las capas claras y la píldora van ocultas (si no, al arrancar salen mal colocadas).
  const [laid, setLaid] = useState(false);
  const [dragging, setDragging] = useState(false);
  const tabW = rowW / TABS.length;
  const geo = useRef({ tabW, left: 0, ok: false });
  geo.current.tabW = tabW;
  const rowRef = useRef<any>(null);
  const scrubbing = useRef(false);
  const blockUntil = useRef(0);
  useSwallowClicks(rowRef, blockUntil);
  const posNow = useRef(0);
  // Coloreo de punta a punta: la pestaña nueva se va tiñendo desde el lado por el que llega la píldora,
  // y la anterior se destiñe hacia el lado al que se va.
  const skipWipe = useRef(false);
  const prevIndex = useRef(index);
  const [wipe, setWipe] = useState<{ arriving: number; leaving: number; dir: 1 | -1 }>({ arriving: index, leaving: -1, dir: 1 });
  const prog = useRef(new Animated.Value(1)).current;
  const [live, setLive] = useState(index);

  useEffect(() => {
    if (index === prevIndex.current) return;
    const dir: 1 | -1 = index > prevIndex.current ? 1 : -1;
    setWipe({ arriving: index, leaving: skipWipe.current ? -1 : prevIndex.current, dir });
    prevIndex.current = index;
    if (skipWipe.current) {
      prog.setValue(1);
      return;
    }
    prog.setValue(0);
    Animated.timing(prog, { toValue: 1, duration: ms(1800), easing: Easing.linear, useNativeDriver: false }).start();
  }, [index, prog]);

  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      posNow.current = value;
      const r = Math.max(0, Math.min(TABS.length - 1, Math.round(value)));
      setLive((prev) => {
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
          skipWipe.current = true;
          setDragging(true);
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
          setDragging(false);
          setTimeout(() => (skipWipe.current = false), 700);
          blockUntil.current = Date.now() + 300;
          const v = (g.vx * 1000) / geo.current.tabW;
          const target = Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current + v * 0.08)));
          onScrubEnd(target, v);
        },
        onPanResponderTerminate: () => {
          scrubbing.current = false;
          setDragging(false);
          setTimeout(() => (skipWipe.current = false), 700);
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

  const untranslate = pos.interpolate({ inputRange: inputs, outputRange: inputs.map((i) => -i * tabW), extrapolate: 'clamp' });

  const hide = useRef(new Animated.Value(hidden ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(hide, { toValue: hidden ? 1 : 0, duration: ms(220), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [hidden, hide]);

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: pb(-4) as any, zIndex: 20, opacity: hide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: hide.interpolate({ inputRange: [0, 1], outputRange: [0, 60] }) }] }}
    >
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 18 }}>
        <Glass radius={30} strong blur={34} tintColor={isDark ? 'rgba(24,24,38,0.4)' : 'rgba(255,255,255,0.4)'} contentStyle={{ padding: 4 }}>
          <View ref={rowRef} style={{ flexDirection: 'row' }} onLayout={(e) => {
            setRowW(e.nativeEvent.layout.width);
            setLaid(true);
          }}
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
                opacity: laid ? 1 : 0,
                transform: [{ translateX }, { scaleX }],
              }}
            />
            {TABS.map((t, i) => (
              <Pressable
                key={t.key}
                onPress={() => {
                  onChange(i);
                }}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: i === index }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 5 }}
              >
                <View>
                  <Icon name={t.icon} size={22} color={c.textSecondary} strokeWidth={1.8} />
                  {badge === t.key ? (
                    <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, borderWidth: 1.5, borderColor: c.glassStrong }} />
                  ) : null}
                </View>
                <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: '500', marginTop: 2 }}>{t.label}</Text>
              </Pressable>
            ))}
            {/* Coloreo al arrastrar: una ventana del ancho de una pestaña que viaja con la píldora. */}
            <Animated.View
              pointerEvents="none"
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: tabW, overflow: 'hidden', opacity: laid && dragging ? 1 : 0, transform: [{ translateX }] }}
            >
              <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: rowW, flexDirection: 'row', transform: [{ translateX: untranslate }] }}>
                {TABS.map((t) => (
                  <View key={t.key} style={{ flex: 1, alignItems: 'center', paddingVertical: 5 }}>
                    <Icon name={t.icon} size={22} color={c.text} strokeWidth={2.1} />
                    <Text style={{ color: c.text, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{t.label}</Text>
                  </View>
                ))}
              </Animated.View>
            </Animated.View>
            {/* Coloreo al tocar: de punta a punta, entrando por el lado de donde llega la píldora. */}
            {laid && !dragging
              ? TABS.map((t, i) => {
                  const arriving = i === wipe.arriving;
                  const leaving = i === wipe.leaving && !arriving;
                  if (!arriving && !leaving) return null;
                  const d = wipe.dir;
                  // El borde del color cruza solo la zona donde hay icono y texto, a velocidad constante, para que se vea avanzar.
                  const edge = (from: number, to: number, quick = false) => prog.interpolate(quick ? { inputRange: [0, 0.85, 1], outputRange: [from, to, to] } : { inputRange: [0, 1], outputRange: [from, to] });
                  const outer = arriving ? edge(-d * (tabW - 12), 0) : edge(d * 12, d * tabW, true);
                  const inner = arriving ? edge(d * (tabW - 12), 0) : edge(-d * 12, -d * tabW, true);
                  return (
                    <React.Fragment key={t.key}>
                    <DrawOverlay prog={prog} name={t.icon} color={c.text} mode={arriving ? 'in' : 'out'} left={i * tabW + (tabW - 22) / 2} />
                    <Animated.View
                      pointerEvents="none"
                      importantForAccessibility="no-hide-descendants"
                      accessibilityElementsHidden
                      style={{ position: 'absolute', top: 0, bottom: 0, left: i * tabW, width: tabW, overflow: 'hidden', transform: [{ translateX: outer }] }}
                    >
                      <Animated.View style={{ width: tabW, flex: 1, alignItems: 'center', paddingVertical: 5, transform: [{ translateX: inner }] }}>
                        <View style={{ width: 22, height: 22 }} />
                        <Text style={{ color: c.text, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{t.label}</Text>
                      </Animated.View>
                    </Animated.View>
                    </React.Fragment>
                  );
                })
              : null}
          </View>
        </Glass>
      </View>
    </Animated.View>
  );
}
