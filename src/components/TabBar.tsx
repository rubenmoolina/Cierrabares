import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { useLens } from './Lupa';
import { canScan } from './Scanner';
import { GlyphFill, Pop, waitFor } from './TabGlyph';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets } from '../insets';
import { useSwallowClicks } from './Rise';
import { ms } from '../motion';
import { CURVE, SHEET_ID, lensMs } from '../webMotion';

export type Tab = 'add' | 'history' | 'summary' | 'settings';

export const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'add', label: 'Añadir', icon: 'plus' },
  { key: 'history', label: 'Diario', icon: 'list' },
  { key: 'summary', label: 'Resumen', icon: 'chart' },
  { key: 'settings', label: 'Ajustes', icon: 'sliders' },
];

/** Aire por encima y por debajo de cada pestaña. Con él la barra mide 62 de alto. */
const PAD = 6.5;
const R = 31;
const WEB = Platform.OS === 'web';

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
  onScan,
  accent,
  badge,
  hidden,
}: {
  pos: Animated.Value;
  index: number;
  onChange: (i: number) => void;
  onScrubStart: () => void;
  onScrubEnd: (target: number, velocity: number) => void;
  /** Botón de escanear que sale a la derecha con la barra recogida. */
  onScan: () => void;
  accent: string;
  badge?: Tab | null;
  /** Se esconde (con fundido) mientras hay una hoja abierta encima, para que no tape su contenido. */
  hidden?: boolean;
}) {
  const { c, isDark } = useTheme();
  // Pestaña marcada: cambia en el mismo toque, sin esperar a que cargue la página.
  const [active, setActive] = useState(index);
  /** Se ha llegado con la lupa: el coloreo empieza en cuanto se deshace, sin más espera. */
  const byLens = useRef(false);
  /** Pestaña recién pedida: hasta que la app la confirme, no se hace caso a confirmaciones atrasadas de toques anteriores. */
  const want = useRef<number | null>(null);
  const wantTimer = useRef<any>(null);
  const indexNow = useRef(index);
  indexNow.current = index;
  const ask = (i: number) => {
    want.current = i;
    setActive(i);
    clearTimeout(wantTimer.current);
    wantTimer.current = setTimeout(() => {
      want.current = null;
      setActive(indexNow.current);
    }, 1500);
  };
  useEffect(() => () => clearTimeout(wantTimer.current), []);
  useEffect(() => {
    if (want.current !== null && want.current !== index) return;
    if (want.current === null) byLens.current = false; // se ha llegado deslizando la página
    want.current = null;
    setActive(index);
  }, [index]);
  const { pb } = useInsets();
  const [rowW, setRowW] = useState(300);
  // Hasta medir la barra de verdad, las capas claras y la píldora van ocultas (si no, al arrancar salen mal colocadas).
  const [laid, setLaid] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [mini, setMini] = useMini(active, !!hidden);
  const isMini = useRef(mini);
  isMini.current = mini;
  const tabW = rowW / TABS.length;
  const rowRef = useRef<any>(null);
  const lens = useLens({
    row: rowRef,
    count: TABS.length,
    out: 3,
    extra: 12,
    tint: accent + '2A',
    // En un toque el icono viaja en gris: se colorea línea a línea al llegar, y así no se pinta dos veces.
    render: (i, held) => (
      <>
        <View>
          <Icon name={TABS[i].icon} size={22} color={held ? c.text : c.textSecondary} strokeWidth={held ? 2.4 : 1.8} />
          {badge === TABS[i].key ? <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger }} /> : null}
        </View>
        <Text style={{ color: c.text, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{TABS[i].label}</Text>
      </>
    ),
  });
  const lensRef = useRef(lens);
  lensRef.current = lens;
  // La lupa sale al tocar, al arrastrar o al dejar el dedo quieto encima; mientras siga el dedo, no se deshace.
  const finger = useRef(false);
  const holdTimer = useRef<any>(null);
  const startHold = (i: number) => {
    finger.current = true;
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      if (!lensRef.current.busy) lensRef.current.start(i);
    }, 200);
  };
  const endHold = () => {
    clearTimeout(holdTimer.current);
    if (finger.current && !scrubbing.current && Date.now() - landed.current > 0) lensRef.current.end(activeRef.current);
    finger.current = false;
  };
  /** Cuándo termina el viaje de un toque: si el dedo se levanta antes, la lupa se deshace sola. */
  const landed = useRef(0);
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  const geo = useRef({ tabW, left: 0, ok: false });
  geo.current.tabW = tabW;
  const scrubbing = useRef(false);
  const blockUntil = useRef(0);
  useSwallowClicks(rowRef, blockUntil);
  const posNow = useRef(0);
  const pill = useRef(new Animated.Value(index)).current;
  const pillAt = useRef(index);
  const parked = useRef(index);
  const parkUntil = useRef(0);
  const park = (i: number) => {
    parked.current = i;
    parkUntil.current = Date.now() + 900;
    pillAt.current = i;
    pill.setValue(i);
  };
  // Lo lejos que está la píldora de la pestaña recién marcada decide cuándo empieza el color.
  const wait = useRef(130);
  const marked = useRef(active);
  const lit = !dragging && !lens.busy;
  if (marked.current !== active || dragging) {
    marked.current = dragging ? -1 : active;
    wait.current = waitFor(Math.abs(posNow.current - active));
  }
  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      posNow.current = value;
      // Tras un viaje con la lupa, la píldora espera ya en su sitio; si no, al destaparla se la vería llegar.
      const t = Date.now() < parkUntil.current ? parked.current : value;
      if (t === value || t !== pillAt.current) pill.setValue(t);
      pillAt.current = t;
    });
    return () => pos.removeListener(id);
  }, [pos]);

  /** Fin del arrastre: la lupa encaja en la pestaña y la página va detrás. */
  const finish = (target: number, v: number) => {
    scrubbing.current = false;
    finger.current = false;
    setDragging(false);
    blockUntil.current = Date.now() + 300;
    if (byLens.current) park(target);
    lensRef.current.end(target);
    ask(target);
    onScrubEnd(target, v);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => !isMini.current && Math.abs(g.dx) > 7 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          scrubbing.current = true;
          clearTimeout(holdTimer.current);
          setDragging(true);
          parkUntil.current = 0;
          byLens.current = lensRef.current.start(posNow.current);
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
          const q = Math.max(0, Math.min(TABS.length - 1, p));
          pos.setValue(q);
          lensRef.current.move(q);
        },
        onPanResponderRelease: (_, g) => {
          const v = (g.vx * 1000) / geo.current.tabW;
          const target = Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current + v * 0.08)));
          finishRef.current(target, v);
        },
        onPanResponderTerminate: () => {
          finishRef.current(Math.round(Math.max(0, Math.min(TABS.length - 1, posNow.current))), 0);
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [pos, onScrubStart, onScrubEnd],
  );

  const pick = (i: number) => {
    if (i === active) return; // teclado y lector de pantalla llegan solo por onPress; el dedo, por onTouchStart (onPressIn trae una espera de serie)
    byLens.current = !mini && lens.tap(posNow.current, i, () => finger.current && !scrubbing.current);
    landed.current = Date.now() + lensMs(i - posNow.current);
    if (byLens.current) park(i);
    ask(i);
    onChange(i);
  };

  const inputs = TABS.map((_, i) => i);
  const translateX = pill.interpolate({ inputRange: inputs, outputRange: inputs.map((i) => i * tabW), extrapolate: 'clamp' });
  const stretchIn: number[] = [];
  const stretchOut: number[] = [];
  for (let i = 0; i < TABS.length; i++) {
    stretchIn.push(i, i + 0.5);
    stretchOut.push(1, 1.2);
  }
  stretchIn.pop();
  stretchOut.pop();
  const scaleX = pill.interpolate({ inputRange: stretchIn, outputRange: stretchOut, extrapolate: 'clamp' });

  const hide = useRef(new Animated.Value(hidden ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(hide, { toValue: hidden ? 1 : 0, duration: ms(220), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [hidden, hide]);

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: pb(-13) as any, zIndex: 20, opacity: hide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: hide.interpolate({ inputRange: [0, 1], outputRange: [0, 60] }) }] }}
    >
      <View
        pointerEvents="box-none"
        style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 18 }}
        onLayout={(e) => {
          setRowW(e.nativeEvent.layout.width - 46); // 18 de margen, 1 de borde y 4 de relleno por lado
          setLaid(true);
        }}
      >
        <Shell full={laid ? rowW + 10 : 0} mini={mini} miniW={tabW + 10} slide={-active * tabW} dark={isDark}>
          <View
            ref={rowRef}
            style={{ flexDirection: 'row', width: laid ? rowW : '100%', ...(WEB ? ({ userSelect: 'none', WebkitTouchCallout: 'none' } as any) : null) }}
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
                opacity: laid && lit ? 1 : 0,
                transform: [{ translateX }, { scaleX }],
              }}
            />
            {TABS.map((t, i) => (
              <Pressable
                key={t.key}
                // Arranca al apoyar el dedo, no al levantarlo. Si luego arrastras, el arrastre toma el control.
                onTouchStart={() => {
                  startHold(i);
                  pick(i);
                }}
                onTouchEnd={endHold}
                onTouchCancel={endHold}
                onPress={() => pick(i)}
                onFocus={() => mini && setMini(false)}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                aria-selected={i === active} // la web no traduce accessibilityState
                style={{ flex: 1, alignItems: 'center', paddingVertical: PAD, ...(WEB ? ({ opacity: mini && i !== active ? 0 : 1, transitionProperty: 'opacity', transitionDuration: `${ms(140)}ms` } as any) : null) }}
              >
                <Pop on={lit && i === active} wait={byLens.current ? 0 : wait.current}>
                  <Icon name={t.icon} size={22} color={c.textSecondary} strokeWidth={1.8} />
                  <GlyphFill name={t.icon} on={lit && i === active} wait={byLens.current ? 0 : wait.current} color={c.text} />
                  {badge === t.key ? (
                    <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, borderWidth: 1.5, borderColor: c.glassStrong }} />
                  ) : null}
                </Pop>
                <Text style={{ color: lit && i === active ? c.text : c.textSecondary, fontSize: 12, fontWeight: lit && i === active ? '700' : '500', marginTop: 2 }}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
          {mini ? <Pressable onPress={() => setMini(false)} accessibilityRole="button" accessibilityLabel="Abrir la barra" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} /> : null}
        </Shell>
        {/* En Añadir no: la tarjeta grande de escanear sigue a la vista aunque se baje hasta el final. */}
        {WEB && canScan ? <ScanButton show={mini && TABS[active].key !== 'add'} onPress={onScan} /> : null}
        {lens.node}
      </View>
    </Animated.View>
  );
}

/**
 * El cristal de la barra. En la web, para recogerse no cambia de ancho (rehacer medidas y desenfoque en cada fotograma daba tirones):
 * una ventana fija recorta por la izquierda y la barra entera se desliza por debajo, así que se ve encoger pero solo se mueve.
 */
function Shell({ full, mini, miniW, slide, dark, children }: { full: number; mini: boolean; miniW: number; /** Lo que se corre el contenido para dejar la pestaña actual a la izquierda. */ slide: number; dark: boolean; children: React.ReactNode }) {
  const { c } = useTheme();
  const tint = dark ? 'rgba(24,24,38,0.4)' : 'rgba(255,255,255,0.4)';
  if (!WEB) {
    return (
      <Glass radius={R} strong blur={34} tintColor={tint} contentStyle={{ padding: 4 }}>
        {children}
      </Glass>
    );
  }
  const hidden = mini ? full - miniW : 0;
  const move = (x: number): any => ({ transform: [{ translateX: x }], transitionProperty: 'transform', transitionDuration: `${ms(300)}ms`, transitionTimingFunction: CURVE, willChange: 'transform' });
  const show = (on: boolean): any => ({ opacity: on ? 1 : 0, transitionProperty: 'opacity', transitionDuration: `${ms(200)}ms` });
  const fill: any = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
  const width = full || '100%';
  const shadow = { boxShadow: `0 12px 32px ${c.shadow}` };
  const edge: any = { borderWidth: 1, borderColor: c.glassBorder, borderRadius: R, boxShadow: `inset 0 1px 0 ${c.glassHi}` };
  return (
    <View pointerEvents="box-none" style={{ width: width as any }}>
      <View pointerEvents="none" style={[fill, { borderRadius: R }, shadow as any, show(!mini)]} />
      <View pointerEvents="none" style={[fill, { right: undefined, width: miniW, borderRadius: R }, shadow as any, show(mini)]} />
      <View pointerEvents="box-none" style={{ borderRadius: R, overflow: 'hidden', ...({ isolation: 'isolate' } as any) }}>
        <View style={[{ borderRadius: R, overflow: 'hidden' }, move(-hidden)]}>
          {/* Con su propio radio: el desenfoque no siempre respeta el recorte del contenedor y asomaba en cuadrado. */}
          <View pointerEvents="none" style={[fill, { borderRadius: R, backdropFilter: 'blur(34px) saturate(1.8)', WebkitBackdropFilter: 'blur(34px) saturate(1.8)' } as any]} />
          <View pointerEvents="none" style={[fill, { backgroundColor: c.glassStrong }]} />
          <View pointerEvents="none" style={[fill, { backgroundColor: tint }]} />
          <View style={[{ padding: 5 }, move(mini ? hidden + slide : 0)]}>{children}</View>
        </View>
        {/* El borde, en dos trozos que no se pisan: la punta izquierda no se mueve nunca y el resto se desliza con la barra. Si se
            solapan, las líneas translúcidas se suman y se ve un trozo más brillante (en oscuro). */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: R, overflow: 'hidden' }}>
          <View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, width: R * 3 }, edge]} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: R, top: 0, bottom: 0, right: 0, overflow: 'hidden' }}>
          <View style={[{ position: 'absolute', left: -R, top: 0, bottom: 0, right: 0 }, edge, move(-hidden)]} />
        </View>
      </View>
    </View>
  );
}

/** Escanear, a mano mientras la barra está recogida: ocupa el hueco que deja a la derecha. */
function ScanButton({ show, onPress }: { show: boolean; onPress: () => void }) {
  const { c, isDark } = useTheme();
  const D = R * 2;
  const fill: any = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: R };
  const move: any = {
    opacity: show ? 1 : 0,
    transform: [{ translateX: show ? 0 : 18 }, { scale: show ? 1 : 0.7 }],
    transitionProperty: 'transform, opacity',
    transitionDuration: `${ms(show ? 340 : 160)}ms, ${ms(show ? 200 : 120)}ms`,
    transitionDelay: `${ms(show ? 60 : 0)}ms`,
    // Al salir se pasa un pelín y vuelve, como una gota que se desprende de la barra.
    transitionTimingFunction: show ? 'cubic-bezier(0.3, 1.45, 0.5, 1), ease-out' : 'ease-in, ease-in',
  };
  return (
    <View pointerEvents={show ? 'auto' : 'none'} style={[{ position: 'absolute', right: 18, bottom: 0, width: D, height: D }, move]}>
      <Pressable onPress={onPress} focusable={show} aria-hidden={!show} accessibilityRole="button" accessibilityLabel="Escanear" style={({ pressed }) => ({ width: D, height: D, borderRadius: R, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.92 : 1 }] })}>
        <View pointerEvents="none" style={[fill, { overflow: 'hidden', boxShadow: `0 12px 32px ${c.shadow}` } as any]}>
          <View style={[fill, { backdropFilter: 'blur(34px) saturate(1.8)', WebkitBackdropFilter: 'blur(34px) saturate(1.8)' } as any]} />
          <View style={[fill, { backgroundColor: c.glassStrong }]} />
          <View style={[fill, { backgroundColor: isDark ? 'rgba(24,24,38,0.4)' : 'rgba(255,255,255,0.4)' }]} />
          <View style={[fill, { borderWidth: 1, borderColor: c.glassBorder, boxShadow: `inset 0 1px 0 ${c.glassHi}` } as any]} />
        </View>
        <View>
          <Icon name="scan" size={27} color={c.accent} strokeWidth={2} />
        </View>
      </Pressable>
    </View>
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
