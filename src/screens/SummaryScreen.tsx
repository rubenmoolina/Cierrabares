import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { Glass } from '../components/Glass';
import type { ShareData } from '../components/Share';
import { Bubble } from '../components/Bubble';
import { HapticTap } from '../components/HapticTap';
import { Icon } from '../components/Icon';
import { BarList, BigNumber, Chevron, ColumnChart, EmptyState, Fold, Group, Row, Screen, Segmented, StackBar } from '../components/ui';
import type { BarRow } from '../components/ui';
import { dayLabel, monthLabel, todayStr } from '../dates';
import { computeBeerStats, computeStats, topBrandByKind } from '../stats';
import type { Count } from '../stats';
import { buckets, countsAsSeen, defaultAnchor, filterRange, periodRange, shiftAnchor, summaryKey } from '../summaries';
import { europeCompare } from '../europe';
import { ALL_CARDS, RANKS, SECRET_LINES, formatPts, lineFor, rankFor, summarize } from '../asco';
import { AscoCardView, DIAMOND, RankBadge, diamondText } from '../components/Asco';
import type { Settings } from '../storage';
import type { PeriodKind } from '../summaries';
import { kindTint, roundedFont, titleFont, TINTS, useTheme } from '../theme';
import { reduceMotion, spring } from '../motion';
import { tapFeedback } from '../haptics';
import { kindIcon, kindLabel } from '../types';
import type { Drink } from '../types';

const KINDS: { key: PeriodKind; label: string }[] = [
  { key: 'night', label: 'Noche' },
  { key: 'weekend', label: 'Finde' },
  { key: 'week', label: 'Semana' },
  { key: 'month', label: 'Mes' },
  { key: 'year', label: 'Año' },
  { key: 'all', label: 'Todo' },
];

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];
const SERVE_LABEL = { grifo: 'De grifo', botella: 'Botella o lata', sin: 'Sin indicar' } as const;
const SERVE_COLOR = { grifo: TINTS.cerveza.main, botella: TINTS.cerveza.alt, sin: '#8A93A8' } as const;
const beerColor = TINTS.cerveza.main;
const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
const rows = (counts: Count[], limit = 6): BarRow[] =>
  counts.slice(0, limit).map((x) => ({ label: x.name, value: x.count, sub: x.avgRating !== null ? `★ ${fmt(x.avgRating)}` : undefined }));

export interface SummaryFocus {
  kind: PeriodKind;
  anchor: Date;
  nonce: number;
}

export default function SummaryScreen({
  drinks,
  focus,
  settings,
  onViewed,
  onShare,
}: {
  drinks: Drink[];
  settings: Settings;
  focus: SummaryFocus | null;
  onViewed: (key: string) => void;
  /** Abre la hoja de compartir (la gestiona la app para que quede por encima de la barra). */
  onShare: (data: ShareData | null) => void;
}) {
  const { c, isDark } = useTheme();
  const [kind, setKind] = useState<PeriodKind>('week');
  const [showAllCards, setShowAllCards] = useState(false);
  const [showRanks, setShowRanks] = useState(false);
  const [showBeer, setShowBeer] = useState(false);
  const [secret, setSecret] = useState(0);
  const [anchor, setAnchor] = useState<Date>(() => new Date());

  // Al llegar desde un aviso, saltamos al periodo que anunciaba.
  useEffect(() => {
    if (focus) {
      setKind(focus.kind);
      setAnchor(focus.anchor);
    }
  }, [focus?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const range = useMemo(() => periodRange(kind, anchor, { weekendStart: settings.weekendStart }), [kind, anchor, settings.weekendStart]);
  const list = useMemo(() => filterRange(drinks, range), [drinks, range]);
  const stats = useMemo(() => computeStats(list), [list]);
  const beer = useMemo(() => computeBeerStats(list), [list]);
  const otherBrands = useMemo(() => topBrandByKind(list, stats.byType.map((t) => t.type)), [list, stats]);
  // Días que abarca lo que miras (hasta hoy si el periodo aún no ha acabado) para repartir la media de cada país.
  const europe = useMemo(() => {
    if (!beer || kind === 'night') return null;
    const today = todayStr();
    const start = range ? range.start : list.reduce((m, d) => (d.date < m ? d.date : m), today);
    const end = range && range.end < today ? range.end : today;
    const ms = new Date(end + 'T12:00:00').getTime() - new Date(start + 'T12:00:00').getTime();
    return europeCompare(beer.ml / 1000, Math.round(ms / 86400000) + 1);
  }, [beer, kind, range, list]);
  const cols = useMemo(() => buckets(kind, range, list), [kind, range, list]);
  const asco = useMemo(() => (settings.asco ? summarize(list) : null), [settings.asco, list]);
  const life = useMemo(() => (settings.asco ? rankFor(summarize(drinks).points) : null), [settings.asco, drinks]);
  const lifePts = useMemo(() => (settings.asco ? summarize(drinks).points : 0), [settings.asco, drinks]);

  // Abrir un periodo cerrado cuenta como haber visto su resumen.
  useEffect(() => {
    const k = summaryKey(kind, anchor);
    if (k && list.length > 0 && countsAsSeen(kind, anchor, new Date())) onViewed(k);
  }, [kind, anchor, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const topType = stats.byType[0]?.type;
  const color = topType ? kindTint(topType).main : c.accent;
  const isCurrent = range ? range.end >= todayStr() : true;
  const title = kind === 'year' ? `Recap ${range?.label}` : kind === 'all' ? 'Todo el historial' : range!.label;
  const dayOf = (k: string) => { const [y, m, d] = k.split('-').map(Number); return dayLabel(k) || `${d}/${m}/${y}`; };

  const highlights: { icon: string; title: string; sub: string }[] = [];
  if (stats.total > 0) {
    if (topType) highlights.push({ icon: kindIcon(topType), title: `Lo que más: ${kindLabel(topType).toLowerCase()}`, sub: `${stats.byType[0].count} de ${stats.total} bebidas` });
    if (stats.topBrands[0]) highlights.push({ icon: 'star', title: `Marca estrella: ${stats.topBrands[0].name}`, sub: `${stats.topBrands[0].count} ${stats.topBrands[0].count === 1 ? 'vez' : 'veces'}` });
    if (stats.topPlaces[0]) highlights.push({ icon: 'pin', title: `Lugar favorito: ${stats.topPlaces[0].name}`, sub: `${stats.topPlaces[0].count} ${stats.topPlaces[0].count === 1 ? 'vez' : 'veces'}` });
    if (stats.busiestDay && stats.busiestDay.count > 1) highlights.push({ icon: 'calendar', title: `Día más movido: ${dayLabel(stats.busiestDay.date)}`, sub: `${stats.busiestDay.count} bebidas` });
    if ((kind === 'year' || kind === 'all') && stats.busiestMonth) highlights.push({ icon: 'chart', title: `Mes más movido: ${monthLabel(stats.busiestMonth.month)}`, sub: `${stats.busiestMonth.count} bebidas` });
  }

  const starItem = stats.topProducts[0] ?? stats.topBrands[0];
  const shareData: ShareData | null =
    stats.total === 0
      ? null
      : {
          noun: kind === 'night' ? 'noche' : kind === 'weekend' ? 'finde' : kind === 'week' ? 'semana' : kind === 'month' ? 'mes' : kind === 'year' ? 'año' : 'historial',
          period: kind === 'all' ? 'Desde que empezaste' : kind === 'year' ? `Recap ${range?.label}` : range!.label,
          total: stats.total,
          ml: stats.alcohol.ml,
          ube: stats.alcohol.ube,
          kcal: stats.alcohol.kcal,
          top: (stats.topProducts.length >= 3 ? stats.topProducts : stats.topBrands).slice(0, 5).map((x) => ({ name: x.name, count: x.count, type: x.type })),
          star: starItem ? { name: starItem.name, count: starItem.count, type: starItem.type } : undefined,
          busiest: stats.busiestDay && stats.busiestDay.count > 1 ? { label: dayLabel(stats.busiestDay.date), count: stats.busiestDay.count } : undefined,
          byType: stats.byType.map((x) => ({ type: x.type, count: x.count })),
          rank: life ? { title: life.rank.title, icon: life.rank.icon } : undefined,
          asco: asco && asco.tally.length ? { points: asco.points, worst: asco.worst ? `${dayOf(asco.worst.key)} · ${asco.worst.level}` : undefined, cards: asco.tally.slice(0, 3).map((t) => ({ name: t.card.name, pts: t.card.pts, line: lineFor(t.sample) })) } : undefined,
        };

  const step = (delta: number) => {
    setAnchor((a) => shiftAnchor(kind, a, delta));
  };

  return (
    <Screen
      title="Resumen"
      right={
        stats.total > 0 ? (
          <ShareButton onPress={() => onShare(shareData)} />
        ) : undefined
      }
    >
      <Segmented options={KINDS} value={kind} onChange={(k) => { setKind(k as PeriodKind); setAnchor(defaultAnchor(k as PeriodKind, new Date())); }} />

      {kind !== 'all' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 14 }}>
          <Pressable onPress={() => step(-1)} hitSlop={12} accessibilityLabel="Periodo anterior" style={{ padding: 8 }}>
            <Icon name="back" size={22} color={c.accent} />
          </Pressable>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
          <Pressable onPress={() => step(1)} disabled={isCurrent} hitSlop={12} accessibilityLabel="Periodo siguiente" style={{ padding: 8, opacity: isCurrent ? 0.25 : 1 }}>
            <Icon name="next" size={22} color={c.accent} />
          </Pressable>
        </View>
      )}
      {kind === 'all' && <View style={{ height: 14 }} />}

      {stats.total === 0 ? (
        <EmptyState icon="chart" title="Nada en este periodo" text={kind === 'all' ? 'Añade tu primera bebida para ver tus estadísticas.' : 'Prueba con otro periodo o añade bebidas con otra fecha.'} />
      ) : (
        <>
          <Glass radius={30} strong tintColor={color + '26'} contentStyle={{ padding: 22, gap: 6 }} style={{ marginBottom: 16 }}>
            <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>{kind === 'year' ? `Tu año en bebidas` : kind === 'all' ? 'En total' : kind === 'night' ? 'En esta noche' : 'En este periodo'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={{ color: !isDark && color === '#F5A30B' ? '#B87200' : color, fontSize: 64, fontWeight: '800', fontFamily: titleFont ?? roundedFont, letterSpacing: -2 }}>{stats.total}</Text>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{stats.total === 1 ? 'bebida' : 'bebidas'}</Text>
            </View>
            <Text style={{ color: c.textSecondary, fontSize: 15, lineHeight: 21 }}>
              {`En ${stats.activeDays} ${stats.activeDays === 1 ? 'día' : 'días'}, con ${stats.uniqueBrands} ${stats.uniqueBrands === 1 ? 'marca distinta' : 'marcas distintas'}.${stats.avgRating !== null ? ` Valoración media ★ ${fmt(stats.avgRating)}.` : ''}`}
            </Text>
            {asco && asco.points > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <Icon name="chapa" size={16} color={DIAMOND} strokeWidth={2} />
                <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>{`${formatPts(asco.points)} chapas de Ascómetro${asco.worst && kind !== 'night' ? ` · peor noche: ${asco.worst.level.toLowerCase()}` : asco.nights[0] && kind === 'night' ? ` · ${asco.nights[0].level.toLowerCase()}` : ''}`}</Text>
              </View>
            ) : null}
          </Glass>

          <Group footer="Cálculo orientativo a partir de la graduación y el formato. 1 UBE = 10 g de alcohol. No es información médica.">
            <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
              <BigNumber value={fmt(stats.alcohol.ube)} label="UBE" />
              <BigNumber value={`≈ ${Math.round(stats.alcohol.kcal)}`} label="kcal" />
              <BigNumber value={fmt(stats.alcohol.ml / 1000)} label="litros" />
            </View>
          </Group>

          {cols.length > 0 && <Group header={kind === 'night' ? 'Por franja (según la hora a la que apuntaste)' : kind === 'week' || kind === 'weekend' ? 'Por día' : kind === 'month' ? 'Por día del mes' : 'Por mes'}>
            <View style={{ padding: 16 }}>
              <ColumnChart data={cols} color={color} />
            </View>
          </Group>}

          {asco && asco.tally.length > 0 && (
            <Group
              header="Ascómetro · no bebas, porfi, te lo dice tu abu 👵"
              footer={showAllCards ? 'Las tarjetas en gris aún no las has conseguido. Cada una dice cómo.' : `Tarjetas conseguidas en este periodo: ${asco.tally.length} de ${ALL_CARDS.length}.`}
            >
              {life ? (
                <View>
                  <Pressable onPress={() => { setShowRanks((v) => !v); }} accessibilityRole="button" accessibilityLabel="Ver todos los niveles" style={{ padding: 14, gap: 3, backgroundColor: DIAMOND + '14' }}>
                    <Text style={{ color: diamondText(isDark), fontSize: 12, fontWeight: '800' }}>{`TU RANGO · ${formatPts(lifePts)} chapas en total`}</Text>
                    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginVertical: 4 }}>
                      <Pressable onPress={() => { setSecret((n) => n + 1); }} accessibilityLabel="Insignia de tu rango" hitSlop={6}>
                        <RankBadge icon={life.rank.icon} size={56} />
                      </Pressable>
                      <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', lineHeight: 22, flex: 1 }}>{`Has alcanzado al ilustre ${life.rank.title}`}</Text>
                      <Chevron open={showRanks} color={c.textTertiary} />
                    </View>
                    <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19 }}>{secret > 0 ? SECRET_LINES[(secret - 1) % SECRET_LINES.length] : life.rank.line}</Text>
                    {life.next ? <Text style={{ color: c.textTertiary, fontSize: 14, marginTop: 2 }}>{`Siguiente: ${life.next.title}, a ${formatPts(life.next.from)} chapas`}</Text> : null}
                    {!showRanks ? <Text style={{ color: c.textTertiary, fontSize: 14 }}>Toca para ver todos los niveles</Text> : null}
                  </Pressable>
                  {showRanks &&
                    RANKS.map((r, i) => {
                      const reached = i <= life.index;
                      const current = i === life.index;
                      return (
                        <View key={r.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, opacity: reached ? 1 : 0.5, backgroundColor: current ? DIAMOND + '1F' : 'transparent' }}>
                          <RankBadge icon={r.icon} size={40} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '700' }}>{r.title}</Text>
                            <Text style={{ color: c.textSecondary, fontSize: 14 }}>{current ? 'Tu nivel actual' : `${formatPts(r.from)} chapas${reached ? ' · conseguido' : ''}`}</Text>
                          </View>
                        </View>
                      );
                    })}
                </View>
              ) : null}
              {asco.tally.slice(0, showAllCards ? 99 : 4).map((t) => (
                <AscoCardView key={t.card.id} card={t.card} earned={t.sample} times={t.times} />
              ))}
              {showAllCards &&
                ALL_CARDS.filter((cd) => !asco.tally.some((t) => t.card.id === cd.id)).map((cd) => <AscoCardView key={cd.id} card={cd} locked />)}
              <Row title={showAllCards ? 'Ver menos' : 'Ver colección completa'} subtitle={showAllCards ? undefined : `${ALL_CARDS.length} tarjetas, con las que aún te faltan`} onPress={() => setShowAllCards((v) => !v)} chevron open={showAllCards} />
            </Group>
          )}

          {highlights.length > 0 && (
            <Group header={kind === 'year' ? 'Lo mejor de tu año' : 'Destacados'}>
              {highlights.map((h) => (
                <Row key={h.title} icon={h.icon} iconColor={h.icon in TINTS ? TINTS[h.icon as keyof typeof TINTS].main : color} title={h.title} subtitle={h.sub} />
              ))}
            </Group>
          )}

          <Group header="Por tipo">
            <View style={{ padding: 16, gap: 14 }}>
              <StackBar segments={stats.byType.map((t) => ({ color: kindTint(t.type).main, value: t.count }))} />
              {stats.byType.map((t) => (
                <View key={t.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: kindTint(t.type).main }} />
                  <Text style={{ color: c.text, fontSize: 15, flex: 1 }}>{kindLabel(t.type)}</Text>
                  <Text style={{ color: c.text, fontSize: 15, fontWeight: '700' }}>{t.count}</Text>
                </View>
              ))}
            </View>
          </Group>


          {beer && (
            <>
              {europe && (
                <Group header="Tu cerveza frente a Europa" footer="Lo que le tocaría en estos mismos días a un habitante medio de cada país (litros por persona y año, repartidos por días). Cifras aproximadas de Kirin y de asociaciones cerveceras, 2019-2024: cada fuente cuenta distinto, así que es solo para hacerse una idea.">
                  <BarList rows={europe.rows.map((r) => ({ label: r.you ? 'Tú' : r.name, value: r.litres, valueLabel: `${fmt(r.litres)} L` }))} color={beerColor} />
                  <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                    <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '600', lineHeight: 20 }}>{europe.line}</Text>
                  </View>
                </Group>
              )}

              {beer.byBrand.length > 0 && <Group header="Tus marcas de cerveza"><BarList rows={rows(beer.byBrand, 8)} color={beerColor} /></Group>}

              <Group>
                <Row icon={kindIcon('cerveza')} iconColor={beerColor} title="Más datos de cerveza" subtitle="Litros, grifo o botella, formato y estilo" onPress={() => setShowBeer((v) => !v)} chevron open={showBeer} />
              </Group>
              <Fold open={showBeer}>
                <Group header="Cerveza al detalle" footer="El servicio se deduce del formato: caña, copa, jarra, doble y pinta son de grifo; tercio, botellín, biberón y litro, de botella o lata.">
                  <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
                    <BigNumber value={String(beer.total)} label={beer.total === 1 ? 'cerveza' : 'cervezas'} />
                    <BigNumber value={fmt(beer.ml / 1000)} label="litros" />
                    <BigNumber value={beer.avgAbv !== null ? `${fmt(beer.avgAbv)} %` : '–'} label="grad. media" />
                  </View>
                  <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 4 }}>
                    <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 20 }}>
                      {`${fmt(beer.perActiveDay)} por día con cerveza\u00a0· ≈\u00a0${fmt(beer.ube)} UBE\u00a0· ≈\u00a0${Math.round(beer.kcal)} kcal`}
                      {beer.topWeekday ? `\u00a0· Más cervezas los ${WEEKDAYS[beer.topWeekday.index]} (${beer.topWeekday.count})` : ''}
                    </Text>
                  </View>
                </Group>
                <Group header="Grifo o botella">
                  <View style={{ padding: 16, gap: 14 }}>
                    <StackBar segments={beer.serve.map((x) => ({ color: SERVE_COLOR[x.key], value: x.count }))} />
                    {beer.serve.map((x) => (
                      <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SERVE_COLOR[x.key] }} />
                        <Text style={{ color: c.text, fontSize: 15, flex: 1 }}>{SERVE_LABEL[x.key]}</Text>
                        <Text style={{ color: c.textSecondary, fontSize: 14 }}>{`${fmt(x.ml / 1000)} L`}</Text>
                        <Text style={{ color: c.text, fontSize: 15, fontWeight: '700', minWidth: 28, textAlign: 'right' }}>{x.count}</Text>
                      </View>
                    ))}
                  </View>
                </Group>
                {beer.byFormat.length > 0 && <Group header="Por formato"><BarList rows={rows(beer.byFormat, 8)} color={beerColor} /></Group>}
                {beer.byStyle.length > 0 && <Group header="Por estilo"><BarList rows={rows(beer.byStyle, 8)} color={beerColor} /></Group>}
                {beer.topProducts.length > 0 && <Group header="Cervezas favoritas"><BarList rows={rows(beer.topProducts, 5)} color={beerColor} /></Group>}
              </Fold>
            </>
          )}

          {otherBrands.length > 0 && (
            <Group header="Marca más consumida">
              {otherBrands.map((x) => (
                <Row key={x.type} icon={kindIcon(x.type)} iconColor={kindTint(x.type).main} title={x.brand.name} subtitle={`${kindLabel(x.type)} · ${x.brand.count} ${x.brand.count === 1 ? 'vez' : 'veces'}`} />
              ))}
            </Group>
          )}

          {stats.topBrands.length > 0 && <Group header="Marcas más repetidas"><BarList rows={rows(stats.topBrands)} color={color} /></Group>}
          {stats.topVarieties.length > 0 && <Group header="Variedades"><BarList rows={rows(stats.topVarieties)} color={color} /></Group>}
          {stats.topMixers.length > 0 && <Group header="Mezclas de tus cubatas"><BarList rows={rows(stats.topMixers)} color={color} /></Group>}
          {stats.topProducts.length > 0 && <Group header="Productos favoritos"><BarList rows={rows(stats.topProducts, 5)} color={color} /></Group>}
          {stats.topPlaces.length > 0 && <Group header="Lugares"><BarList rows={rows(stats.topPlaces, 5)} color={color} /></Group>}
          {stats.bestRated.length > 0 && (
            <Group header="Mejor valoradas" footer="Marcas con al menos 2 valoraciones.">
              <BarList color={color} rows={stats.bestRated.map((b) => ({ label: b.name, value: b.avgRating ?? 0, valueLabel: `★ ${fmt(b.avgRating ?? 0)}`, sub: `${b.count} veces` }))} />
            </Group>
          )}
        </>
      )}
    </Screen>
  );
}

/** «Compartir»: una gota de cristal que se aplasta al tocarla y rebota al soltar. */
function ShareButton({ onPress }: { onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current; // 0 en reposo, 1 apretada
  const native = Platform.OS !== 'web';
  const since = useRef(0);
  const timer = useRef<any>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = () => {
    clearTimeout(timer.current);
    since.current = Date.now();
    spring(v, { toValue: 1, stiffness: 620, damping: 26, mass: 0.6, useNativeDriver: native }).start();
  };
  const release = () => {
    // En un toque rápido, primero termina de aplastarse; si no, no habría de dónde rebotar.
    clearTimeout(timer.current);
    timer.current = setTimeout(() => spring(v, { toValue: 0, stiffness: 300, damping: 6.5, mass: 0.7, useNativeDriver: native }).start(), Math.max(0, 90 - (Date.now() - since.current)));
  };
  // Se aplasta a lo alto y se ensancha: conserva el volumen, como una gota. Al soltar oscila al revés.
  const to = (a: number) => v.interpolate({ inputRange: [0, 1], outputRange: [1, a] });
  return (
    <Pressable
      onTouchStart={press}
      onTouchEnd={release}
      onTouchCancel={release}
      onPress={() => {
        tapFeedback();
        // Un instante para que se vea el rebote antes de que suba la hoja.
        if (reduceMotion()) onPress();
        else setTimeout(onPress, 300);
      }}
      accessibilityRole="button"
      accessibilityLabel="Compartir resumen"
    >
      <Animated.View style={{ height: 38, borderRadius: 19, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 7, transform: [{ scaleX: to(1.05) }, { scaleY: to(0.83) }] }}>
        <Bubble color="#0A6CF0" radius={19} />
        <View>
          <Icon name="share" size={20} color="#fff" strokeWidth={2} />
        </View>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Compartir</Text>
      </Animated.View>
      <HapticTap />
    </Pressable>
  );
}
