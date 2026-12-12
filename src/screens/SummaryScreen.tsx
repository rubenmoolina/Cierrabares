import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Glass } from '../components/Glass';
import type { ShareData } from '../components/Share';
import { Icon } from '../components/Icon';
import { BarList, BigNumber, ColumnChart, EmptyState, Group, Row, Screen, Segmented, StackBar } from '../components/ui';
import type { BarRow } from '../components/ui';
import { dayLabel, monthLabel, todayStr } from '../dates';
import { computeBeerStats, computeStats } from '../stats';
import type { Count } from '../stats';
import { buckets, filterRange, periodRange, shiftAnchor, summaryKey } from '../summaries';
import type { PeriodKind } from '../summaries';
import { roundedFont, TINTS, useTheme } from '../theme';
import { typeInfo } from '../types';
import type { Drink } from '../types';
import { tap } from '../haptics';

const KINDS: { key: PeriodKind; label: string }[] = [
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
  onViewed,
  onShare,
}: {
  drinks: Drink[];
  focus: SummaryFocus | null;
  onViewed: (key: string) => void;
  /** Abre la hoja de compartir (la gestiona la app para que quede por encima de la barra). */
  onShare: (data: ShareData | null) => void;
}) {
  const { c } = useTheme();
  const [kind, setKind] = useState<PeriodKind>('week');
  const [anchor, setAnchor] = useState<Date>(() => new Date());

  // Al llegar desde un aviso, saltamos al periodo que anunciaba.
  useEffect(() => {
    if (focus) {
      setKind(focus.kind);
      setAnchor(focus.anchor);
    }
  }, [focus?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const range = useMemo(() => periodRange(kind, anchor), [kind, anchor]);
  const list = useMemo(() => filterRange(drinks, range), [drinks, range]);
  const stats = useMemo(() => computeStats(list), [list]);
  const beer = useMemo(() => computeBeerStats(list), [list]);
  const cols = useMemo(() => buckets(kind, range, list), [kind, range, list]);

  // Abrir un periodo cerrado cuenta como haber visto su resumen.
  useEffect(() => {
    const k = summaryKey(kind, anchor);
    if (k && list.length > 0) onViewed(k);
  }, [kind, anchor, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const topType = stats.byType[0]?.type;
  const color = topType ? TINTS[topType].main : c.accent;
  const isCurrent = range ? range.end >= todayStr() : true;
  const title = kind === 'year' ? `Recap ${range?.label}` : kind === 'all' ? 'Todo el historial' : range!.label;

  const highlights: { icon: string; title: string; sub: string }[] = [];
  if (stats.total > 0) {
    if (topType) highlights.push({ icon: topType, title: `Lo que más: ${typeInfo(topType).label.toLowerCase()}`, sub: `${stats.byType[0].count} de ${stats.total} bebidas` });
    if (stats.topBrands[0]) highlights.push({ icon: 'star', title: `Marca estrella: ${stats.topBrands[0].name}`, sub: `${stats.topBrands[0].count} ${stats.topBrands[0].count === 1 ? 'vez' : 'veces'}` });
    if (stats.topPlaces[0]) highlights.push({ icon: 'search', title: `Lugar favorito: ${stats.topPlaces[0].name}`, sub: `${stats.topPlaces[0].count} ${stats.topPlaces[0].count === 1 ? 'vez' : 'veces'}` });
    if (stats.busiestDay && stats.busiestDay.count > 1) highlights.push({ icon: 'sparkle', title: `Día más movido: ${dayLabel(stats.busiestDay.date)}`, sub: `${stats.busiestDay.count} bebidas` });
    if ((kind === 'year' || kind === 'all') && stats.busiestMonth) highlights.push({ icon: 'chart', title: `Mes más movido: ${monthLabel(stats.busiestMonth.month)}`, sub: `${stats.busiestMonth.count} bebidas` });
  }

  const starItem = stats.topProducts[0] ?? stats.topBrands[0];
  const shareData: ShareData | null =
    stats.total === 0
      ? null
      : {
          noun: kind === 'week' ? 'semana' : kind === 'month' ? 'mes' : kind === 'year' ? 'año' : 'historial',
          period: kind === 'all' ? 'Desde que empezaste' : kind === 'year' ? `Recap ${range?.label}` : range!.label,
          total: stats.total,
          ube: stats.alcohol.ube,
          kcal: stats.alcohol.kcal,
          top: (stats.topProducts.length >= 3 ? stats.topProducts : stats.topBrands).slice(0, 3).map((x) => ({ name: x.name, count: x.count, type: x.type })),
          star: starItem ? { name: starItem.name, count: starItem.count, type: starItem.type } : undefined,
          busiest: stats.busiestDay && stats.busiestDay.count > 1 ? { label: dayLabel(stats.busiestDay.date), count: stats.busiestDay.count } : undefined,
          byType: stats.byType.map((x) => ({ type: x.type, count: x.count })),
        };

  const step = (delta: number) => {
    tap();
    setAnchor((a) => shiftAnchor(kind, a, delta));
  };

  return (
    <Screen
      title="Resumen"
      right={
        stats.total > 0 ? (
          <Pressable
            onPress={() => {
              tap();
              onShare(shareData);
            }}
            accessibilityRole="button"
            accessibilityLabel="Compartir resumen"
            style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassBorder, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.9 : 1 }] })}
          >
            <Icon name="share" size={21} color={c.text} />
          </Pressable>
        ) : undefined
      }
    >
      <Segmented options={KINDS} value={kind} onChange={(k) => { setKind(k as PeriodKind); setAnchor(new Date()); }} />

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
            <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>{kind === 'year' ? `Tu año en bebidas` : kind === 'all' ? 'En total' : 'En este periodo'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={{ color, fontSize: 64, fontWeight: '800', fontFamily: roundedFont, letterSpacing: -2 }}>{stats.total}</Text>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{stats.total === 1 ? 'bebida' : 'bebidas'}</Text>
            </View>
            <Text style={{ color: c.textSecondary, fontSize: 15, lineHeight: 21 }}>
              {`En ${stats.activeDays} ${stats.activeDays === 1 ? 'día' : 'días'}, con ${stats.uniqueBrands} ${stats.uniqueBrands === 1 ? 'marca distinta' : 'marcas distintas'}.${stats.avgRating !== null ? ` Valoración media ★ ${fmt(stats.avgRating)}.` : ''}`}
            </Text>
          </Glass>

          <Group footer="Cálculo orientativo a partir de la graduación y el formato. 1 UBE = 10 g de alcohol. No es información médica.">
            <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
              <BigNumber value={fmt(stats.alcohol.ube)} label="UBE" />
              <BigNumber value={`≈ ${Math.round(stats.alcohol.kcal)}`} label="kcal" />
              <BigNumber value={fmt(stats.alcohol.ml / 1000)} label="litros" />
            </View>
          </Group>

          <Group header={kind === 'week' ? 'Por día' : kind === 'month' ? 'Por día del mes' : 'Por mes'}>
            <View style={{ padding: 16 }}>
              <ColumnChart data={cols} color={color} />
            </View>
          </Group>

          {highlights.length > 0 && (
            <Group header={kind === 'year' ? 'Lo mejor de tu año' : 'Destacados'}>
              {highlights.map((h) => (
                <Row key={h.title} icon={h.icon} iconColor={h.icon in TINTS ? TINTS[h.icon as keyof typeof TINTS].main : color} title={h.title} subtitle={h.sub} />
              ))}
            </Group>
          )}

          <Group header="Por tipo">
            <View style={{ padding: 16, gap: 14 }}>
              <StackBar segments={stats.byType.map((t) => ({ color: TINTS[t.type].main, value: t.count }))} />
              {stats.byType.map((t) => (
                <View key={t.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: TINTS[t.type].main }} />
                  <Text style={{ color: c.text, fontSize: 15, flex: 1 }}>{typeInfo(t.type).label}</Text>
                  <Text style={{ color: c.text, fontSize: 15, fontWeight: '700' }}>{t.count}</Text>
                </View>
              ))}
            </View>
          </Group>


          {beer && (
            <>
              <Group header="Cerveza al detalle" footer="El servicio se deduce del formato: caña, copa, jarra, doble y pinta son de grifo; tercio, botellín, biberón y litro, de botella o lata.">
                <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
                  <BigNumber value={String(beer.total)} label={beer.total === 1 ? 'cerveza' : 'cervezas'} />
                  <BigNumber value={fmt(beer.ml / 1000)} label="litros" />
                  <BigNumber value={beer.avgAbv !== null ? `${fmt(beer.avgAbv)} %` : '–'} label="grad. media" />
                </View>
                <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 4 }}>
                  <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 20 }}>
                    {`${fmt(beer.perActiveDay)} por día con cerveza · ≈ ${fmt(beer.ube)} UBE · ≈ ${Math.round(beer.kcal)} kcal`}
                    {beer.topWeekday ? ` · Más cervezas los ${WEEKDAYS[beer.topWeekday.index]} (${beer.topWeekday.count})` : ''}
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
                      <Text style={{ color: c.textSecondary, fontSize: 13 }}>{`${fmt(x.ml / 1000)} l`}</Text>
                      <Text style={{ color: c.text, fontSize: 15, fontWeight: '700', minWidth: 28, textAlign: 'right' }}>{x.count}</Text>
                    </View>
                  ))}
                </View>
              </Group>

              {beer.byFormat.length > 0 && <Group header="Por formato"><BarList rows={rows(beer.byFormat, 8)} color={beerColor} /></Group>}
              {beer.byStyle.length > 0 && <Group header="Por estilo"><BarList rows={rows(beer.byStyle, 8)} color={beerColor} /></Group>}
              {beer.byBrand.length > 0 && <Group header="Por marca"><BarList rows={rows(beer.byBrand, 8)} color={beerColor} /></Group>}
              {beer.topProducts.length > 0 && <Group header="Cervezas favoritas"><BarList rows={rows(beer.topProducts, 5)} color={beerColor} /></Group>}
            </>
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
