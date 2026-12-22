import React, { startTransition, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Keyboard, Platform, UIManager, findNodeHandle, useWindowDimensions } from 'react-native';
import { cellFrom, equalCells } from '../cells';
import type { Cell } from '../cells';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { Glass } from './Glass';
import { HapticTap } from './HapticTap';
import { Icon } from './Icon';
import { roundedFont, titleFont, useTheme } from '../theme';
import { keyboardOpen, onKeyboardChange, useInsets, visibleZone } from '../insets';
import { useLens } from './Lupa';
import { usePagerLock } from './Pager';
import { EnterContext, Rise, flatten, useSwallowClicks } from './Rise';
import { ms, spring } from '../motion';
import { CURVE, SHEET_ID, SHEET_MOVE, shiftOf } from '../webMotion';

/** La web no traduce `accessibilityState`: sin esto, VoiceOver no dice qué opción está elegida. */
const pressed = (on: boolean): object => (Platform.OS === 'web' ? { 'aria-pressed': on } : {});

/** Pantalla con título grande al estilo iOS. */
export function Screen({
  title,
  children,
  right,
}: {
  title: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  const { c } = useTheme();
  const { pt, pb } = useInsets();
  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: pt(28) as any, paddingBottom: pb(130) as any, paddingHorizontal: 16 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Text style={{ color: c.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.6, fontFamily: titleFont }} accessibilityRole="header">
          {title}
        </Text>
        {right}
      </View>
      {flatten(children).map((child, i) => (
        <Rise key={(child as any)?.key ?? i} index={i + 1}>
          {child}
        </Rise>
      ))}
    </ScrollView>
  );
}

/** Sección de lista agrupada (como Ajustes de iOS). */
export function Group({
  header,
  footer,
  children,
  style,
  flush,
  headerRight,
}: {
  header?: string;
  /** Texto pequeño a la derecha de la cabecera del grupo. */
  headerRight?: React.ReactNode;
  footer?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Las líneas de separación llegan de borde a borde (para grupos con un bloque de color a todo el ancho). */
  flush?: boolean;
}) {
  const { c } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ marginBottom: 22 }, style]}>
      {header ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 7, marginHorizontal: 16 }}>
          <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600', flexShrink: 1 }}>{header}</Text>
          {headerRight}
        </View>
      ) : null}
      <Glass radius={22}>
        {items.map((ch, i) => (
          <View key={i}>
            {ch}
            {i < items.length - 1 ? <View {...({ dataSet: { linea: '' } } as any)} style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.separator, marginLeft: flush ? 0 : 16 }} /> : null}
          </View>
        ))}
      </Glass>
      {footer ? <Text style={{ color: c.textTertiary, fontSize: 14, lineHeight: 17, marginTop: 7, marginHorizontal: 16 }}>{footer}</Text> : null}
    </View>
  );
}

export function Row({
  icon,
  iconColor,
  title,
  subtitle,
  right,
  onPress,
  destructive,
  chevron,
  subtitleLines,
  haptic,
  titleNote,
  open,
  subtitleFirst,
}: {
  icon?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  chevron?: boolean;
  /** Líneas máximas del subtítulo (por defecto 2). */
  subtitleLines?: number;
  /** Da un golpecito al tocarla (en iPhone; en Android lo pide quien recibe el toque). */
  haptic?: boolean;
  /** Aclaración detrás del título, sin negrita. */
  titleNote?: string;
  /** La fila despliega algo debajo: la flecha mira hacia abajo mientras está abierto. */
  open?: boolean;
  /** Lo que importa de la fila es el subtítulo: se intercambian tamaño y color con el título. */
  subtitleFirst?: boolean;
}) {
  const { c } = useTheme();
  const content = (pressed: boolean) => (
    // Las que despliegan algo no se aclaran al tocarlas: ya responden la flecha y el panel, y las tres cosas a la vez parecían un fallo.
    <View style={[styles.row, pressed && open === undefined && { backgroundColor: c.fill }]}>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: (iconColor ?? c.accent) + '26' }]}>
          <Icon name={icon} size={20} color={destructive ? c.danger : iconColor ?? c.accent} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={subtitleFirst ? { color: c.textSecondary, fontSize: 14, fontWeight: '600' } : { color: destructive ? c.danger : c.text, fontSize: 16.5, fontWeight: '600' }} numberOfLines={2}>
          {title}
          {titleNote ? <Text style={{ fontWeight: '400' }}>{` · ${titleNote}`}</Text> : null}
        </Text>
        {subtitle ? (
          <Text style={subtitleFirst ? { color: c.text, fontSize: 16.5, lineHeight: 21, fontWeight: '600', marginTop: 3 } : { color: c.textSecondary, fontSize: 14, marginTop: 2 }} numberOfLines={subtitleLines ?? 2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {chevron ? <Chevron open={!!open} color={c.textTertiary} /> : null}
    </View>
  );
  if (!onPress) return content(false);
  return (
    <Pressable
      onPress={() => {
        onPress();
      }}
      accessibilityRole="button"
      aria-expanded={open}
    >
      {({ pressed }) => (
        <>
          {content(pressed)}
          {haptic ? <HapticTap /> : null}
        </>
      )}
    </Pressable>
  );
}

/** Lo que tarda en desplegarse algo bajo su fila. */
const FOLD_MS = 460;

/** Lo que ocupa abajo la barra de pestañas, con un poco de aire. */
const BAR_SPACE = 100;

/** Lo que se deja a la vista encima de un bloque que no cabe entero: la fila que lo abre. */
const ROW_SPACE = 150;

/** Web: mientras algo se despliega, la página baja con él lo justo para que se vea entero, sin perder de vista la fila que lo abre. Si tocas la pantalla, te deja a ti. */
function followDown(el: HTMLElement, time: number): () => void {
  let page: HTMLElement | null = el.parentElement;
  while (page && !/auto|scroll/.test(getComputedStyle(page).overflowY)) page = page.parentElement;
  if (!page) return () => {};
  const scroller = page;
  const end = performance.now() + time;
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('wheel', stop);
  };
  const step = () => {
    const r = el.getBoundingClientRect();
    const over = Math.min(r.bottom - (window.innerHeight - BAR_SPACE), r.top - ROW_SPACE);
    if (over > 0) scroller.scrollTop += over;
    if (performance.now() < end) raf = requestAnimationFrame(step);
    else stop();
  };
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('wheel', stop, { passive: true });
  raf = requestAnimationFrame(step);
  return stop;
}

/** Bloque que se despliega y se recoge bajo una fila. Al recogerse del todo, desaparece. */
export function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
  const [shown, setShown] = useState(open);
  const [h, setH] = useState(0);
  const [still, setStill] = useState(open);
  const v = useRef(new Animated.Value(open ? 1 : 0)).current;
  const box = useRef<any>(null);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open ? !h : !shown) return;
    setStill(false);
    const run = Animated.timing(v, { toValue: open ? 1 : 0, duration: ms(open ? FOLD_MS : 340), easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: false });
    run.start(({ finished }) => {
      if (!finished) return;
      if (open) setStill(true); // ya abierto, su alto es libre: puede crecer
      else {
        setShown(false);
        setH(0);
      }
    });
    const free = open && Platform.OS === 'web' && box.current ? followDown(box.current as HTMLElement, ms(FOLD_MS) + 80) : null;
    return () => {
      run.stop();
      free?.();
    };
  }, [open, h > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown) return null;
  return (
    // El margen negativo deja sitio a la sombra de la tarjeta, que si no se cortaría mientras se mueve.
    <Animated.View ref={box} style={{ marginHorizontal: -16, paddingHorizontal: 16, overflow: still ? 'visible' : 'hidden', opacity: v.interpolate({ inputRange: [0, 0.7], outputRange: [0, 1], extrapolate: 'clamp' }), height: still ? undefined : v.interpolate({ inputRange: [0, 1], outputRange: [0, h] }) }}>
      <View onLayout={(e) => setH(Math.round(e.nativeEvent.layout.height))} style={{ flexShrink: 0 }}>
        {children}
      </View>
    </Animated.View>
  );
}

/** Flecha de una fila: a la derecha en reposo, hacia abajo cuando lo suyo está desplegado. */
export function Chevron({ open, color }: { open: boolean; color: string }) {
  const v = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: open ? 1 : 0, duration: ms(220), easing: Easing.bezier(0.3, 0.7, 0.2, 1), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [open, v]);
  return (
    <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}>
      <Icon name="next" size={18} color={color} />
    </Animated.View>
  );
}

/** Fila de formulario: etiqueta a la izquierda y campo a la derecha. */
/** Esconde el teclado (en el móvil y en la web). */
export function dismissKeyboard(): void {
  try {
    Keyboard.dismiss();
    if (Platform.OS === 'web') {
      (document.activeElement as HTMLElement | null)?.blur?.();
      // En iPhone la pantalla puede quedarse desplazada tras cerrar el teclado: se corrige al final y solo si hace falta.
      setTimeout(() => {
        const vv = window.visualViewport;
        if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '') && (window.scrollY > 0 || (vv?.offsetTop ?? 0) > 0)) window.scrollTo(0, 0);
      }, 420);
    }
  } catch {
    /* nada */
  }
}

/** Hoja con scroll que el campo enfocado puede mover para quedar a la vista (la pone el formulario de Añadir). */
export const fieldScroll: { ref: any } = { ref: null };

/** Al tocar un campo, la pantalla se ajusta para que se vea por encima del teclado. */
let lastFocusAt = 0;

/** Esconde el teclado al arrastrar la hoja, salvo el movimiento que hace la propia pantalla al ajustarse a un campo recién tocado. */
export function dismissOnDrag(): void {
  if (Date.now() - lastFocusAt < 1200) return;
  dismissKeyboard();
}

/**
 * Web: coloca el campo a la vista moviendo solo la lista que lo contiene. `scrollIntoView` movía además la hoja y la
 * página cuando el campo no podía centrarse (Notas, el último), y descolocaba los botones de abajo.
 */
function revealWeb(node: HTMLElement) {
  let box = node.parentElement;
  while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight + 1)) box = box.parentElement;
  if (!box) return;
  // La hoja puede ir a mitad de camino: se calcula con el sitio donde va a acabar, no con el de ahora.
  const inner = box.firstElementChild as HTMLElement | null;
  const moving = shiftOf(node.closest(`#${SHEET_ID}`));
  const inList = shiftOf(inner);
  const b = box.getBoundingClientRect();
  const f = node.getBoundingClientRect();
  const zone = visibleZone();
  const top = Math.max(b.top - moving, zone.top);
  const bottom = Math.min(b.bottom - moving, zone.bottom);
  const by = f.top - moving - inList + f.height / 2 - (top + (bottom - top) * 0.45);
  const from = box.scrollTop;
  const to = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, from + by));
  if (Math.abs(to - from) <= 6) return;
  // La lista salta a su sitio y se desliza con la misma curva y duración que la hoja: un solo movimiento, no dos.
  box.scrollTop = to;
  inner?.animate?.([{ translate: `0 ${box.scrollTop - from + inList}px` }, { translate: '0 0px' }] as any, { duration: ms(SHEET_MOVE), easing: CURVE });
}

function revealField(e: any) {
  lastFocusAt = Date.now();
  const node = e?.target;
  if (Platform.OS === 'web') {
    // Al abrirse el teclado cambia el hueco disponible: se coloca entonces, a la vez que la hoja. Si no cambia, pasado un momento.
    let placed = false;
    const go = () => document.activeElement === node && revealWeb(node);
    const off = onKeyboardChange(() => {
      placed = true;
      requestAnimationFrame(go);
    });
    setTimeout(() => !placed && go(), keyboardOpen() ? 200 : 700);
    setTimeout(off, 1500);
    return;
  }
  setTimeout(() => {
    try {
      if (node && fieldScroll.ref?.current) {
        UIManager.measureLayout(
          node,
          findNodeHandle(fieldScroll.ref.current) as number,
          () => {},
          (_x: number, y: number) => fieldScroll.ref.current?.scrollTo?.({ y: Math.max(0, y - 90), animated: true }),
        );
      }
    } catch {
      /* sin ajuste */
    }
  }, 280);
}

export function FieldRow({ label, ...props }: TextInputProps & { label: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, { minHeight: 50 }]}>
      <Text style={{ color: c.text, fontSize: 16, width: 112, flexShrink: 0 }} numberOfLines={1}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={c.textTertiary}
        autoCorrect={false}
        autoComplete="off"
        {...props}
        onFocus={(e) => {
          props.onFocus?.(e);
          revealField(e);
        }}
        style={[{ flex: 1, minWidth: 0, color: c.text, fontSize: 16, textAlign: 'right', paddingVertical: 8, } as any, props.style]}
      />
    </View>
  );
}

export function TextArea({ ...props }: TextInputProps) {
  const { c } = useTheme();
  return (
    <TextInput
      multiline
      placeholderTextColor={c.textTertiary}
      {...props}
      onFocus={(e) => {
        props.onFocus?.(e);
        revealField(e);
      }}
      style={[{ color: c.text, fontSize: 16, minHeight: 88, padding: 16, textAlignVertical: 'top', } as any, props.style]}
    />
  );
}

export function Chip({
  label,
  active,
  onPress,
  color,
  grow,
  small,
  height,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  color?: string;
  /** Estira el chip para que la fila llene el ancho (sin huecos a la derecha). */
  grow?: boolean;
  /** Un poco más pequeño, para ver muchos a la vez. */
  small?: boolean;
  /** Alto fijo en px (por defecto 44). */
  height?: number;
}) {
  const { c } = useTheme();
  const bg = color ?? c.accent;
  return (
    <Pressable
      onPress={() => {
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      {...pressed(!!active)}
      style={[styles.chip, grow && { flexGrow: 1, alignItems: 'center' }, small && { minHeight: 36, paddingHorizontal: 12 }, height ? { minHeight: height } : null, { maxWidth: '100%', backgroundColor: active ? bg : c.fill }]}
    >
      <Text numberOfLines={1} style={{ color: active ? '#fff' : c.text, fontSize: small ? 13.5 : 14.5, fontWeight: active ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

/** Etiqueta y fila de chips que se ajustan al ancho. */
export function ChipsRow({
  label,
  options,
  value,
  onChange,
  color,
  small,
}: {
  label: string;
  options: string[];
  value?: string;
  onChange: (v: string) => void;
  color?: string;
  small?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: small ? 8 : 12, paddingBottom: small ? 2 : 6 }}>
      <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600', marginBottom: 8 }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: small ? 6 : 8, marginBottom: small ? 4 : 6 }}>
        {options.map((o) => (
          <Chip key={o} grow small={small} label={o} active={value === o} onPress={() => onChange(value === o ? '' : o)} color={color} />
        ))}
      </View>
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  color,
  disabled,
  icon,
  height,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'tinted' | 'danger';
  color?: string;
  disabled?: boolean;
  icon?: string;
  /** Alto en px (por defecto 54). */
  height?: number;
}) {
  const { c, isDark } = useTheme();
  const base = color ?? c.accent;
  const bg = kind === 'primary' ? base : kind === 'danger' ? c.danger + '24' : base + '26';
  const fg = kind === 'primary' ? (isDark && !color ? '#06122B' : '#fff') : kind === 'danger' ? c.danger : color ? base : c.accentText;
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, height ? { height, borderRadius: height / 2 } : null, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 17, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  right,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  right?: React.ReactNode;
}) {
  const { c } = useTheme();
  const [on, setOn] = useState(false);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {/* Al escribir se marca la cápsula entera; el recuadro del navegador iría por dentro. */}
      <View style={[styles.search, { backgroundColor: c.fill, flex: 1, borderColor: on ? c.accent : 'transparent' }]}>
        <Icon name="search" size={18} color={c.textSecondary} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.textTertiary}
          autoCorrect={false}
          autoComplete="off"
          accessibilityLabel={placeholder}
          onFocus={() => setOn(true)}
          onBlur={() => setOn(false)}
          style={{ flex: 1, color: c.text, fontSize: 16.5, paddingVertical: 9.5, outlineStyle: 'none' } as any}
        />
        {value ? (
          <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
            <Icon name="x" size={16} color={c.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const SEG_PAD = 3;

/**
 * Control segmentado al estilo iOS: la píldora se desliza hasta la opción que tocas. En la web también se puede arrastrar
 * (se elige al soltar), y mientras se mueve es la lupa de cristal de la barra inferior.
 */
export function Segmented({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (k: string) => void;
}) {
  const { c } = useTheme();
  const web = Platform.OS === 'web';
  const n = options.length;
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  // Lo marcado cambia en el mismo toque; lo que dependa de ello (rehacer el resumen, por ejemplo) se prepara después.
  const [sel, setSel] = useState(index);
  const want = useRef<string | null>(null);
  const wantTimer = useRef<any>(null);
  const indexNow = useRef(index);
  indexNow.current = index;
  useEffect(() => () => clearTimeout(wantTimer.current), []);
  useEffect(() => {
    if (want.current !== null && want.current !== value) return; // confirmación atrasada de un toque anterior
    want.current = null;
    setSel(index);
  }, [index, value]);
  const [dragging, setDragging] = useState(false);
  const [rowW, setRowW] = useState(0);
  // Con muchas opciones, cada casilla mide lo que su palabra: con casillas iguales, el hueco entre palabras iba de 16 a 33 px.
  const fit = n > 4;
  const [own, setOwn] = useState<Cell[]>([]);
  const cells = useMemo(() => (fit && own.filter(Boolean).length === n ? own : equalCells(n, Math.max(0, rowW - SEG_PAD * 2) / n)), [fit, own, n, rowW]);
  const pos = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (web) return;
    spring(pos, { toValue: sel, stiffness: 260, damping: 26, mass: 1, useNativeDriver: false }).start();
  }, [sel, pos, web]);

  const live = useRef({ cells, n, left: 0, ok: false, at: index, onChange, options, value });
  Object.assign(live.current, { cells, n, onChange, options, value });
  const ref = useRef<any>(null);
  const blockUntil = useRef(0);
  useSwallowClicks(ref, blockUntil);
  const lock = usePagerLock();
  const choose = (i: number) => {
    setSel(i);
    const o = live.current.options[i];
    if (!o) return;
    if (want.current === null && o.key === live.current.value) return;
    want.current = o.key;
    clearTimeout(wantTimer.current);
    wantTimer.current = setTimeout(() => {
      want.current = null;
      setSel(indexNow.current);
    }, 1500);
    startTransition(() => live.current.onChange(o.key));
  };
  // Con seis opciones, «Semana» en negrita llenaba su hueco de lado a lado.
  const font = n > 4 ? { fontSize: 13.5, letterSpacing: -0.35 } : { fontSize: 14 };
  const lens = useLens({
    row: ref,
    count: n,
    fit,
    pad: SEG_PAD,
    out: 3,
    extra: 8,
    tint: c.glassStrong,
    render: (i) => <Text numberOfLines={1} style={{ color: c.text, ...font, fontWeight: '700' }}>{options[i]?.label}</Text>,
  });
  const lensRef = useRef(lens);
  lensRef.current = lens;
  const pan = useMemo(() => {
    const end = () => {
      blockUntil.current = Date.now() + 300;
      setDragging(false);
      lensRef.current.end(live.current.at);
      choose(live.current.at);
    };
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => web && Math.abs(g.dx) > 7 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        blockUntil.current = Infinity;
        live.current.ok = false;
        setDragging(true);
        ref.current?.measureInWindow?.((x: number) => {
          lensRef.current.start(live.current.at);
          live.current.left = x + SEG_PAD;
          live.current.ok = true;
        });
      },
      onPanResponderMove: (_, g) => {
        const l = live.current;
        if (!l.ok || !l.cells[0]?.w) return;
        const p = Math.max(0, Math.min(l.n - 1, cellFrom(l.cells, g.moveX - l.left)));
        lensRef.current.move(p);
        if (Math.round(p) !== l.at) {
          l.at = Math.round(p);
          setSel(l.at);
        }
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
      onPanResponderTerminationRequest: () => false,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!dragging) live.current.at = sel;

  const along = (values: number[]) => pos.interpolate({ inputRange: values.map((_, i) => i), outputRange: values });
  const pill = { position: 'absolute' as const, left: SEG_PAD, top: SEG_PAD, bottom: SEG_PAD, width: cells[sel].w, borderRadius: 11, backgroundColor: c.glassStrong, borderColor: c.glassBorder, borderWidth: 1 };
  return (
    <View
      ref={ref}
      {...(web ? (lock as any) : null)}
      {...pan.panHandlers}
      onLayout={(e) => setRowW(e.nativeEvent.layout.width)}
      style={[styles.segment, { backgroundColor: c.fill }, web ? ({ userSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'pan-y' } as any) : null]}
    >
      {!rowW ? null : web ? (
        // Aquí no se anima nada: el viaje lo hace la lupa, en su propia capa (ver Lupa.web.tsx).
        <View pointerEvents="none" style={[pill, { left: SEG_PAD + cells[sel].x, opacity: lens.busy ? 0 : 1 }]} />
      ) : (
        <Animated.View pointerEvents="none" style={[pill, { width: along(cells.map((b) => b.w)), transform: [{ translateX: along(cells.map((b) => b.x)) }] }]} />
      )}
      {options.map((o, i) => {
        const active = i === sel && !lens.busy;
        return (
          <Pressable key={o.key} onPress={() => {
              if (i !== sel) lens.tap(sel, i);
              choose(i);
            }} accessibilityRole="button" accessibilityState={{ selected: i === sel }} {...pressed(i === sel)} style={fit ? [styles.segmentItem, styles.segmentFit] : styles.segmentItem}
            onLayout={fit ? (e) => {
              const { x, width } = e.nativeEvent.layout;
              setOwn((a) => Object.assign([...a], { [i]: { x: x - SEG_PAD, w: width } }));
            } : undefined}>
            {/* La palabra en negrita, invisible, reserva el sitio: así al elegirla no empuja a las demás. */}
            {fit ? <Text aria-hidden numberOfLines={1} style={[{ ...font, height: 0, fontWeight: '700', opacity: 0 }, Platform.OS === 'web' ? ({ visibility: 'hidden' } as any) : null]}>{o.label}</Text> : null}
            <Text style={{ color: active ? c.text : c.textSecondary, ...font, fontWeight: active ? '700' : '500' }}>{o.label}</Text>
          </Pressable>
        );
      })}
      {lens.node}
    </View>
  );
}

export function Stars({ value, onChange, size = 30 }: { value?: number; onChange?: (v: number | undefined) => void; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: size > 20 ? 6 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= (value ?? 0);
        return (
          <Pressable
            key={n}
            disabled={!onChange}
            onPress={() => {
              onChange?.(value === n ? undefined : n);
            }}
            accessibilityLabel={`${n} estrellas`}
            hitSlop={4}
          >
            <Icon name="star" size={size} color={on ? '#F5A30B' : c.textTertiary} filled={on} strokeWidth={1.6} />
          </Pressable>
        );
      })}
    </View>
  );
}

export interface BarRow {
  label: string;
  value: number;
  valueLabel?: string;
  /** Color propio; si no, el de la lista. */
  color?: string;
  sub?: string;
}

export function BarList({ rows, color }: { rows: BarRow[]; color: string }) {
  const { c } = useTheme();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: 14, padding: 16 }}>
      {rows.map((r) => (
        <View key={r.label}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
            <Text style={{ color: c.text, fontSize: 15, flex: 1 }} numberOfLines={1}>
              {r.label}
            </Text>
            <Text style={{ color: c.text, fontSize: 15, fontWeight: '700' }}>
              {r.valueLabel ?? r.value}
              {r.sub ? <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '500' }}>{`  ${r.sub}`}</Text> : null}
            </Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.fill, overflow: 'hidden' }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: r.color ?? color, width: `${(r.value / max) * 100}%` }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Barra apilada con un segmento por tipo de bebida. */
export function StackBar({ segments }: { segments: { color: string; value: number }[] }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  return (
    <View style={{ flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden', gap: 2 }}>
      {segments.map((s, i) => (
        <View key={i} style={{ flex: s.value / total, backgroundColor: s.color, minWidth: 4 }} />
      ))}
    </View>
  );
}

/** Una columna que crece de abajo arriba cada vez que se entra en la pestaña o cambian los datos. */
function GrowColumn({ h, color, radius, delay, replay }: { h: number; color: string; radius: number; delay: number; replay: string }) {
  const v = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (replay.startsWith('0|')) return; // pestaña que se monta sin ser la visible
    }
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: ms(1500), delay, easing: Easing.bezier(0.16, 0.84, 0.24, 1), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [replay]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ width: '100%', maxWidth: 34, height: h, overflow: 'hidden', borderRadius: radius }}>
      <Animated.View
        style={{ width: '100%', height: h, borderRadius: radius, backgroundColor: color, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [h, 0] }) }] }}
      />
    </View>
  );
}

export function ColumnChart({
  data,
  color,
  height = 120,
}: {
  data: { label: string; value: number; show?: boolean }[];
  color: string;
  height?: number;
}) {
  const { c } = useTheme();
  const enter = useContext(EnterContext);
  const max = Math.max(1, ...data.map((d) => d.value));
  const dense = data.length > 14;
  const narrow = useWindowDimensions().width < 360;
  const many = !dense && data.length > 7; // doce meses: «may» no cabía y salía «m…»
  const sig = `${enter}|${data.map((d) => d.value).join(',')}`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: dense ? 2 : 6, height: height + 40 }}>
      {data.map((d, i) => {
        const h = Math.max(d.value > 0 ? 6 : 3, (d.value / max) * height);
        return (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            {!dense && d.value > 0 ? <Text style={{ color: c.textSecondary, fontSize: 12, marginBottom: 3 }}>{d.value}</Text> : null}
            {d.value > 0 ? (
              <GrowColumn h={h} color={color} radius={dense ? 3 : 8} delay={Math.min(i, 12) * 110} replay={sig} />
            ) : (
              <View style={{ width: '100%', maxWidth: 34, height: h, borderRadius: dense ? 3 : 8, backgroundColor: c.fill }} />
            )}
            <Text style={{ color: c.textTertiary, fontSize: many ? 11 : 12, letterSpacing: many ? -0.2 : 0, marginTop: 6, height: 14, marginHorizontal: many ? -4 : 0 }} numberOfLines={1} ellipsizeMode="clip">
              {d.show === false ? '' : many && narrow ? d.label[0].toUpperCase() : d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function BigNumber({ value, label, color }: { value: string; label: string; color?: string }) {
  const { c } = useTheme();
  const narrow = useWindowDimensions().width < 360;
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ color: color ?? c.text, fontSize: narrow ? 20 : 25, fontWeight: '800', fontFamily: titleFont ?? roundedFont, letterSpacing: -0.5 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={{ color: c.textSecondary, fontSize: 14, marginTop: 2 }} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  const { c } = useTheme();
  return (
    <Glass radius={26} contentStyle={{ padding: 28, alignItems: 'center', gap: 10 }}>
      <Icon name={icon} size={38} color={c.textSecondary} />
      <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: c.textSecondary, fontSize: 14.5, lineHeight: 20, textAlign: 'center', maxWidth: 300 }}>{text}</Text>
    </Glass>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999 },
  button: { height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 10.5, borderWidth: 1.5 },
  segment: { flexDirection: 'row', borderRadius: 14, padding: SEG_PAD },
  segmentItem: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 11, borderWidth: 1, borderColor: 'transparent' },
  segmentFit: { flexShrink: 0, flexBasis: 'auto' },
});
