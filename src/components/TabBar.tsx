import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { Lupa, lensAllowed } from './Lupa';
import { GlyphFill, Pop, waitFor } from './TabGlyph';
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
  // Pestaña marcada: cambia en el mismo toque, sin esperar a que cargue la página.
  const [active, setActive] = useState(index);
  useEffect(() => setActive(index), [index]);
  const { pb } = useInsets();
  const [rowW, setRowW] = useState(300);
  // Hasta medir la barra de verdad, las capas claras y la píldora van ocultas (si no, al arrancar salen mal colocadas).
  const [laid, setLaid] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rowH, setRowH] = useState(52);
  // La lupa sale al arrastrar o al dejar el dedo quieto encima; un toque normal no llega a sacarla.
  const [held, setHeld] = useState(false);
  const holdTimer = useRef<any>(null);
  const startHold = () => {
    clearTimeout(holdTimer.current);
    if (lensAllowed()) holdTimer.current = setTimeout(() => setHeld(true), 190);
  };
  const endHold = () => {
    clearTimeout(holdTimer.current);
    setHeld(false);
  };
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  const lens = (dragging || held) && !hidden && lensAllowed();
  const tabW = rowW / TABS.length;
  const geo = useRef({ tabW, left: 0, ok: false });
  geo.current.tabW = tabW;
  const rowRef = useRef<any>(null);
  const scrubbing = useRef(false);
  const blockUntil = useRef(0);
  useSwallowClicks(rowRef, blockUntil);
  const posNow = useRef(0);
  // Lo lejos que está la píldora de la pestaña recién marcada decide cuándo empieza el color.
  const wait = useRef(130);
  const marked = useRef(active);
  if (marked.current !== active || dragging) {
    marked.current = dragging ? -1 : active;
    wait.current = waitFor(Math.abs(posNow.current - active));
  }
  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      posNow.current = value;
    });
    return () => pos.removeListener(id);
  }, [pos]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 7 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          scrubbing.current = true;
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
          endHold();
          setDragging(false);
          blockUntil.current = Date.now() + 300;
          const v = (g.vx * 1000) / geo.current.tabW;
          const target = Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current + v * 0.08)));
          setActive(target);
          onScrubEnd(target, v);
        },
        onPanResponderTerminate: () => {
          scrubbing.current = false;
          endHold();
          setDragging(false);
          blockUntil.current = Date.now() + 300;
          onScrubEnd(Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current))), 0);
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [pos, onScrubStart, onScrubEnd],
  );

  const pick = (i: number) => {
    if (i === active) return; // teclado y lector de pantalla llegan solo por onPress; el dedo, por onTouchStart (onPressIn trae una espera de serie)
    setActive(i);
    onChange(i);
  };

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
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: pb(-4) as any, zIndex: 20, opacity: hide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: hide.interpolate({ inputRange: [0, 1], outputRange: [0, 60] }) }] }}
    >
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 18 }}>
        <Glass radius={30} strong blur={34} tintColor={isDark ? 'rgba(24,24,38,0.4)' : 'rgba(255,255,255,0.4)'} contentStyle={{ padding: 4 }}>
          <View ref={rowRef} style={{ flexDirection: 'row', ...(Platform.OS === 'web' ? ({ userSelect: 'none', WebkitTouchCallout: 'none' } as any) : null) }} onLayout={(e) => {
            setRowW(e.nativeEvent.layout.width);
            setRowH(e.nativeEvent.layout.height);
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
                opacity: laid && !lens ? 1 : 0,
                ...(Platform.OS === 'web' ? ({ transitionProperty: 'opacity', transitionDuration: '160ms' } as any) : null),
                transform: [{ translateX }, { scaleX }],
              }}
            />
            {TABS.map((t, i) => (
              <Pressable
                key={t.key}
                // Arranca al apoyar el dedo, no al levantarlo. Si luego arrastras, el arrastre toma el control.
                onTouchStart={() => {
                  pick(i);
                  startHold();
                }}
                onTouchEnd={endHold}
                onTouchCancel={endHold}
                onPress={() => pick(i)}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: i === active }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 5 }}
              >
                <Pop on={!dragging && i === active} wait={wait.current}>
                  <Icon name={t.icon} size={22} color={c.textSecondary} strokeWidth={1.8} />
                  <GlyphFill name={t.icon} on={!dragging && i === active} wait={wait.current} color={c.text} />
                  {badge === t.key ? (
                    <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, borderWidth: 1.5, borderColor: c.glassStrong }} />
                  ) : null}
                </Pop>
                <Text style={{ color: !dragging && i === active ? c.text : c.textSecondary, fontSize: 12, fontWeight: !dragging && i === active ? '700' : '500', marginTop: 2 }}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
        </Glass>
        <Lupa on={lens && laid} pos={pos} tabW={tabW} h={rowH} tabs={TABS} badge={badge} />
      </View>
    </Animated.View>
  );
}
