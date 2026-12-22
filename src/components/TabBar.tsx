import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { Lupa, lensAllowed, useTrip } from './Lupa';
import { GlyphFill, Pop, waitFor } from './TabGlyph';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets } from '../insets';
import { useSwallowClicks } from './Rise';
import { ms, spring } from '../motion';
import { SHEET_ID } from '../webMotion';

export type Tab = 'add' | 'history' | 'summary' | 'settings';

export const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'add', label: 'Añadir', icon: 'plus' },
  { key: 'history', label: 'Diario', icon: 'list' },
  { key: 'summary', label: 'Resumen', icon: 'chart' },
  { key: 'settings', label: 'Ajustes', icon: 'sliders' },
];

/** Aire por encima y por debajo de cada pestaña. Con él la barra mide 62 de alto. */
const PAD = 6.5;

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
  const tapped = useRef(false);
  useEffect(() => {
    setActive((cur) => {
      if (cur !== index) tapped.current = false; // se ha llegado deslizando la página
      return index;
    });
  }, [index]);
  const { pb } = useInsets();
  const [rowW, setRowW] = useState(300);
  // Hasta medir la barra de verdad, las capas claras y la píldora van ocultas (si no, al arrancar salen mal colocadas).
  const [laid, setLaid] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rowH, setRowH] = useState(52);
  const [mini, setMini] = useMini(active, !!hidden);
  const isMini = useRef(mini);
  isMini.current = mini;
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
  const [trip, startTrip] = useTrip();
  // Si se llega tocando, la lupa ya trae el icono marcado: se enciende debajo de ella y no se pinta otra vez.
  const lens = (dragging || held || trip) && !hidden && lensAllowed();
  const tabW = rowW / TABS.length;
  // Recogida: la barra se estrecha hasta dejar solo la pestaña actual, que se desliza al borde izquierdo.
  const fold = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (mini) shift.setValue(-active * tabW);
    spring(fold, { toValue: mini ? 1 : 0, stiffness: 210, damping: 24, mass: 1, useNativeDriver: false }).start();
  }, [mini]); // eslint-disable-line react-hooks/exhaustive-deps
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
        onMoveShouldSetPanResponderCapture: (_, g) => !isMini.current && Math.abs(g.dx) > 7 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          scrubbing.current = true;
          tapped.current = false;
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
    tapped.current = lensAllowed();
    startTrip(i - posNow.current);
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
      <View
        pointerEvents="box-none"
        style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 18 }}
        onLayout={(e) => {
          setRowW(e.nativeEvent.layout.width - 46); // 18 de margen, 1 de borde y 4 de relleno por lado
          setLaid(true);
        }}
      >
        <Animated.View style={{ width: laid ? fold.interpolate({ inputRange: [0, 1], outputRange: [rowW + 10, tabW + 10] }) : '100%' }}>
        <Glass radius={31} strong blur={34} tintColor={isDark ? 'rgba(24,24,38,0.4)' : 'rgba(255,255,255,0.4)'} contentStyle={{ padding: 4 }}>
          <Animated.View ref={rowRef} style={{ flexDirection: 'row', width: rowW, transform: [{ translateX: Animated.multiply(fold, shift) }], ...(Platform.OS === 'web' ? ({ userSelect: 'none', WebkitTouchCallout: 'none' } as any) : null) }} onLayout={(e) => setRowH(e.nativeEvent.layout.height)}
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
                borderRadius: 27,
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
                onFocus={() => mini && setMini(false)}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: i === active }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: PAD, ...(Platform.OS === 'web' ? ({ opacity: mini && i !== active ? 0 : 1, transitionProperty: 'opacity', transitionDuration: '180ms' } as any) : null) }}
              >
                <Pop on={!dragging && i === active} wait={wait.current}>
                  <Icon name={t.icon} size={22} color={c.textSecondary} strokeWidth={1.8} />
                  <GlyphFill name={t.icon} on={!dragging && i === active} wait={wait.current + (tapped.current ? 50 : 0)} color={c.text} instant={tapped.current} />
                  {badge === t.key ? (
                    <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, borderWidth: 1.5, borderColor: c.glassStrong }} />
                  ) : null}
                </Pop>
                <Text style={{ color: !dragging && i === active ? c.text : c.textSecondary, fontSize: 12, fontWeight: !dragging && i === active ? '700' : '500', marginTop: 2 }}>{t.label}</Text>
              </Pressable>
            ))}
          </Animated.View>
          {mini ? <Pressable onPress={() => setMini(false)} accessibilityRole="button" accessibilityLabel="Abrir la barra" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} /> : null}
        </Glass>
        </Animated.View>
        <Lupa
          on={lens && laid}
          pos={pos}
          count={TABS.length}
          itemW={tabW}
          itemH={rowH}
          left={23}
          top={5}
          out={9}
          extra={34}
          render={(i) => (
            <>
              <View>
                <Icon name={TABS[i].icon} size={22} color={c.text} strokeWidth={2.4} />
                {badge === TABS[i].key ? <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger }} /> : null}
              </View>
              <Text style={{ color: c.text, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{TABS[i].label}</Text>
            </>
          )}
        />
      </View>
    </Animated.View>
  );
}

/** Ajustes no recoge la barra: es una página de paso y se sale de ella enseguida. */
const KEEP_OPEN = TABS.findIndex((t) => t.key === 'settings');
/** Lo que hay que deslizar en un sentido para recoger o abrir la barra, para que no baile con un roce. */
const TRAVEL = 24;

/** Web: la barra se recoge al bajar por la página y se abre al subir, al llegar arriba o al cambiar de pestaña. */
function useMini(active: number, hidden: boolean) {
  const [mini, setMini] = useState(false);
  const now = useRef({ active, hidden });
  now.current = { active, hidden };
  useEffect(() => setMini(false), [active, hidden]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let el: HTMLElement | null = null;
    let last = 0;
    let run = 0;
    const onScroll = (e: Event) => {
      const t = e.target as HTMLElement;
      const max = (t.scrollHeight ?? 0) - (t.clientHeight ?? 0);
      // Solo cuentan las páginas: ni las fichas, ni las cajas de texto, ni las filas que van en horizontal.
      if (now.current.hidden || max < 40 || t.scrollWidth > t.clientWidth + 5 || t.tagName === 'TEXTAREA' || t.closest?.(`#${SHEET_ID}`)) return;
      // El rebote de iOS al llegar al final se sale de los límites: recortado, no parece que se esté subiendo.
      const y = Math.max(0, Math.min(max, t.scrollTop));
      if (t !== el) {
        el = t;
        last = y;
        run = 0;
        return;
      }
      const d = y - last;
      last = y;
      if (d) run = d > 0 === run > 0 ? run + d : d;
      if (y < 12 || run < -TRAVEL) setMini(false);
      else if (run > TRAVEL && now.current.active !== KEEP_OPEN) setMini(true);
    };
    document.addEventListener('scroll', onScroll, true);
    return () => document.removeEventListener('scroll', onScroll, true);
  }, []);
  return [mini, setMini] as const;
}
