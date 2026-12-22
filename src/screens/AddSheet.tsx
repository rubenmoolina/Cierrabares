import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Scanner, canScan } from '../components/Scanner';
import { Sheet, SHEET_FOOTER } from '../components/Sheet';
import { ChipsRow, dismissKeyboard, dismissOnDrag, fieldScroll, FieldRow, Group, Row, SearchBar, Segmented, Stars, TextArea, Chip } from '../components/ui';
import { carajilloBases, CUBATA_BASES, MIXERS, brandsOfBase, popularNames, searchCatalog } from '../catalog';
import { fitChips } from '../chipsFit';
import { canSearchOnline, searchOnline } from '../catalog/online';
import type { Suggestion } from '../catalog';
import { useAppHeight, useKeyboardBox, useTyping, useWinWidth, useInsets as useInsetsHook } from '../insets';
import type { Fill } from '../catalog';
import { lookupBarcode } from '../barcode';
import { isValidDate, todayStr, yesterdayStr } from '../dates';
import { ONLY_ALCOHOL, checkDrink, matchingFormat, packagedFormat, parseMl, parseNumber, servingMl } from '../limits';
import { drinkMetrics } from '../nutrition';
import { normalize } from '../text';
import { MAX_WIDTH, TINTS, useTheme, titleFont } from '../theme';
import { useInsets } from '../insets';
import { DRINK_TYPES, FORMATS, TYPE_PAIRS, VARIETY_CHIPS, drinkMeta, drinkTitle, makeId, parsePack, typeInfo } from '../types';
import type { Drink, DrinkType } from '../types';
import { success } from '../haptics';
import { diamondText } from '../components/Asco';
import { MARK_MS, RepeatMark } from '../components/RepeatMark';
import { SAVED_MS, SaveButton } from '../components/SaveButton';
import { ms } from '../motion';
import { SHEET_MOVE } from '../webMotion';

interface Form {
  brand: string;
  product: string;
  variety: string;
  region: string;
  mixer: string;
  format: string;
  ml: string;
  abv: string;
  barcode: string;
  place: string;
  notes: string;
  date: string;
  rating?: number;
}

function formFrom(d: Drink | null, p?: Prefill, formatLabel?: string): Form {
  if (!d && p) {
    return {
      brand: p.brand ?? '', product: p.product ?? '', variety: p.variety ?? '', region: '', mixer: '', format: formatLabel ?? '',
      ml: p.ml === undefined ? '' : String(p.ml), abv: p.abv === undefined ? '' : String(p.abv).replace('.', ','),
      barcode: p.barcode, place: '', notes: '', date: todayStr(),
    };
  }
  return {
    brand: d?.brand ?? '',
    product: d?.product ?? '',
    variety: d?.variety ?? '',
    region: d?.region ?? '',
    mixer: d?.mixer ?? '',
    format: d?.format ?? '',
    ml: d?.ml === undefined ? '' : String(d.ml),
    abv: d?.abv === undefined ? '' : String(d.abv).replace('.', ','),
    barcode: d?.barcode ?? '',
    place: d?.place ?? '',
    notes: d?.notes ?? '',
    date: d?.date ?? todayStr(),
    rating: d?.rating,
  };
}

const PACKAGED: DrinkType[] = ['cerveza', 'vino', 'chupito', 'licor', 'sidra', 'otros'];

/** Datos que trae el escáner del acceso directo: la ficha se abre ya rellena y clasificada. */
export interface Prefill {
  brand?: string;
  product?: string;
  variety?: string;
  abv?: number;
  ml?: number;
  /** Envase: lata (true) o botella (false), si se sabe. */
  can?: boolean;
  barcode: string;
  note: string;
}

const SEARCH_HINT: Record<DrinkType, string> = {
  cerveza: 'Busca una marca: Mahou, Estrella…',
  vino: 'Busca una bodega o denominación',
  chupito: 'Busca un licor: Jäger, tequila…',
  cubata: 'Busca el licor base: Barceló, Beefeater…',
  coctel: 'Busca un cóctel: Mojito, Spritz…',
  licor: 'Busca una marca: Licor 43, Baileys…',
  sidra: 'Busca una sidra: El Gaitero, Trabanco…',
  otros: 'Busca por nombre',
};

/** Fase 2: los campos de cada tipo de bebida. Todo es opcional; el catálogo y el código de barras rellenan por ti. */
export default function AddSheet({
  type,
  editing: editingNow,
  prefill: prefillNow,
  lastOfType,
  history,
  onChangeType,
  onClose,
  onSave,
  onRepeatLast,
}: {
  type: DrinkType | null;
  editing: Drink | null;
  prefill?: Prefill;
  /** Última bebida de la categoría abierta (no de las últimas bebidas en general). */
  lastOfType?: Drink;
  /** Todas las bebidas, para aprender tus marcas y mezclas más repetidas. */
  history: Drink[];
  onChangeType: (t: DrinkType) => void;
  onClose: () => void;
  onSave: (d: Drink) => void;
  onRepeatLast: (d: Drink) => void;
}) {
  const open = type !== null;
  // Mientras la hoja se cierra se sigue viendo exactamente lo que había (tipo, ficha y tamaño). Antes volvía al menú
  // rápido al empezar a cerrarse, y la tarjeta se iba en dos pasos: encoger y bajar.
  const shown = useRef<{ type: DrinkType; editing: Drink | null; prefill?: Prefill; expanded: boolean }>({ type: 'cerveza', editing: null, expanded: false });
  if (type) shown.current = { ...shown.current, type, editing: editingNow, prefill: prefillNow };
  const { type: t, editing, prefill } = shown.current;
  const color = TINTS[t].main;
  const info = typeInfo(t);
  const { c } = useTheme();
  const height = useAppHeight();
  const kbBox = useKeyboardBox();
  const typing = useTyping();
  const kb = kbBox.kb;
  // Tarjeta quieta mientras se cierra, aunque el teclado baje a la vez.
  const size = useRef(0);
  if (open || !size.current) size.current = kb ? (Platform.OS === 'web' ? kbBox.height : height - kb) - 8 : height * 0.94;
  const visibleH = size.current;
  const wasKb = useRef(false);
  if (open) wasKb.current = kb > 0;
  const wasTyping = useRef(false);
  if (open) wasTyping.current = typing;
  const ins = useInsetsHook();

  // La hoja se vuelve a montar con la clave, así cada apertura empieza con el formulario correcto.
  // Con datos del escáner el formulario se conserva al cambiar de categoría; si no, cada tipo empieza limpio.
  const [session, setSession] = useState(0);
  const key = `${session}:${prefill ? prefill.barcode : t}:${editing?.id ?? 'new'}`;
  // Dos pasos: al elegir una categoría sale lo rápido a media pantalla; deslizando hacia arriba, el formulario completo.
  // Editar una bebida o venir del escáner abre directamente el formulario completo.
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  // Cada vez que se abre la hoja empieza en el paso rápido (antes recordaba que ya se había ampliado).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setExpandedKey(null);
      setSession((n) => n + 1);
    }
  }
  const expanded = !!editing || !!prefill || expandedKey === key;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      onExpand={expanded ? undefined : () => setExpandedKey(key)}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: color + '30', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={t} size={26} color={color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', fontFamily: titleFont }}>{editing ? `Editar ${info.label.toLowerCase()}` : info.label}</Text>
            <Text style={{ color: c.textSecondary, fontSize: 14 }}>{expanded ? 'Todo es opcional' : 'Lo rápido primero'}</Text>
          </View>
        </View>
      }
    >
      <FormBody key={key} type={t} editing={editing} prefill={prefill} expanded={expanded} onExpand={() => setExpandedKey(key)} onCollapse={() => setExpandedKey(null)} last={lastOfType} history={history} onRepeatLast={onRepeatLast} onChangeType={onChangeType} color={color} maxHeight={Math.max(180, wasKb.current ? visibleH - 83 - 60 : visibleH - 101 - 112 - (Platform.OS === 'web' ? 34 : ins.bottom))} keyboard={wasKb.current} typing={wasTyping.current} onSave={onSave} />
    </Sheet>
  );
}

// Fecha en formato español (DD/MM/AAAA). Por dentro se guarda siempre como AAAA-MM-DD.
const dateShown = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m && isValidDate(iso) ? `${m[3]}/${m[2]}/${m[1]}` : iso;
};
const dateFromText = (t: string) => {
  const m = /^\s*(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})\s*$/.exec(t);
  if (!m) return t;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return isValidDate(iso) ? iso : t;
};

// Mezcla predilecta del cubata: aprende de lo que pides; si aún no hay historial, las tres de siempre.
const DEFAULT_COMBOS: { base: string; mixer: string }[] = [
  { base: 'Ron', mixer: 'Coca-Cola' },
  { base: 'Vodka', mixer: 'Fanta Limón' },
  { base: 'Ginebra', mixer: 'Tónica' },
];
const MIX_SHORT: Record<string, string> = { 'Coca-Cola': 'cola', 'Coca-Cola Zero': 'cola zero', Tónica: 'tónica', 'Fanta Naranja': 'naranja', 'Fanta Limón': 'limón', Sprite: 'sprite', '7UP': '7up', 'Kas Naranja': 'kas naranja', 'Kas Limón': 'kas limón', 'Red Bull': 'red bull', Monster: 'monster', 'Zumo de naranja': 'naranja', 'Zumo de piña': 'piña', Nestea: 'nestea', Soda: 'soda', 'Ginger ale': 'ginger ale', Limón: 'limón' };
const comboLabel = (base: string, mixer: string) => (base === 'Ginebra' && mixer === 'Tónica' ? 'Gin tonic' : `${base === 'Ginebra' ? 'Gin' : base} ${MIX_SHORT[mixer] ?? mixer.toLowerCase()}`);

function FormBody({
  type,
  editing,
  prefill,
  expanded,
  onExpand,
  onCollapse,
  last,
  history,
  onRepeatLast,
  onChangeType,
  color,
  maxHeight,
  keyboard,
  typing,
  onSave,
}: {
  type: DrinkType;
  editing: Drink | null;
  prefill?: Prefill;
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  last?: Drink;
  history: Drink[];
  onRepeatLast: (d: Drink) => void;
  onChangeType: (t: DrinkType) => void;
  color: string;
  maxHeight: number;
  /** Con el teclado abierto no hace falta dejar sitio a la barra de gestos. */
  keyboard?: boolean;
  /** Hay un campo enfocado (aunque no se haya detectado el teclado): se enseña «Listo». */
  typing?: boolean;
  onSave: (d: Drink) => void;
}) {
  const { c, isDark } = useTheme();
  const { pb } = useInsets();
  // Altura animada de la zona desplazable: al pasar de rápido a completo (y al revés) crece o se encoge sin saltos.
  const hAnim = useRef(new Animated.Value(0)).current;
  const [ready, setReady] = useState(false);
  const [quickH, setQuickH] = useState(0);
  // Alto del bloque de opciones sin la línea de UBE: si el menú rápido es más largo que 460, se corta justo debajo del último bloque (como en Vino), nunca a mitad de una fila.
  const [blockH, setBlockH] = useState(0);
  const quickTarget = quickH <= 460 || !blockH ? Math.min(quickH, 460) : Math.min(blockH, maxHeight);
  const target = expanded ? maxHeight : quickH ? Math.min(quickTarget, maxHeight) : 0;
  useEffect(() => {
    if (!target || Platform.OS === 'web') return;
    if (!ready) {
      hAnim.setValue(target);
      setReady(true);
      return;
    }
    Animated.timing(hAnim, { toValue: target, duration: ms(300), easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  const scrollRef = useRef<any>(null);
  fieldScroll.ref = scrollRef;
  useEffect(() => {
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  }, [expanded]);
  // Web: tamaño final de golpe; la hoja (Sheet) desliza de uno a otro sin recalcular alturas en cada fotograma.
  const scrollSize: any = Platform.OS === 'web' ? (target ? { height: target } : { maxHeight: Math.min(maxHeight, 460) }) : ready ? { height: hAnim } : { maxHeight: Math.min(maxHeight, 460) };
  const [f, setF] = useState<Form>(() => formFrom(editing, prefill, prefill?.ml !== undefined ? packagedFormat(type, prefill.ml, prefill.can) : undefined));
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [lookup, setLookup] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setError(null);
    setF((p) => ({ ...p, [k]: v }));
  };
  const formats = FORMATS[type];
  const suggestions = useMemo(() => {
    // Si buscas una marca por su nombre, sale su gama entera.
    const all = searchCatalog(type, search, 14, history);
    return all.slice(0, Math.max(6, all.filter((s) => normalize(s.fill.brand ?? '') === normalize(search)).length));
  }, [type, search, history]);
  // Búsqueda por nombre en internet (Open Food Facts): solo cuando la persona la pide.
  const [online, setOnline] = useState<{ q: string; state: 'loading' | 'error' | 'ok'; hits: Suggestion[] } | null>(null);
  useEffect(() => setOnline(null), [search]);
  async function runOnline() {
    const q = search.trim();
    setOnline({ q, state: 'loading', hits: [] });
    const r = await searchOnline(q, type);
    setOnline((cur) => (cur && cur.q === q ? (r.status === 'ok' ? { q, state: 'ok', hits: r.hits } : { q, state: 'error', hits: [] }) : cur));
  }
  const popular = useMemo(() => popularNames(type, 40, history), [type, history]);
  // El menú rápido siempre ocupa el mismo número de filas: 3 de marcas (4 en vino y cóctel) y 2 de mezclas.
  const sheetW = Math.min(useWinWidth(), MAX_WIDTH);
  const brandRows = type === 'vino' || type === 'coctel' ? 4 : 3;
  const quickBrands = useMemo(() => fitChips(popular, { width: sheetW - 62, rows: brandRows, charW: 7.4 }), [popular, sheetW, brandRows]);
  // Mezclas ordenadas por las que más pides tú; si no hay historial, las clásicas primero.
  const mixersQuick = useMemo(() => {
    const n = new Map<string, number>();
    for (const d of history) if (d.type === 'cubata' && d.mixer) n.set(d.mixer, (n.get(d.mixer) ?? 0) + 1);
    const mine = [...n.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]).filter((m) => MIXERS.includes(m));
    return fitChips([...new Set([...mine, ...MIXERS])], { width: sheetW - 70, rows: 2, charW: 7.4 });
  }, [history, sheetW]);

  function applyFill(fill: Fill, can?: boolean) {
    setF((p) => ({
      ...p,
      brand: fill.brand ?? p.brand,
      product: fill.product ?? p.product,
      variety: fill.variety ?? p.variety,
      region: fill.region ?? p.region,
      abv: fill.abv !== undefined ? String(fill.abv).replace('.', ',') : p.abv,
      ml: fill.ml !== undefined ? String(fill.ml) : p.ml,
      format: fill.ml !== undefined ? (packagedFormat(type, fill.ml, can) ?? '') : p.format,
    }));
    setSearch('');
  }

  async function doLookup(raw: string) {
    setBusy(true);
    setLookup(null);
    const r = await lookupBarcode(raw);
    setBusy(false);
    if (r.status === 'found') {
      if (r.soft) return setLookup({ ok: false, text: `${[r.brand, r.product].filter(Boolean).join(' ')}: ${ONLY_ALCOHOL}` });
      const serving = servingMl(type, r.ml);
      applyFill({ brand: r.brand, product: r.product, abv: r.abv, ml: serving.ml }, r.can);
      set('barcode', raw);
      setLookup({ ok: true, text: `Encontrado: ${[r.brand, r.product].filter(Boolean).join(' ')}. Revisa los datos antes de añadir.${serving.note}` });
    } else if (r.status === 'not-found') {
      setLookup({ ok: false, text: 'No tengo ese código. Rellena la ficha a mano; el código se guarda igualmente.' });
    } else {
      setLookup({ ok: false, text: 'No he podido consultar internet. Inténtalo de nuevo o rellena la ficha a mano.' });
    }
  }

  const draft = (): Drink | string => {
    if (!isValidDate(f.date)) return 'La fecha debe tener formato DD/MM/AAAA, por ejemplo 22/11/2026.';
    const abv = parseNumber(f.abv);
    const ml = parseMl(f.ml);
    const wrong = checkDrink({ type, brand: f.brand, product: f.product, variety: f.variety, abv, ml, date: f.date }, todayStr(), editing);
    if (wrong) return wrong;
    return {
      id: editing?.id ?? makeId(),
      createdAt: editing?.createdAt ?? Date.now(),
      type,
      brand: f.brand.trim(),
      variety: f.variety.trim(),
      product: f.product.trim() || undefined,
      region: f.region.trim() || undefined,
      mixer: type === 'cubata' ? f.mixer.trim() || undefined : undefined,
      format: matchingFormat(type, f.format, ml),
      ml,
      abv,
      barcode: f.barcode.trim() || undefined,
      rating: f.rating,
      place: f.place.trim() || undefined,
      notes: f.notes.trim() || undefined,
      date: f.date,
    };
  };

  const lastSave = useRef(0);
  const [saved, setSaved] = useState(false);
  const [repeated, setRepeated] = useState(0);
  const pendingSave = useRef<(() => void) | null>(null);
  useEffect(() => () => pendingSave.current?.(), []);
  const later = (save: () => void, wait: number) => {
    pendingSave.current = () => {
      pendingSave.current = null;
      save();
    };
    setTimeout(() => pendingSave.current?.(), wait);
  };
  function submit() {
    const d = draft();
    if (typeof d === 'string') {
      setError(d);
      return;
    }
    // Un doble toque rápido no debe guardar la bebida dos veces.
    const now = Date.now();
    if (now - lastSave.current < 1500) return;
    lastSave.current = now;
    success();
    // Primero se ve la marca en el botón; luego se guarda y la ficha baja. Si la ficha se va antes, se guarda en ese momento.
    setSaved(true);
    later(() => onSave(d), SAVED_MS);
  }

  const preview = (() => {
    const d = draft();
    if (typeof d === 'string') return null;
    const m = drinkMetrics(d);
    return `≈ ${m.ube.toFixed(1).replace('.', ',')} UBE · ${Math.round(m.kcal)} kcal${m.estimated ? ' (estimado con valores típicos)' : ''}`;
  })();

  const pickFormat = (label: string) => {
    const opt = formats.find((x) => x.label === label);
    setF((p) => ({ ...p, format: label, ml: opt ? String(opt.ml) : p.ml, variety:
      type !== 'licor' ? p.variety
      : label === 'Carajillo' ? p.variety || 'Carajillo'
      : p.format === 'Carajillo' && p.variety === 'Carajillo' ? (p.brand && searchCatalog(type, p.brand)[0]?.fill.variety) || '' // deja de ser un carajillo
      : p.variety }));
  };
  const fmtChips =
    type === 'cerveza' ? (
      <>
        <ChipsRow small label="Formato · grifo" options={formats.filter((x) => x.group === 'grifo').map((x) => x.label)} value={f.format} color={color} onChange={pickFormat} />
        <ChipsRow small label="Formato · botella o lata" options={formats.filter((x) => x.group === 'botella' && (expanded || x.label !== 'Litrona')).map((x) => x.label).concat(parsePack(f.format) ? [f.format] : [])} value={f.format} color={color} onChange={pickFormat} />
      </>
    ) : (
      <ChipsRow
        small
        label={type === 'cubata' ? 'Cantidad de licor' : type === 'coctel' ? 'Tamaño' : 'Formato'}
        options={formats.map((x) => x.label)}
        value={f.format}
        color={color}
        onChange={pickFormat}
      />
    );
  // Carajillo: hay que poder decir de qué es.
  const coffee = type === 'licor' && [f.format, f.variety].includes('Carajillo');
  const coffeeBases = useMemo(() => fitChips(carajilloBases(history), { width: sheetW - 70, rows: 3, charW: 7.4 }), [history, sheetW]);
  const pickCoffee = (b: string) => {
    setError(null);
    setF((p) => ({ ...p, brand: b, product: '', variety: 'Carajillo', format: 'Carajillo', ml: p.format === 'Carajillo' && p.ml ? p.ml : '40' }));
  };
  const coffeeChips = <ChipsRow small label="Carajillo de…" options={coffeeBases} value={coffeeBases.find((b) => normalize(b) === normalize(f.brand)) ?? ''} color={color} onChange={pickCoffee} />;
  const varietyChips = VARIETY_CHIPS[type].length ? (
    <ChipsRow
      small
      label={type === 'cerveza' ? 'Estilo' : type === 'vino' || type === 'sidra' ? 'Tipo' : type === 'cubata' ? 'Licor base' : 'Categoría'}
      options={VARIETY_CHIPS[type]}
      value={f.variety}
      color={color}
      onChange={(v) => {
        set('variety', v);
        // «Sin alcohol» no puede arrastrar la graduación de la marca con alcohol.
        if (v === 'Sin alcohol') setF((p) => ((parseNumber(p.abv) ?? 0) > 1 ? { ...p, abv: '' } : p));
      }}
    />
  ) : null;
  const abvRow = <FieldRow label="Graduación %" value={f.abv} onChangeText={(v) => set('abv', v)} keyboardType="decimal-pad" placeholder="Típica si lo dejas vacío" />;

  // Licor ⇄ Chupito y Vino ⇄ Sidra comparten tarjeta en Añadir: este selector cambia de uno a otro sin cerrar la hoja.
  const pair = TYPE_PAIRS[type];
  const pairRow =
    pair && !editing && !prefill ? (
      <View style={{ marginBottom: 12 }}>
        <Segmented options={pair.map((k) => ({ key: k, label: typeInfo(k).label }))} value={type} onChange={(k) => onChangeType(k as DrinkType)} />
      </View>
    ) : null;

  const footer = (showToggle: 'more' | 'less' | null) => (
    <View id={SHEET_FOOTER} style={{ backgroundColor: Platform.OS === 'web' ? c.sheet : undefined, paddingHorizontal: 16, paddingTop: keyboard ? 4 : 8, paddingBottom: (keyboard ? 8 : pb(-4)) as any, gap: 8 }}>
      {/* Mientras los botones bajan a su sitio, que no asome la lista por debajo de ellos. */}
      {Platform.OS === 'web' ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '100%', height: 1000, backgroundColor: c.sheet }} /> : null}
      {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: c.danger, fontSize: 14, lineHeight: 19, fontWeight: '600', marginHorizontal: 6 }}>{error}</Text> : null}
      {keyboard || typing ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={dismissKeyboard}
            accessibilityRole="button"
            accessibilityLabel="Esconder el teclado"
            style={{ paddingHorizontal: 20, height: 44, borderRadius: 22, backgroundColor: color + '22', borderWidth: 1, borderColor: color + '55', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>Listo</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <SaveButton height={44} label={editing ? 'Guardar cambios' : `Añadir ${typeInfo(type).label.toLowerCase()}`} done={editing ? 'Guardado' : 'Añadida'} saved={saved} haptic={preview !== null} color={color} onPress={submit} />
          </View>
        </View>
      ) : (
        <SaveButton label={editing ? 'Guardar cambios' : `Añadir ${typeInfo(type).label.toLowerCase()}`} done={editing ? 'Guardado' : 'Añadida'} saved={saved} haptic={preview !== null} color={color} onPress={submit} />
      )}
      {showToggle && !keyboard && !typing ? (
        <Pressable
          onPress={showToggle === 'more' ? onExpand : onCollapse}
          accessibilityRole="button"
          accessibilityLabel={showToggle === 'more' ? 'Más detalles' : 'Menos detalles'}
          style={{ height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.glassBorder, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}
        >
          <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{showToggle === 'more' ? 'Más detalles' : 'Menos detalles'}</Text>
          <Text style={{ color, fontSize: 18, fontWeight: '800' }}>{showToggle === 'more' ? '↑' : '↓'}</Text>
        </Pressable>      ) : null}
    </View>
  );

  // --- Cubata, menú rápido: mezcla predilecta + «haz tu mezcla» ---
  const baseNow = CUBATA_BASES.find((b) => [f.variety, f.brand].some((x) => x.trim() && normalize(x) === normalize(b)));
  const combos = useMemo(() => {
    const n = new Map<string, { base: string; mixer: string; n: number }>();
    for (const d of history) {
      if (d.type !== 'cubata' || !d.mixer || d.mixer.startsWith('Sin mezcla')) continue;
      const base = CUBATA_BASES.find((b) => [d.variety, d.brand].some((x) => x && normalize(x) === normalize(b)));
      if (!base) continue;
      const k = `${base}|${d.mixer}`;
      const e = n.get(k) ?? { base, mixer: d.mixer, n: 0 };
      e.n += 1;
      n.set(k, e);
    }
    const mine = [...n.values()].sort((a, b) => b.n - a.n).map(({ base, mixer }) => ({ base, mixer }));
    const all = [...mine, ...DEFAULT_COMBOS].filter((c1, i, arr) => arr.findIndex((c2) => c2.base === c1.base && c2.mixer === c1.mixer) === i);
    const labels = all.slice(0, 3).map((c1) => comboLabel(c1.base, c1.mixer));
    const keep = fitChips(labels, { width: sheetW - 62, rows: 1, charW: 7.4 });
    return all.slice(0, keep.length);
  }, [history, sheetW]);
  const baseChips = useMemo(() => {
    const n = new Map<string, number>();
    for (const d of history) {
      if (d.type !== 'cubata') continue;
      const b = CUBATA_BASES.find((x) => [d.variety, d.brand].some((y) => y && normalize(y) === normalize(x)));
      if (b) n.set(b, (n.get(b) ?? 0) + 1);
    }
    const mine = [...n.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
    return [...new Set([...mine, 'Whisky', 'Ginebra', 'Ron', 'Vodka', ...CUBATA_BASES])].slice(0, 4);
  }, [history]);
  const baseBrands = useMemo(() => (baseNow ? fitChips(brandsOfBase(baseNow, 12, history), { width: sheetW - 70, rows: 1, charW: 7.4 }) : []), [baseNow, history, sheetW]);
  const pickBase = (b: string) => setF((p) => (baseNow === b ? { ...p, brand: '', product: '', variety: '' } : { ...p, brand: b, product: '', variety: b }));

  // Todo lo que decide qué se ve en la lista. El teclado no está: al abrirse solo cambian el alto y los botones.
  const seen = [type, editing, prefill, expanded, last, history, onRepeatLast, onChangeType, color, c, f, search, online, busy, lookup, quickBrands, mixersQuick, combos, baseChips, baseBrands, repeated];

  if (!expanded) {
    // Cóctel: lo que se pide es la receta (con ella se conoce el tamaño); en el resto, primero el formato.
    const isCoctel = type === 'coctel';
    const brandLine = isCoctel ? f.variety : [...new Set([f.brand, f.product || f.variety])].filter(Boolean).join(' · ');
    const brandGroup = (
      <Group
        header={brandLine ? `${isCoctel ? 'Cóctel' : 'Marca'}: ${brandLine}` : isCoctel ? 'Elige tu cóctel' : 'Marca rápida'}
        headerRight={type === 'cerveza' && !brandLine ? <Text style={{ color: diamondText(isDark), fontSize: 12.5, fontWeight: '700' }}>👑 Ámbar: top 1 inamovible</Text> : undefined}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12 }}>
          {quickBrands.map((p) => {
            const active = isCoctel ? !!f.variety.trim() && normalize(f.variety) === normalize(p) : [f.brand, f.product].some((x) => x.trim() && normalize(x) === normalize(p));
            return (
              <Chip
                key={p}
                grow
                small
                label={p}
                color={color}
                active={active}
                onPress={() => {
                  if (active) {
                    // Volver a pulsar la elegida la quita.
                    setF((cur) => ({ ...cur, brand: '', product: '', variety: '' }));
                    return;
                  }
                  const hit = searchCatalog(type, p)[0];
                  if (hit) applyFill(hit.fill);
                  else set(isCoctel ? 'variety' : 'brand', p);
                }}
              />
            );
          })}
        </View>
      </Group>
    );
    return (
      <>
        <Animated.ScrollView
          ref={scrollRef}
          style={scrollSize}
          onContentSizeChange={(_, h) => setQuickH(Math.round(h))}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
          onScrollBeginDrag={Platform.OS === 'web' ? dismissOnDrag : undefined}
          showsVerticalScrollIndicator={false}
        >
          <Frozen deps={seen}>{() => <TapAway><FadeIn>
            <View onLayout={(e) => setBlockH(Math.round(e.nativeEvent.layout.y + e.nativeEvent.layout.height) + 5)}>
            {pairRow}
            {last ? (
              <Group>
                <Row
                  title="Repetir último"
                  titleNote="info completa"
                  // En un cubata basta con el nombre de siempre, que ya lleva alcohol y mezcla.
                  subtitle={type === 'cubata' ? drinkTitle(last) : [drinkTitle(last), ...drinkMeta(last).slice(0, 2)].join('\u00a0· ')}
                  subtitleFirst
                  right={<RepeatMark color={color} n={repeated} />}
                  haptic
                  onPress={() => {
                    const now = Date.now();
                    if (now - lastSave.current < 1500) return;
                    lastSave.current = now;
                    success();
                    setRepeated((n) => n + 1);
                    // Se ve la marca y luego se cierra. Además, si la fila desapareciera ya, el iPhone no daría el golpecito.
                    later(() => onRepeatLast(last), MARK_MS);
                  }}
                />
              </Group>
            ) : null}
            {isCoctel && brandGroup}
            {type !== 'chupito' && <Group>{fmtChips}</Group>}
            {type === 'cubata' && (
              <>
                <Group header="Mezcla predilecta" headerRight={<Text style={{ color, fontSize: 12.5, fontWeight: '700' }}>Aprende de lo que pides</Text>}>
                  <View style={{ flexDirection: 'row', gap: 6, padding: 12 }}>
                    {combos.map((cb) => (
                      <Chip
                        key={cb.base + cb.mixer}
                        grow
                        small
                        label={comboLabel(cb.base, cb.mixer)}
                        color={color}
                        active={baseNow === cb.base && f.mixer === cb.mixer}
                        onPress={() => setF((p) => (baseNow === cb.base && p.mixer === cb.mixer ? { ...p, brand: '', product: '', variety: '', mixer: '' } : { ...p, brand: baseNow === cb.base && p.brand ? p.brand : cb.base, product: baseNow === cb.base ? p.product : '', variety: cb.base, mixer: cb.mixer }))}
                      />
                    ))}
                  </View>
                </Group>
                <Group header="Haz tu mezcla">
                  <ChipsRow small label="Licor" options={baseChips} value={baseNow ?? ''} color={color} onChange={pickBase} />
                  <ChipsRow small label="Refresco" options={mixersQuick} value={f.mixer} color={color} onChange={(v) => set('mixer', v)} />
                  {baseBrands.length > 0 ? (
                    <ChipsRow small label={`Marca de ${baseNow?.toLowerCase()}`} options={baseBrands} value={[f.brand, f.product].find((x) => baseBrands.some((b) => normalize(b) === normalize(x))) ?? ''} color={color} onChange={(v) => setF((p) => (normalize(p.brand) === normalize(v) ? { ...p, brand: baseNow ?? '', product: '' } : { ...p, brand: v, product: '', variety: baseNow ?? p.variety }))} />
                  ) : null}
                </Group>
              </>
            )}
            {coffee ? <Group>{coffeeChips}</Group> : !isCoctel && type !== 'cubata' && brandGroup}
            </View>
            {preview ? <Text style={{ color: c.textSecondary, fontSize: 14, marginHorizontal: 6 }}>{preview}</Text> : null}
          </FadeIn></TapAway>}</Frozen>
        </Animated.ScrollView>
        {footer('more')}
      </>
    );
  }

  return (
    <>
      <Animated.ScrollView onContentSizeChange={late} ref={scrollRef} style={scrollSize} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 }} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} onScrollBeginDrag={Platform.OS === 'web' ? dismissOnDrag : undefined} showsVerticalScrollIndicator={false}>
        <Frozen deps={seen}>{() => <TapAway><FadeIn>
        {pairRow}
        {prefill && !editing ? (
          <Group header="Categoría" footer={prefill.note}>
            <ChipsRow
              small
              label="Es…"
              options={DRINK_TYPES.map((x) => x.label)}
              value={typeInfo(type).label}
              color={color}
              onChange={(label) => {
                const next = DRINK_TYPES.find((x) => x.label === label);
                if (next && next.key !== type) {
                  setF((p) => {
                    const ml = servingMl(next.key, parseMl(p.ml)).ml;
                    return { ...p, ml: ml === undefined || Number.isNaN(ml) ? p.ml : String(ml), format: packagedFormat(next.key, ml, prefill.can) ?? '' };
                  });
                  onChangeType(next.key);
                }
              }}
            />
          </Group>
        ) : null}

        {/* Catálogo: autocompleta la ficha */}
        <SearchBar value={search} onChangeText={setSearch} placeholder={SEARCH_HINT[type]} />
        <View style={{ marginTop: 10, marginBottom: 18 }}>
          {search.trim() ? (
            <Group>
              {suggestions.map((s) => (
                <Row key={s.key} icon={type} iconColor={color} title={s.title} subtitle={s.subtitle} onPress={() => applyFill(s.fill)} />
              ))}
              {online?.state === 'ok'
                ? online.hits.map((s) => <Row key={s.key} icon={type} iconColor={color} title={s.title} subtitle={s.subtitle ? `${s.subtitle} · de internet` : 'de internet'} onPress={() => applyFill(s.fill)} />)
                : null}
              {canSearchOnline(type) && search.trim().length >= 3 && online?.state !== 'ok' ? (
                <Row
                  icon="search"
                  iconColor={color}
                  title={online?.state === 'loading' ? 'Buscando en internet…' : online?.state === 'error' ? 'No hay conexión. Toca para reintentar' : `Buscar «${search.trim()}» en internet`}
                  subtitle={online?.state === 'loading' ? undefined : suggestions.length ? 'Si no es lo que buscas' : 'No está en el catálogo'}
                  onPress={online?.state === 'loading' ? undefined : runOnline}
                />
              ) : null}
              {online?.state === 'ok' && online.hits.length === 0 ? <Row icon="search" iconColor={color} title="Sin resultados en internet" subtitle="Puedes usar lo que has escrito" /> : null}
              <Row icon="plus" iconColor={color} title={`Usar «${search.trim()}»`} subtitle={suggestions.length ? 'Tal cual, sin catálogo' : 'Se guarda tal cual y la próxima vez saldrá como sugerencia'} onPress={() => applyFill({ brand: search.trim() })} />
            </Group>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {popular.slice(0, 16).map((p) => (
                <Chip key={p} grow small label={p} color={color} onPress={() => setSearch(p)} />
              ))}
            </View>
          )}
        </View>

        <Group header="Bebida">
          {type === 'cerveza' && fmtChips}
          {type === 'cerveza' && <FieldRow label="Cantidad ml" value={f.ml} onChangeText={(v) => set('ml', v)} keyboardType="number-pad" placeholder="Opcional" />}
          {type === 'cerveza' && <FieldRow label="Marca" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="Mahou, Estrella Galicia…" />}
          {type === 'vino' && <FieldRow label="Bodega" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="Marqués de Cáceres…" />}
          {type === 'chupito' && <FieldRow label="Licor" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="Jägermeister, Cuervo…" />}
          {type === 'sidra' && <FieldRow label="Marca" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="El Gaitero, Trabanco…" />}
          {type === 'otros' && <FieldRow label="Marca" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="Marca o nombre" />}
          {type === 'otros' && <FieldRow label="Categoría" value={f.variety} onChangeText={(v) => set('variety', v)} placeholder="Sake, hidromiel, seltzer…" />}
          {coffee && coffeeChips}
          {type === 'licor' && <FieldRow label="Marca" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="Licor 43, Baileys…" />}
          {type === 'cubata' && varietyChips}
          {type === 'cubata' && <FieldRow label="Marca" value={f.brand} onChangeText={(v) => set('brand', v)} placeholder="Barceló, Beefeater…" />}
          {type === 'coctel' && <FieldRow label="Cóctel" value={f.variety} onChangeText={(v) => set('variety', v)} placeholder="Mojito, Aperol Spritz…" />}
          {type !== 'coctel' && <FieldRow label={type === 'vino' ? 'Vino' : 'Referencia'} value={f.product} onChangeText={(v) => set('product', v)} placeholder={type === 'vino' ? 'Crianza, Reserva…' : 'Cinco Estrellas, Añejo…'} />}
          {type !== 'cubata' && type !== 'coctel' && type !== 'otros' && varietyChips}
          {type === 'vino' && <FieldRow label="Denominación" value={f.region} onChangeText={(v) => set('region', v)} placeholder="Rioja, Rueda…" />}
          {type === 'cubata' && (
            <ChipsRow small label="Mezcla" options={MIXERS} value={f.mixer} color={color} onChange={(v) => set('mixer', v)} />
          )}
          {type !== 'chupito' && type !== 'cerveza' && fmtChips}
          {type !== 'chupito' && type !== 'cerveza' && <FieldRow label="Cantidad ml" value={f.ml} onChangeText={(v) => set('ml', v)} keyboardType="number-pad" placeholder={type === 'cubata' ? 'Licor servido' : 'Opcional'} />}
          {abvRow}
        </Group>

        <Later>
        {PACKAGED.includes(type) && (
          <Group header="Código de barras" footer="Sirve sobre todo para latas, tercios y botellas de supermercado. Busca el producto por su código de barras.">
            <FieldRow label="Código" value={f.barcode} onChangeText={(v) => set('barcode', v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="8410..." />
            <Row icon="search" iconColor={color} title={busy ? 'Buscando…' : 'Buscar este código'} onPress={() => (f.barcode.length >= 8 && !busy ? void doLookup(f.barcode) : setLookup({ ok: false, text: 'Escribe un código de al menos 8 cifras.' }))} />
            {canScan && <Row icon="scan" iconColor={color} title="Escanear con la cámara" onPress={() => setScanOpen(true)} />}
            {lookup && <Row icon={lookup.ok ? 'check' : 'info'} iconColor={lookup.ok ? c.ok : c.textSecondary} title={lookup.text} />}
          </Group>
        )}

        <Group header="Cuándo y dónde">
          <ChipsRow
            small
            label="Fecha rápida"
            options={['Hoy', 'Ayer']}
            value={f.date === todayStr() ? 'Hoy' : f.date === yesterdayStr() ? 'Ayer' : ''}
            color={color}
            onChange={(v) => set('date', v === 'Ayer' ? yesterdayStr() : todayStr())}
          />
          <FieldRow label="Fecha" value={dateShown(f.date)} onChangeText={(v) => set('date', dateFromText(v))} autoCapitalize="none" keyboardType="numbers-and-punctuation" placeholder="DD/MM/AAAA" />
          <FieldRow label="Lugar" value={f.place} onChangeText={(v) => set('place', v)} placeholder="Bar, casa de Marta…" />
        </Group>

        <Group header="Tu opinión">
          <View style={{ padding: 16 }}>
            <Stars value={f.rating} onChange={(v) => set('rating', v)} />
          </View>
          <TextArea value={f.notes} onChangeText={(v) => set('notes', v)} placeholder="Tu valoración, notas de cata, con quién, ocasión…" />
        </Group>

        {preview ? <Text style={{ color: c.textSecondary, fontSize: 14, marginHorizontal: 6, marginBottom: 6 }}>{preview}. Cálculo orientativo, no médico.</Text> : null}
        </Later>
        </FadeIn></TapAway>}</Frozen>
      </Animated.ScrollView>
      {footer(!editing && !prefill ? 'less' : null)}
      <Scanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onDetected={(code) => {
          setScanOpen(false);
          const clean = code.replace(/\D/g, '');
          set('barcode', clean);
          void doLookup(clean);
        }}
      />
    </>
  );
}

/** Al desplegar la ficha, la medida del menú rápido puede llegar tarde: aquí se recoge y se ignora (en la web, sin esto daba error). */
const late = () => {};

/** No vuelve a dibujar lo de dentro mientras `deps` no cambie (por ejemplo, cuando solo sale el teclado). */
function Frozen({ deps, children }: { deps: unknown[]; children: () => React.ReactElement }) {
  return useMemo(children, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Web: lo que queda por debajo de la pantalla se monta cuando la hoja ya ha llegado a su sitio, para no frenarla. */
function Later({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (on) return;
    const t = setTimeout(() => setOn(true), SHEET_MOVE + 100);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return on ? <>{children}</> : null;
}

/** Aparece con un fundido suave al cambiar de paso en la hoja. */
/** Tocar en un hueco del formulario esconde el teclado (los chips y campos siguen funcionando). */
function TapAway({ children }: { children: React.ReactNode }) {
  if (Platform.OS === 'web') {
    // En la web, un Pressable envolvente le quita el foco al campo recién tocado: se mira el toque a mano.
    return (
      <View
        onTouchEnd={(e: any) => {
          const t = e?.target;
          if (!t?.closest?.('input, textarea, [contenteditable], [role="button"], button, a')) dismissKeyboard();
        }}
      >
        {children}
      </View>
    );
  }
  return (
    <Pressable onPress={dismissKeyboard} accessible={false} focusable={false}>
      {children}
    </Pressable>
  );
}

function FadeIn({ children }: { children: React.ReactNode }) {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (Platform.OS !== 'web') Animated.timing(o, { toValue: 1, duration: ms(220), useNativeDriver: true }).start();
  }, [o]);
  if (Platform.OS === 'web') return <View style={{ animationKeyframes: [{ from: { opacity: 0 }, to: { opacity: 1 } }], animationDuration: `${ms(200)}ms`, animationTimingFunction: 'ease-out' } as any}>{children}</View>;
  return <Animated.View style={{ opacity: o }}>{children}</Animated.View>;
}
