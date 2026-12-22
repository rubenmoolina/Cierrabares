import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { GradientLayer } from './Glass';
import { Icon } from './Icon';
import { RankBadge } from './Asco';
import { Rise, EnterContext } from './Rise';
import { Sheet } from './Sheet';
import { Button } from './ui';
import { NEUTRAL_TINT, kindTint, roundedFont, titleFont, useTheme } from '../theme';
import { useInsets } from '../insets';
import { kindLabel } from '../types';
import type { DrinkType, StatKind } from '../types';
import { ms } from '../motion';
import { equivalence, litresLabel } from '../equivalences';

/** Lo necesario para pintar la tarjeta y las historias de un resumen. */
export interface ShareData {
  /** "semana", "mes", "año"… para el título: «Cierrabares, este es tu mes» (semana: «esta es tu semana»). */
  noun: string;
  /** Periodo concreto: «7 – 13 dic 2026», «Noviembre 2026». */
  period: string;
  total: number;
  /** Volumen total en ml (para los litros del informe). */
  ml?: number;
  ube: number;
  kcal: number;
  top: { name: string; count: number; type?: DrinkType }[];
  star?: { name: string; count: number; type?: DrinkType };
  busiest?: { label: string; count: number };
  byType: { type: StatKind; count: number }[];
  /** Ascómetro del periodo (si está activado). */
  /** Rango de toda la vida (Ascómetro). */
  rank?: { title: string; icon: string };
  asco?: { points: number; worst?: string; cards: { name: string; pts: number; line: string }[] };
}

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
const col = (t?: StatKind) => (t ? kindTint(t).main : NEUTRAL_TINT.main);
const heroTint = (d: ShareData) => (d.byType[0] ? { main: NEUTRAL_TINT.main, alt: kindTint(d.byType[0].type).main } : NEUTRAL_TINT);

/**
 * Tarjeta vertical (9:16) pensada para historias. Siempre oscura para que se vea igual en todas partes.
 * Lo importante arriba (total y reparto); abajo solo lo imprescindible, con holgura por si el texto ocupa más al exportar.
 * `flat`: sin esquinas redondeadas, para la imagen exportada (así el fondo oscuro cubre todo el lienzo).
 */
/** Reduce un número gigante según sus cifras para que quepa en el ancho de la diapositiva. */
const big = (base: number, n: number | string) => { const d = String(n).length; return base * (d <= 2 ? 1 : d === 3 ? 0.8 : d === 4 ? 0.62 : 0.5); };

/** Tamaño para que la palabra más larga quepa en una línea del recap («Jägermeister»). */
const word = (base: number, t: string) => Math.min(base, Math.floor(530 / Math.max(...t.split(' ').map((w) => w.length))));

export function ShareCard({ data, width = 240, flat }: { data: ShareData; width?: number; flat?: boolean }) {
  const s = width / 270;
  const hero = col(data.byType[0]?.type);
  const sum = Math.max(1, data.byType.reduce((a, t) => a + t.count, 0));
  const GOLD = '#F5B83D';
  const a = data.asco;
  const label = (t: string) => ({ cerveza: 'Cerveza', vino: 'Vino', chupito: 'Chupito', cubata: 'Cubata', coctel: 'Cóctel', licor: 'Licor', carajillo: 'Carajillo', sidra: 'Sidra', otros: 'Otros' } as Record<string, string>)[t] ?? t;

  // Ajuste automático: la tarjeta mide sus tres bloques y, si no caben en la altura, pasa al siguiente nivel de compactación
  // (como mucho 5). Así nada se corta con ninguna combinación de textos ni con otra tipografía del móvil.
  //  0 normal · 1 nombres a una línea · 2 número y textos más pequeños · 3 sin leyenda ni frase del pie · 4 solo 3 bebidas · 5 sin la equivalencia
  const sig = useMemo(() => `${width}|${JSON.stringify(data)}`, [data, width]);
  const [st, setSt] = useState<{ sig: string; lvl: number }>({ sig: '', lvl: 0 });
  const lvl = st.sig === sig ? st.lvl : 0;
  const H = (width * 16) / 9;
  const inner = H - 36 * s; // alto sin los márgenes de arriba y abajo
  const refA = useRef<any>(null);
  const refB = useRef<any>(null);
  const refC = useRef<any>(null);
  // Tras cada nivel se vuelve a medir de forma explícita (un nivel que no cambia el tamaño no lanzaría ningún evento de layout).
  useEffect(() => {
    if (lvl >= 5) return;
    let dead = false;
    const t = setTimeout(() => {
      const hs: number[] = [];
      const grab = (r: React.RefObject<any>) => new Promise<void>((ok) => (r.current ? r.current.measure((_x: number, _y: number, _w: number, h: number) => { hs.push(h); ok(); }) : ok()));
      Promise.all([grab(refA), grab(refB), grab(refC)]).then(() => {
        if (dead || hs.length < 3) return;
        if (hs[0] + hs[1] + hs[2] + 22 * s > inner) setSt({ sig, lvl: lvl + 1 });
      });
    }, 40);
    return () => { dead = true; clearTimeout(t); };
  }, [lvl, sig, inner, s]);

  // Con más de 3 bebidas en la lista, todo se compacta para que quepa sin cortar nada.
  const rows = data.top.slice(0, lvl >= 4 ? 3 : 5);
  const compact = rows.length > 3 || lvl >= 1;
  const small = lvl >= 2;
  const eqText = data.ml && lvl < 5 ? equivalence(data.ml) : null;
  // Totales largos (4-5 cifras): el número se encoge para que «bebidas» no se salga de la tarjeta.
  const nd = String(data.total).length;
  const dig = nd <= 2 ? 1 : nd === 3 ? 0.88 : nd === 4 ? 0.7 : 0.58;
  const rankName = data.rank ? data.rank.title.split(',')[0] : '';
  return (
    <View style={{ width, height: H, borderRadius: flat ? 0 : 26 * s, overflow: 'hidden', backgroundColor: '#080A14', paddingHorizontal: 20 * s, paddingTop: 20 * s, paddingBottom: 16 * s, justifyContent: 'space-between' }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <GradientLayer tint={heroTint(data)} id="card" dark />
      </View>

      {/* Cabecera y total: el protagonista */}
      <View ref={refA} collapsable={false}>
        <Text style={{ color: hero, fontSize: 12.5 * s, fontWeight: '800', letterSpacing: 1.4 * s }}>CIERRABARES</Text>
        <Text style={{ color: '#fff', fontSize: 25 * s, fontWeight: '800', letterSpacing: -0.5 * s, lineHeight: 29 * s, marginTop: 3 * s, fontFamily: titleFont ?? roundedFont }}>Informe de daños</Text>
        <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 * s, fontWeight: '600', marginTop: 2 * s }}>{data.period}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 * s, marginTop: (small ? 6 : 10) * s }}>
          <Text style={{ color: '#fff', fontSize: (small ? 44 : compact ? 54 : 68) * s * dig, fontWeight: '800', letterSpacing: -3 * s * dig, fontFamily: titleFont ?? roundedFont, lineHeight: (small ? 48 : compact ? 58 : 72) * s * dig }}>{data.total}</Text>
          <Text style={{ color: hero, fontSize: 21 * s, fontWeight: '800' }}>{data.total === 1 ? 'bebida' : 'bebidas'}</Text>
        </View>
        <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 * s, fontWeight: '700', marginTop: 2 * s }}>{`${data.ml ? `${litresLabel(data.ml)} · ` : ''}${fmt(data.ube)} UBE · ${Math.round(data.kcal)} kcal`}</Text>
        {eqText ? <Text numberOfLines={2} style={{ color: hero, fontSize: (small ? 12 : 13.5) * s, fontWeight: '800', lineHeight: (small ? 15 : 17) * s, marginTop: (small ? 3 : 5) * s }}>{eqText}</Text> : null}
        <View style={{ flexDirection: 'row', height: (small ? 8 : 10) * s, borderRadius: 5 * s, overflow: 'hidden', gap: 2 * s, marginTop: (small ? 8 : 12) * s }}>
          {data.byType.map((t) => (
            <View key={t.type} style={{ flex: t.count / sum, backgroundColor: col(t.type) }} />
          ))}
        </View>
        {lvl < 3 ? (
          <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13 * s, fontWeight: '700', marginTop: 7 * s }}>
            {data.byType.slice(0, 3).map((t) => `${label(t.type)} ${t.count}`).join('  ·  ')}
          </Text>
        ) : null}
      </View>

      {/* Lo más pedido */}
      <View ref={refB} collapsable={false} style={{ gap: (compact ? 4 : 6) * s }}>
        {rows.map((t, k) => {
          const cc = col(t.type);
          return (
            <View key={`${k}-${t.name}`} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: cc + '2E', borderRadius: 12 * s, overflow: 'hidden', borderWidth: 1, borderColor: cc + '55', paddingVertical: (compact ? 3 : 5) * s }}>
              <View style={{ width: 4 * s, alignSelf: 'stretch', backgroundColor: cc }} />
              <Text numberOfLines={compact ? 1 : 2} style={{ flex: 1, color: '#fff', fontSize: (compact ? 12.5 : 13.5) * s, fontWeight: '700', paddingHorizontal: 10 * s }}>{t.name}</Text>
              <Text style={{ color: '#fff', fontSize: (compact ? 13.5 : 15) * s, fontWeight: '800', fontFamily: titleFont ?? roundedFont, paddingRight: 12 * s }}>{`×${t.count}`}</Text>
            </View>
          );
        })}
      </View>

      {/* Ascómetro: una sola línea de rango y chapas */}
      <View ref={refC} collapsable={false} style={{ marginTop: 8 * s }}>
        {a ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * s, backgroundColor: 'rgba(245,184,61,0.13)', borderColor: GOLD + '99', borderWidth: 1.2, borderRadius: 14 * s, paddingVertical: (compact ? 4 : 6) * s, paddingHorizontal: 8 * s }}>
            {data.rank ? <RankBadge icon={data.rank.icon} size={(compact ? 26 : 32) * s} /> : <Icon name="chapa" size={34 * s} color={GOLD} />}
            <View style={{ flex: 1 }}>
              <Text style={{ color: GOLD, fontSize: (compact ? 10.5 : 11.5) * s, fontWeight: '800', letterSpacing: 0.8 * s }}>ASCÓMETRO</Text>
              <Text numberOfLines={1} style={{ color: '#fff', fontSize: (compact ? 12.5 : 13.5) * s, fontWeight: '800', lineHeight: 15 * s }}>{rankName || 'Tus chapas'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: GOLD, fontSize: (compact ? 10.5 : 11.5) * s, fontWeight: '800', letterSpacing: 0.8 * s }}>CHAPAS</Text>
              <Text numberOfLines={1} style={{ color: '#fff', fontSize: (compact ? 12.5 : 13.5) * s, fontWeight: '800', lineHeight: 15 * s, fontFamily: titleFont ?? roundedFont }}>{a.points.toLocaleString('es-ES')}</Text>
            </View>
          </View>
        ) : null}
        {lvl < 3 ? <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.72)', fontSize: 11.5 * s, textAlign: 'center', marginTop: 7 * s }}>{a ? 'No bebas, porfi. Te lo dice tu abu 👵' : 'Cierrabares · tu diario de barra'}</Text> : null}
      </View>
    </View>
  );
}

async function shareImage(ref: React.RefObject<View | null>, name: string): Promise<'ok' | 'error'> {
  try {
    if (Platform.OS === 'web') {
      const uri = await captureRef(ref as any, { format: 'png', quality: 1, result: 'data-uri', width: 1080, height: 1920 });
      const blob = await (await fetch(uri)).blob();
      const file = new File([blob], `${name}.png`, { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData | { files: File[] }) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        try {
          await (nav as any).share({ files: [file] });
          return 'ok';
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') return 'ok';
        }
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return 'ok';
    }
    const uri = await captureRef(ref as any, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
    if (!(await Sharing.isAvailableAsync())) return 'error';
    await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Compartir resumen' });
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Hoja con la tarjeta, el botón de compartir imagen y el acceso al recap animado. */
export function ShareSheet({ open, data, onClose, onStory }: { open: boolean; data: ShareData | null; onClose: () => void; onStory: () => void }) {
  const { c } = useTheme();
  const ref = useRef<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [flat, setFlat] = useState(false);
  const { height: winH } = useWindowDimensions();
  // La tarjeta se ajusta a la altura disponible (hoja al 94 % menos cabecera, botones y márgenes).
  // Ancho múltiplo de 9: el alto (16/9) sale entero y la imagen exportada no deja una línea blanca abajo.
  const cardW = Math.floor(Math.max(153, Math.min(225, ((winH * 0.94 - 300) * 9) / 16)) / 9) * 9;
  useEffect(() => {
    if (open) setMsg(null);
  }, [open]);
  return (
    <Sheet
      open={open && !!data}
      onClose={onClose}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 10 }}>
          <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', flex: 1, fontFamily: titleFont ?? roundedFont }}>Compartir informe</Text>
        </View>
      }
    >
      {data ? (
        <View style={{ alignItems: 'center', paddingHorizontal: 16, paddingBottom: 18, gap: 14 }}>
          <View ref={ref} collapsable={false} style={flat ? { backgroundColor: '#080A14' } : undefined}>
            <ShareCard data={data} width={cardW} flat={flat} />
          </View>
          {msg ? <Text style={{ color: c.danger, fontSize: 14 }}>{msg}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
            <View style={{ flex: 1 }}>
              <Button
                label="Compartir"
                icon="share"
                onPress={async () => {
                  // Para exportar se quitan las esquinas redondeadas: el fondo oscuro cubre todo el lienzo.
                  setFlat(true);
                  await new Promise((r) => setTimeout(r, 120));
                  const r = await shareImage(ref, `cierrabares-${data.period.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '-')}`);
                  setFlat(false);
                  setMsg(r === 'error' ? 'No he podido generar la imagen en este dispositivo.' : null);
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Ver recap" kind="tinted" icon="play" onPress={onStory} />
            </View>
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

function CountUp({ to, style }: { to: number; style: any }) {
  const v = useRef(new Animated.Value(0)).current;
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = v.addListener(({ value }) => setN(Math.round(value)));
    Animated.timing(v, { toValue: to, duration: ms(1300), delay: 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Text style={style}>{n}</Text>;
}

const SLIDE_MS = 4200;

/** Recap a pantalla completa: historias que avanzan solas. Tocar salta, mantener pausa y la X cierra. */
export function StoryViewer({ open, data, onClose }: { open: boolean; data: ShareData | null; onClose: () => void }) {
  const [i, setI] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const hold = useRef<(on: boolean) => void>(() => {});

  const slides = useMemo(() => {
    if (!data) return [] as { tint: { main: string; alt: string }; node: React.ReactNode }[];
    const hero = col(data.byType[0]?.type);
    const white = '#fff';
    const out: { tint: { main: string; alt: string }; node: React.ReactNode }[] = [];

    out.push({
      tint: heroTint(data),
      node: (
        <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 36 }}>
          <View>
            <Rise index={0}><Text style={{ color: white, fontSize: 34, fontWeight: '800', letterSpacing: -1, lineHeight: 40, fontFamily: titleFont ?? roundedFont }}>Informe de daños</Text></Rise>
            <Rise index={1}><Text style={{ color: hero, fontSize: 22, fontWeight: '800', marginTop: 8, fontFamily: titleFont ?? roundedFont }}>{data.period}</Text></Rise>
          </View>
          <View>
            <Rise index={2}><CountUp to={data.total} style={{ color: white, fontSize: big(190, data.total), fontWeight: '800', letterSpacing: -9, fontFamily: titleFont ?? roundedFont, lineHeight: big(196, data.total) }} /></Rise>
            <Rise index={3}><Text style={{ color: hero, fontSize: 38, fontWeight: '800', marginTop: -4, fontFamily: titleFont ?? roundedFont }}>{data.total === 1 ? 'bebida' : 'bebidas'}</Text></Rise>
          </View>
          <Rise index={4}>
            <View style={{ gap: 8 }}>
              {[
                ...(data.ml ? [{ v: litresLabel(data.ml).split(' ')[0], u: litresLabel(data.ml).split(' ')[1] === 'L' ? 'litros' : 'ml' }] : []),
                { v: fmt(data.ube), u: 'UBE' },
                { v: String(Math.round(data.kcal)), u: 'kcal' },
              ].map((r) => (
                <View key={r.u} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, paddingVertical: 10, paddingHorizontal: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
                  <Text style={{ color: white, fontSize: 36, fontWeight: '800', fontFamily: titleFont ?? roundedFont }}>{r.v}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 20, fontWeight: '700' }}>{r.u}</Text>
                </View>
              ))}
            </View>
          </Rise>
          {data.ml && equivalence(data.ml) ? <Rise index={5}><Text numberOfLines={2} style={{ color: hero, fontSize: 20, fontWeight: '800', lineHeight: 26 }}>{equivalence(data.ml)}</Text></Rise> : null}
        </View>
      ),
    });

    if (data.star) {
      const c1 = col(data.star.type);
      out.push({
        tint: { main: NEUTRAL_TINT.main, alt: c1 },
        node: (
          <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 36 }}>
            <Rise index={0}><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 26, fontWeight: '700', fontFamily: titleFont ?? roundedFont }}>Tu bebida estrella</Text></Rise>
            <View>
              <Rise index={1}><View style={{ width: 70, height: 8, borderRadius: 4, backgroundColor: c1, marginBottom: 16 }} /></Rise>
              <Rise index={2}><Text style={{ color: white, fontSize: word(60, data.star.name), fontWeight: '800', letterSpacing: -2, lineHeight: word(60, data.star.name) * 1.12, fontFamily: titleFont ?? roundedFont }}>{data.star.name}</Text></Rise>
            </View>
            <View>
              <Rise index={3}><Text style={{ color: c1, fontSize: big(150, data.star.count + 1), fontWeight: '800', letterSpacing: -6, fontFamily: titleFont ?? roundedFont, lineHeight: big(156, data.star.count + 1) }}>{`×${data.star.count}`}</Text></Rise>
              <Rise index={4}><Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 24, fontWeight: '600' }}>Eres de costumbres.</Text></Rise>
            </View>
          </View>
        ),
      });
    }

    if (data.busiest)
      out.push({
        tint: { main: NEUTRAL_TINT.alt, alt: NEUTRAL_TINT.main },
        node: (
          <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 36 }}>
            <Rise index={0}><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 26, fontWeight: '700', fontFamily: titleFont ?? roundedFont }}>Tu día más movido</Text></Rise>
            <Rise index={1}><Text style={{ color: white, fontSize: 70, fontWeight: '800', letterSpacing: -3, lineHeight: 78, fontFamily: titleFont ?? roundedFont }}>{data.busiest.label}</Text></Rise>
            <View>
              <Rise index={2}><Text style={{ color: hero, fontSize: big(190, data.busiest.count), fontWeight: '800', letterSpacing: -8, fontFamily: titleFont ?? roundedFont, lineHeight: big(196, data.busiest.count) }}>{data.busiest.count}</Text></Rise>
              <Rise index={3}><Text style={{ color: white, fontSize: 36, fontWeight: '800', fontFamily: titleFont ?? roundedFont }}>{data.busiest.count === 1 ? 'bebida' : 'bebidas'}</Text></Rise>
              <Rise index={4}><Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 22, marginTop: 6 }}>Se te vio el plumero.</Text></Rise>
            </View>
          </View>
        ),
      });

    if (data.asco && data.asco.cards.length > 0) {
      const a = data.asco;
      out.push({
        tint: { main: '#F5B83D', alt: NEUTRAL_TINT.main },
        node: (
          <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 30 }}>
            <Rise index={0}><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 26, fontWeight: '700', fontFamily: titleFont ?? roundedFont }}>Tu Ascómetro</Text></Rise>
            <View>
              <Rise index={1}><Icon name="chapa" size={56} color="#4CC9F0" strokeWidth={1.6} /></Rise>
              <Rise index={2}><CountUp to={a.points} style={{ color: white, fontSize: big(96, a.points), fontWeight: '800', letterSpacing: -4, fontFamily: titleFont ?? roundedFont, lineHeight: big(102, a.points) }} /></Rise>
              {a.worst ? <Rise index={3}><Text style={{ color: '#F5B83D', fontSize: 24, fontWeight: '800' }}>{`Tu peor noche: ${a.worst}`}</Text></Rise> : null}
            </View>
            <View style={{ gap: 10 }}>
              <Rise index={3}><Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, lineHeight: 17 }}>⚠️ No te animamos a beber: cada nivel que subes, tu abuela te da menos propina y en casa te miran peor.</Text></Rise>
              {a.cards.slice(0, 3).map((k, n) => (
                <Rise key={k.name} index={4 + n}>
                  <View style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 22, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Text numberOfLines={2} style={{ color: white, fontSize: 20, lineHeight: 25, fontWeight: '800', flex: 1 }}>{k.name}</Text>
                      <Text style={{ color: '#F5B83D', fontSize: 18, fontWeight: '800', flexShrink: 0 }}>{`${k.pts} chapas`}</Text>
                    </View>
                    <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, lineHeight: 20, marginTop: 4 }}>{k.line}</Text>
                  </View>
                </Rise>
              ))}
            </View>
          </View>
        ),
      });
    }

    const rowsT = data.byType.slice(0, 6);
    const maxT = Math.max(1, ...rowsT.map((t) => t.count));
    // Con muchas filas, letra más pequeña: si no cabe, unas filas se montan sobre otras.
    const tight = rowsT.length > 4;
    const sumT = Math.max(1, rowsT.reduce((a, t) => a + t.count, 0));
    out.push({
      tint: heroTint(data),
      node: (
        <View style={{ flex: 1, paddingTop: 30, paddingBottom: 8, gap: 22 }}>
          <Rise index={0}><Text style={{ color: white, fontSize: tight ? 32 : 42, lineHeight: tight ? 40 : 50, fontWeight: '800', letterSpacing: tight ? -1.2 : -1.5, fontFamily: titleFont ?? roundedFont }}>Cómo se ha repartido</Text></Rise>
          <View style={{ flex: 1, gap: 12, justifyContent: 'center' }}>
            {rowsT.map((t, n) => {
              const cc = col(t.type);
              return (
                <View key={t.type} style={{ flex: 1, maxHeight: 128 }}>
                  <Rise index={n + 1} style={{ flex: 1 }}>
                    <View style={{ flex: 1, borderRadius: 28, overflow: 'hidden', backgroundColor: cc + '3A', justifyContent: 'center' }}>
                      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(24, (t.count / maxT) * 100)}%`, backgroundColor: cc, borderRadius: 28 }} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24 }}>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' }}>
                          <Text style={{ color: white, fontSize: tight ? 26 : 36, lineHeight: tight ? 32 : 44, fontWeight: '800', letterSpacing: tight ? -0.5 : -0.8, fontFamily: titleFont ?? roundedFont }}>{kindLabel(t.type)}</Text>
                          <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: tight ? 18 : 24, fontWeight: '700', marginLeft: tight ? 9 : 12 }}>{`${Math.round((t.count / sumT) * 100)}%`}</Text>
                        </View>
                        <Text style={{ color: white, fontSize: tight ? 40 : 60, lineHeight: tight ? 46 : 68, fontWeight: '800', fontFamily: titleFont ?? roundedFont, letterSpacing: tight ? -1.2 : -2 }}>{t.count}</Text>
                      </View>
                    </View>
                  </Rise>
                </View>
              );
            })}
          </View>
          <Rise index={8}><Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 22, fontWeight: '700' }}>Hasta la próxima, cierrabares.</Text></Rise>
        </View>
      ),
    });
    return out;
  }, [data]);

  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  useEffect(() => {
    if (!open || slides.length === 0) return;
    progress.setValue(0);
    let at = 0;
    const id = progress.addListener(({ value }) => (at = value));
    const run = () =>
      Animated.timing(progress, { toValue: 1, duration: SLIDE_MS * (1 - at), easing: Easing.linear, useNativeDriver: false }).start(({ finished }) => {
        if (!finished) return;
        if (i >= slides.length - 1) onClose();
        else setI(i + 1);
      });
    // Con el dedo puesto se para donde está; al soltar sigue desde ahí.
    hold.current = (on) => (on ? progress.stopAnimation() : run());
    run();
    return () => {
      hold.current = () => {};
      progress.removeListener(id);
      progress.stopAnimation();
    };
  }, [open, i, slides.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = slides[Math.min(i, slides.length - 1)];
  const { pt } = useInsets();
  // `onLongPress` aunque no haga nada: así, al soltar después de mantener, no cuenta como toque y no salta de historia.
  const holdable = { onPressIn: () => hold.current(true), onPressOut: () => hold.current(false), onLongPress: () => {}, delayLongPress: 220 };
  const noSelect: any = Platform.OS === 'web' ? { userSelect: 'none', WebkitTouchCallout: 'none' } : null;

  return (
    <Modal visible={open && !!data} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#080A14' }}>
        <StatusBar barStyle="light-content" />
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {cur ? <GradientLayer key={i} tint={cur.tint} id={`story${i}`} dark /> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 5, paddingHorizontal: 16, paddingTop: pt(34) as any }}>
          {slides.map((_, n) => (
            <View key={n} style={{ flex: 1, height: 3.5, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.26)', overflow: 'hidden' }}>
              <Animated.View
                style={{
                  height: 3.5,
                  backgroundColor: '#fff',
                  width: n < i ? '100%' : n === i ? progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) : '0%',
                }}
              />
            </View>
          ))}
        </View>
        <Pressable onPress={onClose} accessibilityLabel="Cerrar" hitSlop={10} style={{ position: 'absolute', right: 18, top: pt(48) as any, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', zIndex: 5 }}>
          <Icon name="x" size={18} color="#fff" />
        </Pressable>
        <View style={{ flex: 1, paddingHorizontal: 26, paddingTop: Platform.OS === 'web' ? 22 : 34, paddingBottom: 20 }}>
          <EnterContext.Provider value={i + 1}>
            <View key={i} style={{ flex: 1 }}>{cur?.node}</View>
          </EnterContext.Provider>
        </View>
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', top: pt(96) as any }]}>
          <Pressable {...holdable} style={[{ flex: 1 }, noSelect]} onPress={() => { setI((n) => Math.max(0, n - 1)); }} accessibilityLabel="Anterior" />
          <Pressable {...holdable} style={[{ flex: 2 }, noSelect]} onPress={() => { if (i >= slides.length - 1) onClose(); else setI(i + 1); }} accessibilityLabel="Siguiente" />
        </View>
      </View>
    </Modal>
  );
}
