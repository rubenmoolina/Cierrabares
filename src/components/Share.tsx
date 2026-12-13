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
import { NEUTRAL_TINT, TINTS, roundedFont, useTheme } from '../theme';
import { useInsets } from '../insets';
import { typeInfo } from '../types';
import type { DrinkType } from '../types';
import { tap } from '../haptics';

/** Lo necesario para pintar la tarjeta y las historias de un resumen. */
export interface ShareData {
  /** "semana", "mes", "año"… para el título: «Cierrabares, este es tu mes» (semana: «esta es tu semana»). */
  noun: string;
  /** Periodo concreto: «7 – 13 dic 2026», «Noviembre 2026». */
  period: string;
  total: number;
  ube: number;
  kcal: number;
  top: { name: string; count: number; type?: DrinkType }[];
  star?: { name: string; count: number; type?: DrinkType };
  busiest?: { label: string; count: number };
  byType: { type: DrinkType; count: number }[];
  /** Ascómetro del periodo (si está activado). */
  /** Rango de toda la vida (Ascómetro). */
  rank?: { title: string; icon: string };
  asco?: { points: number; worst?: string; cards: { name: string; pts: number; line: string }[] };
}

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const col = (t?: DrinkType) => (t ? TINTS[t].main : NEUTRAL_TINT.main);
const heroTint = (d: ShareData) => (d.byType[0] ? { main: NEUTRAL_TINT.main, alt: TINTS[d.byType[0].type].main } : NEUTRAL_TINT);

/** Tarjeta vertical (9:16) pensada para historias. Siempre oscura para que se vea igual en todas partes. */
export function ShareCard({ data, width = 240 }: { data: ShareData; width?: number }) {
  const s = width / 270;
  const hero = col(data.byType[0]?.type);
  const sum = Math.max(1, data.byType.reduce((a, t) => a + t.count, 0));
  const GOLD = '#F5B83D';
  const a = data.asco;
  const best = a?.cards[0];
  const label = (t: string) => ({ cerveza: 'Cerveza', vino: 'Vino', chupito: 'Chupito', cubata: 'Cubata', coctel: 'Cóctel', licor: 'Licor', sidra: 'Sidra', otros: 'Otros' } as Record<string, string>)[t] ?? t;
  return (
    <View style={{ width, height: (width * 16) / 9, borderRadius: 26 * s, overflow: 'hidden', backgroundColor: '#080A14', paddingHorizontal: 18 * s, paddingTop: 16 * s, paddingBottom: 12 * s, justifyContent: 'space-between' }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <GradientLayer tint={heroTint(data)} id="card" dark />
      </View>

      {/* Cabecera */}
      <View>
        <Text style={{ color: hero, fontSize: 11 * s, fontWeight: '800', letterSpacing: 1.6 * s }}>CIERRABARES</Text>
        <Text style={{ color: '#fff', fontSize: 23 * s, fontWeight: '800', letterSpacing: -0.5 * s, lineHeight: 27 * s, marginTop: 3 * s }}>{`${['semana', 'noche'].includes(data.noun) ? 'Esta' : 'Este'} es tu ${data.noun}`}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13.5 * s, fontWeight: '600', marginTop: 2 * s }}>{data.period}</Text>
      </View>

      {/* Total y reparto */}
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 * s }}>
          <Text style={{ color: '#fff', fontSize: 54 * s, fontWeight: '800', letterSpacing: -2 * s, fontFamily: roundedFont, lineHeight: 57 * s }}>{data.total}</Text>
          <Text style={{ color: hero, fontSize: 19 * s, fontWeight: '800' }}>{data.total === 1 ? 'bebida' : 'bebidas'}</Text>
        </View>
        <Text style={{ color: 'rgba(255,255,255,0.78)', fontSize: 13 * s, fontWeight: '600', marginTop: 1 * s }}>{`${fmt(data.ube)} UBE · ${Math.round(data.kcal)} kcal`}</Text>
        <View style={{ flexDirection: 'row', height: 9 * s, borderRadius: 5 * s, overflow: 'hidden', gap: 2 * s, marginTop: 10 * s }}>
          {data.byType.map((t) => (
            <View key={t.type} style={{ flex: t.count / sum, backgroundColor: col(t.type) }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 * s, rowGap: 2 * s, marginTop: 6 * s }}>
          {data.byType.slice(0, 4).map((t) => (
            <View key={t.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 * s }}>
              <View style={{ width: 7 * s, height: 7 * s, borderRadius: 4 * s, backgroundColor: col(t.type) }} />
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11 * s, fontWeight: '600' }}>{`${label(t.type)} ${t.count}`}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Lo más pedido */}
      <View style={{ gap: 5 * s }}>
        {data.top.slice(0, 3).map((t) => {
          const cc = col(t.type);
          return (
            <View key={t.name} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: cc + '2E', borderRadius: 11 * s, overflow: 'hidden', borderWidth: 1, borderColor: cc + '55' }}>
              <View style={{ width: 4 * s, alignSelf: 'stretch', backgroundColor: cc }} />
              <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 13.5 * s, fontWeight: '700', paddingVertical: 5 * s, paddingHorizontal: 9 * s }}>{t.name}</Text>
              <Text style={{ color: '#fff', fontSize: 14 * s, fontWeight: '800', fontFamily: roundedFont, paddingRight: 11 * s }}>{`×${t.count}`}</Text>
            </View>
          );
        })}
        {(data.busiest && data.noun !== 'noche') || data.star ? (
          <View style={{ flexDirection: 'row', gap: 6 * s, marginTop: 1 * s }}>
            {data.busiest && data.noun !== 'noche' ? (
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 10 * s, paddingVertical: 5 * s, paddingHorizontal: 8 * s }}>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 9.5 * s, fontWeight: '700' }}>Día más movido</Text>
                <Text numberOfLines={1} style={{ color: '#fff', fontSize: 11.5 * s, fontWeight: '700' }}>{`${data.busiest.label} · ${data.busiest.count}`}</Text>
              </View>
            ) : null}
            {data.star ? (
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 10 * s, paddingVertical: 5 * s, paddingHorizontal: 8 * s }}>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 9.5 * s, fontWeight: '700' }}>Bebida estrella</Text>
                <Text numberOfLines={1} style={{ color: '#fff', fontSize: 11.5 * s, fontWeight: '700' }}>{data.star.name}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Ascómetro */}
      {a ? (
        <View style={{ backgroundColor: 'rgba(245,184,61,0.13)', borderColor: GOLD + '99', borderWidth: 1.2, borderRadius: 16 * s, padding: 9 * s, gap: 5 * s }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 * s }}>
            {data.rank ? <RankBadge icon={data.rank.icon} size={40 * s} /> : <Icon name="chapa" size={34 * s} color={GOLD} />}
            <View style={{ flex: 1 }}>
              <Text style={{ color: GOLD, fontSize: 9.5 * s, fontWeight: '800', letterSpacing: 0.8 * s }}>ASCÓMETRO</Text>
              <Text numberOfLines={3} style={{ color: '#fff', fontSize: 11 * s, fontWeight: '800', lineHeight: 13.5 * s }}>{data.rank ? `Has alcanzado al ilustre ${data.rank.title}` : 'Tus chapas'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * s }}>
            <Icon name="chapa" size={20 * s} color={GOLD} />
            <Text style={{ color: '#fff', fontSize: 17 * s, fontWeight: '800', fontFamily: roundedFont }}>{a.points.toLocaleString('es-ES')}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 * s, fontWeight: '600', flex: 1 }} numberOfLines={1}>chapas</Text>
          </View>
          {best ? (
            <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)', paddingTop: 5 * s }}>
              <Text numberOfLines={1} style={{ color: '#fff', fontSize: 11.5 * s, fontWeight: '800' }}>{best.name}</Text>
              <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.78)', fontSize: 10.5 * s, lineHeight: 13.5 * s }}>{best.line}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.5)', fontSize: 9.5 * s, textAlign: 'center' }}>{a ? 'No bebas, porfi, te lo dice tu abu 👵' : 'Cierrabares · tu diario de barra'}</Text>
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
          await (nav as any).share({ files: [file], title: 'Cierrabares' });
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
  const { height: winH } = useWindowDimensions();
  // La tarjeta se ajusta a la altura disponible (hoja al 94 % menos cabecera, botones y márgenes).
  const cardW = Math.max(150, Math.min(228, ((winH * 0.94 - 300) * 9) / 16));
  useEffect(() => {
    if (open) setMsg(null);
  }, [open]);
  return (
    <Sheet
      open={open && !!data}
      onClose={onClose}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 10 }}>
          <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', flex: 1 }}>Compartir resumen</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Cerrar" style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="x" size={18} color={c.textSecondary} />
          </Pressable>
        </View>
      }
    >
      {data ? (
        <View style={{ alignItems: 'center', paddingHorizontal: 16, paddingBottom: 18, gap: 14 }}>
          <View ref={ref} collapsable={false}>
            <ShareCard data={data} width={cardW} />
          </View>
          {msg ? <Text style={{ color: c.danger, fontSize: 14 }}>{msg}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
            <View style={{ flex: 1 }}>
              <Button
                label="Compartir"
                icon="upload"
                onPress={async () => {
                  const r = await shareImage(ref, `cierrabares-${data.period.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '-')}`);
                  setMsg(r === 'error' ? 'No he podido generar la imagen en este dispositivo.' : null);
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Ver recap" kind="tinted" icon="sparkle" onPress={onStory} />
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
    Animated.timing(v, { toValue: to, duration: 1300, delay: 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Text style={style}>{n}</Text>;
}

const SLIDE_MS = 4200;

/** Recap a pantalla completa: historias que avanzan solas, con toque para saltar y cerrar con la X. */
export function StoryViewer({ open, data, onClose }: { open: boolean; data: ShareData | null; onClose: () => void }) {
  const [i, setI] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;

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
            <Rise index={0}><Text style={{ color: white, fontSize: 34, fontWeight: '800', letterSpacing: -1, lineHeight: 40 }}>{`Cierrabares, ${['semana', 'noche'].includes(data.noun) ? 'esta' : 'este'} es tu ${data.noun}`}</Text></Rise>
            <Rise index={1}><Text style={{ color: hero, fontSize: 22, fontWeight: '800', marginTop: 8 }}>{data.period}</Text></Rise>
          </View>
          <View>
            <Rise index={2}><CountUp to={data.total} style={{ color: white, fontSize: 190, fontWeight: '800', letterSpacing: -9, fontFamily: roundedFont, lineHeight: 196 }} /></Rise>
            <Rise index={3}><Text style={{ color: hero, fontSize: 38, fontWeight: '800', marginTop: -4 }}>{data.total === 1 ? 'bebida' : 'bebidas'}</Text></Rise>
          </View>
          <Rise index={4}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
                <Text style={{ color: white, fontSize: 40, fontWeight: '800', fontFamily: roundedFont }}>{fmt(data.ube)}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 16, fontWeight: '600' }}>UBE</Text>
              </View>
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
                <Text style={{ color: white, fontSize: 40, fontWeight: '800', fontFamily: roundedFont }}>{Math.round(data.kcal)}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 16, fontWeight: '600' }}>kcal</Text>
              </View>
            </View>
          </Rise>
        </View>
      ),
    });

    if (data.star) {
      const c1 = col(data.star.type);
      out.push({
        tint: { main: NEUTRAL_TINT.main, alt: c1 },
        node: (
          <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 36 }}>
            <Rise index={0}><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 26, fontWeight: '700' }}>Tu bebida estrella</Text></Rise>
            <View>
              <Rise index={1}><View style={{ width: 70, height: 8, borderRadius: 4, backgroundColor: c1, marginBottom: 16 }} /></Rise>
              <Rise index={2}><Text style={{ color: white, fontSize: 60, fontWeight: '800', letterSpacing: -2, lineHeight: 66 }}>{data.star.name}</Text></Rise>
            </View>
            <View>
              <Rise index={3}><Text style={{ color: c1, fontSize: 150, fontWeight: '800', letterSpacing: -6, fontFamily: roundedFont, lineHeight: 156 }}>{`×${data.star.count}`}</Text></Rise>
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
            <Rise index={0}><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 26, fontWeight: '700' }}>Tu día más movido</Text></Rise>
            <Rise index={1}><Text style={{ color: white, fontSize: 76, fontWeight: '800', letterSpacing: -3, lineHeight: 80 }}>{data.busiest.label}</Text></Rise>
            <View>
              <Rise index={2}><Text style={{ color: hero, fontSize: 190, fontWeight: '800', letterSpacing: -8, fontFamily: roundedFont, lineHeight: 196 }}>{data.busiest.count}</Text></Rise>
              <Rise index={3}><Text style={{ color: white, fontSize: 36, fontWeight: '800' }}>{data.busiest.count === 1 ? 'bebida' : 'bebidas'}</Text></Rise>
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
            <Rise index={0}><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 26, fontWeight: '700' }}>Tu Ascómetro</Text></Rise>
            <View>
              <Rise index={1}><Icon name="chapa" size={56} color="#4CC9F0" strokeWidth={1.6} /></Rise>
              <Rise index={2}><CountUp to={a.points} style={{ color: white, fontSize: 96, fontWeight: '800', letterSpacing: -4, fontFamily: roundedFont, lineHeight: 102 }} /></Rise>
              {a.worst ? <Rise index={3}><Text style={{ color: '#F5B83D', fontSize: 24, fontWeight: '800' }}>{`Tu peor noche: ${a.worst}`}</Text></Rise> : null}
            </View>
            <View style={{ gap: 10 }}>
              <Rise index={3}><Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, lineHeight: 17 }}>⚠️ No te animamos a beber: cada nivel que subes, tu abuela te da menos propina y en casa te miran peor.</Text></Rise>
              {a.cards.slice(0, 3).map((k, n) => (
                <Rise key={k.name} index={4 + n}>
                  <View style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 22, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Text style={{ color: white, fontSize: 20, fontWeight: '800', flexShrink: 1 }}>{k.name}</Text>
                      <Text style={{ color: '#F5B83D', fontSize: 18, fontWeight: '800' }}>{`${k.pts} chapas`}</Text>
                    </View>
                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, lineHeight: 20, marginTop: 4 }}>{k.line}</Text>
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
    const sumT = Math.max(1, rowsT.reduce((a, t) => a + t.count, 0));
    out.push({
      tint: heroTint(data),
      node: (
        <View style={{ flex: 1, paddingTop: 30, paddingBottom: 8, gap: 18 }}>
          <Rise index={0}><Text style={{ color: white, fontSize: 44, fontWeight: '800', letterSpacing: -1.5 }}>Cómo se ha repartido</Text></Rise>
          <View style={{ flex: 1, gap: 12, justifyContent: 'center' }}>
            {rowsT.map((t, n) => {
              const cc = col(t.type);
              return (
                <View key={t.type} style={{ flex: 1, maxHeight: 128 }}>
                  <Rise index={n + 1}>
                    <View style={{ height: '100%', borderRadius: 28, overflow: 'hidden', backgroundColor: cc + '3A', justifyContent: 'center' }}>
                      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(24, (t.count / maxT) * 100)}%`, backgroundColor: cc, borderRadius: 28 }} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24 }}>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' }}>
                          <Text style={{ color: white, fontSize: 36, fontWeight: '800', letterSpacing: -0.8 }}>{typeInfo(t.type).label}</Text>
                          <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 24, fontWeight: '700', marginLeft: 12 }}>{`${Math.round((t.count / sumT) * 100)}%`}</Text>
                        </View>
                        <Text style={{ color: white, fontSize: 60, fontWeight: '800', fontFamily: roundedFont, letterSpacing: -2 }}>{t.count}</Text>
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
    const anim = Animated.timing(progress, { toValue: 1, duration: SLIDE_MS, easing: Easing.linear, useNativeDriver: false });
    anim.start(({ finished }) => {
      if (!finished) return;
      if (i >= slides.length - 1) onClose();
      else setI(i + 1);
    });
    return () => anim.stop();
  }, [open, i, slides.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = slides[Math.min(i, slides.length - 1)];
  const { pt } = useInsets();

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
          <Pressable style={{ flex: 1 }} onPress={() => { tap(); setI((n) => Math.max(0, n - 1)); }} accessibilityLabel="Anterior" />
          <Pressable style={{ flex: 2 }} onPress={() => { tap(); if (i >= slides.length - 1) onClose(); else setI(i + 1); }} accessibilityLabel="Siguiente" />
        </View>
      </View>
    </Modal>
  );
}
