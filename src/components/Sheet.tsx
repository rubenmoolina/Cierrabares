import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, PanResponder, Platform, Pressable, StyleSheet, UIManager, useWindowDimensions, View } from 'react-native';
import { Glass } from './Glass';
import { useTheme, MAX_WIDTH } from '../theme';
import { useInsets, useKeyboardBox } from '../insets';
import { CURVE, SHEET_MOVE, SHEET_ID, shiftOf } from '../webMotion';
import { ms, spring } from '../motion';

const useNative = Platform.OS !== 'web';
if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Cabecera fija; arrastrarla hacia abajo cierra la hoja. */
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Si existe, arrastrar la cabecera hacia arriba lo llama (hoja a medias → formulario completo). El contenido se desplaza libremente. */
  onExpand?: () => void;
}

/** Identificador del pie con botones: se queda quieto mientras la hoja crece o encoge. */
export const SHEET_FOOTER = 'cc-sheet-footer';

/**
 * Hoja que sube desde abajo, como las de iOS. Se cierra pulsando fuera,
 * con el botón de cada pantalla o arrastrando hacia abajo la cabecera.
 */
function NativeSheet({
  open,
  onClose,
  header,
  children,
  footer,
  onExpand,
}: SheetProps) {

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

/**
 * Hoja en la web. Dos movimientos independientes, los dos a cargo del navegador (van fluidos aunque la app esté ocupada):
 * · `transform`: subir, bajar y seguir al dedo.
 * · `translate`: cuando cambia de tamaño o de sitio (Más detalles, teclado), toma su medida final de golpe y se desliza
 *   desde donde estaba. Los botones de abajo se compensan para no moverse con ella.
 */
function WebSheet({ open, onClose, header, children, footer, onExpand }: SheetProps) {
  const { c } = useTheme();
  const { pb } = useInsets();
  const live = useKeyboardBox();
  const kept = useRef(live);
  if (open) kept.current = live;
  const box = kept.current; // al cerrarse se queda donde estaba aunque el teclado baje
  const pinned = box.kb > 0;
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const root = useRef<any>(null);
  const sheet = useRef<any>(null);
  const scrim = useRef<any>(null);
  const cbs = useRef({ onClose, onExpand });
  cbs.current = { onClose, onExpand };
  const st = useRef({ open, drag: false, settledAt: 0, prev: null as null | { top: number; bottom: number }, flips: [] as Animation[], fling: 0, y: 0, list: null as null | { el: HTMLElement; top: number } }).current;
  st.open = open;

  const slide = (to: number, dur: number) => {
    const el = sheet.current as HTMLElement | null;
    if (!el) return;
    el.style.transition = dur ? `transform ${dur}ms ${CURVE}` : 'none';
    el.style.transform = `translate3d(0, ${to}px, 0)`;
    st.y = to;
    const s = scrim.current as HTMLElement | null;
    if (s) {
      s.style.transition = dur ? `opacity ${dur}ms ease-out` : 'none';
      s.style.opacity = String(Math.max(0, 1 - to / Math.max(1, el.offsetHeight)));
    }
  };

  // Subir al abrir y bajar al cerrar, en un solo gesto.
  useLayoutEffect(() => {
    const el = sheet.current as HTMLElement | null;
    if (!mounted || !el) return;
    if (open) {
      const d = ms(400);
      st.prev = null;
      st.settledAt = Date.now() + d;
      slide(el.offsetHeight + 40, 0);
      void el.offsetHeight; // fija el punto de partida antes de animar
      slide(0, d);
      return;
    }
    // Si se lanza con el dedo, sale a la velocidad del gesto; si no, algo más rápido que al entrar.
    const left = el.offsetHeight + 40 - st.y;
    const d = ms(st.fling > 0.3 ? Math.max(160, Math.min(300, (left / st.fling) * 1.6)) : 300);
    st.fling = 0;
    if ((document.activeElement as HTMLElement | null)?.closest?.('input, textarea')) (document.activeElement as HTMLElement).blur();
    slide(el.offsetHeight + 40, d);
    const t = setTimeout(() => setMounted(false), d + 20);
    return () => clearTimeout(t);
  }, [open, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cambio de tamaño o de sitio: se parte de donde estaba y se desliza a donde toca.
  const settle = (keyboard = false) => {
    const el = sheet.current as HTMLElement | null;
    const r = root.current as HTMLElement | null;
    if (!el || !r) return;
    // Respecto a la app, no a la pantalla: así el desplazamiento de Safari no se cuela en la animación.
    const bottom = r.offsetTop + r.offsetHeight;
    const now = { top: bottom - el.offsetHeight, bottom };
    const prev = st.prev;
    st.prev = now;
    if (!prev || !st.open || Date.now() < st.settledAt || !el.animate) return;
    if (Math.abs(prev.top - now.top) < 2 && Math.abs(prev.bottom - now.bottom) < 2) return;
    const foot = el.querySelector(`#${SHEET_FOOTER}`) as HTMLElement | null;
    const inSheet = shiftOf(el);
    const inFoot = foot ? shiftOf(foot) : 0;
    const dSheet = prev.top - now.top + inSheet;
    const dFoot = prev.bottom - now.bottom + inSheet + inFoot - dSheet;
    st.flips.forEach((a) => a.cancel());
    const opts = { duration: ms(SHEET_MOVE), easing: CURVE };
    st.flips = [el.animate([{ translate: `0 ${dSheet}px` }, { translate: '0 0px' }] as any, opts)];
    // Al irse el teclado la lista crece y, si estaba al final (Notas), el navegador la recoloca de golpe: se desliza también.
    const list = st.list;
    const inner = list?.el.firstElementChild as HTMLElement | null | undefined;
    const jump = keyboard && list && el.contains(list.el) ? list.el.scrollTop - list.top : 0;
    if (inner && Math.abs(jump) > 1) st.flips.push(inner.animate([{ translate: `0 ${jump + shiftOf(inner)}px` }, { translate: '0 0px' }] as any, opts));
    if (foot) st.flips.push(foot.animate([{ translate: `0 ${dFoot}px` }, { translate: '0 0px' }] as any, opts));
  };
  useLayoutEffect(() => settle(true), [pinned, box.top, box.height]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!mounted || !sheet.current || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => settle());
    const el = sheet.current as HTMLElement;
    // Por dónde va la lista, para saber cuánto la mueve el navegador al cambiar de tamaño.
    const onScroll = (e: Event) => {
      const t = e.target as HTMLElement;
      if (t.scrollHeight > t.clientHeight && t.tagName !== 'TEXTAREA' && t.tagName !== 'INPUT') st.list = { el: t, top: t.scrollTop };
    };
    ro.observe(el);
    el.addEventListener('scroll', onScroll, true);
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', onScroll, true);
      st.list = null;
    };
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        // Hacia arriba ofrece resistencia, para que se note que el gesto se recibe.
        onPanResponderMove: (_, g) => slide(g.dy > 0 ? g.dy : Math.max(-24, g.dy * 0.2), 0),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 110 || (g.dy > 12 && g.vy > 0.6)) {
            st.fling = g.vy;
            cbs.current.onClose();
            return;
          }
          slide(0, ms(320));
          if (g.dy < -40 || (g.dy < -12 && g.vy < -0.5)) cbs.current.onExpand?.();
        },
        onPanResponderTerminate: () => slide(0, ms(320)),
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (!mounted) return null;
  return (
    <View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
      <View ref={scrim} style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}>
        <Pressable style={[StyleSheet.absoluteFill, { cursor: 'auto' } as any]} onPress={onClose} accessibilityLabel="Cerrar" />
      </View>
      <View
        ref={root}
        pointerEvents="box-none"
        style={[pinned ? ({ position: 'absolute', left: 0, right: 0, top: box.top, height: box.height } as any) : StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'flex-end' }]}
      >
        <View ref={sheet} id={SHEET_ID} style={{ width: '100%', maxWidth: MAX_WIDTH, maxHeight: pinned ? box.height - 8 : '94%', willChange: 'transform' } as any}>
          {/* Prolonga la hoja por debajo del borde: al cambiar de tamaño nunca se ve un hueco. */}
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '100%', marginTop: -2, height: 1000, backgroundColor: c.sheet }} />
          <View style={{ flexShrink: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden', backgroundColor: c.sheet, borderWidth: 1, borderBottomWidth: 0, borderColor: c.glassBorder, boxShadow: `0 -8px 32px ${c.shadow}` } as any}>
            <View {...pan.panHandlers} style={{ paddingTop: 8, touchAction: 'none', userSelect: 'none', cursor: 'grab' } as any}>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar la tarjeta" hitSlop={12} style={{ alignSelf: 'center', marginBottom: 6 }}>
                <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: c.textTertiary }} />
              </Pressable>
              {header}
            </View>
            <View style={{ flexShrink: 1 }}>{children}</View>
            {footer ? <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: (pinned ? 12 : pb(12)) as any }}>{footer}</View> : null}
          </View>
        </View>
      </View>
    </View>
  );
}

export const Sheet: (p: SheetProps) => React.ReactNode = Platform.OS === 'web' ? WebSheet : NativeSheet;
