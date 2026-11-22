import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { BarList, Card, Chip, Empty, StatTile, Title } from '../components/ui';
import type { BarRow } from '../components/ui';
import { dayLabel, monthLabel } from '../dates';
import { computeStats, filterByPeriod } from '../stats';
import type { Count, Period } from '../stats';
import { colors } from '../theme';
import { typeInfo } from '../types';
import type { Drink } from '../types';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'year', label: 'Este año' },
  { key: 'month', label: 'Este mes' },
];

const fmt = (n: number, decimals = 1) => n.toFixed(decimals).replace('.', ',');

function toRows(counts: Count[], limit = 8): BarRow[] {
  return counts.slice(0, limit).map((c) => ({
    label: c.name,
    value: c.count,
    sub: c.avgRating !== null ? `★ ${fmt(c.avgRating)}` : undefined,
  }));
}

export default function StatsScreen({ drinks }: { drinks: Drink[] }) {
  const [period, setPeriod] = useState<Period>('all');
  const stats = useMemo(() => computeStats(filterByPeriod(drinks, period)), [drinks, period]);

  const periodChips = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {PERIODS.map((p) => (
        <Chip key={p.key} label={p.label} active={period === p.key} onPress={() => setPeriod(p.key)} />
      ))}
    </View>
  );

  if (stats.total === 0) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {periodChips}
        <Empty text="No hay bebidas en este periodo todavía." />
      </ScrollView>
    );
  }

  const topType = stats.byType[0];
  const topBrand = stats.topBrands[0];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {periodChips}

      <Card>
        <Title>Tu recap</Title>
        <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>
          {`${stats.total} ${stats.total === 1 ? 'bebida' : 'bebidas'} entre ${dayLabel(stats.firstDate!)} y ${dayLabel(stats.lastDate!)}.`}
          {topType ? ` Lo que más: ${typeInfo(topType.type).emoji} ${typeInfo(topType.type).label.toLowerCase()} (${topType.count}).` : ''}
          {topBrand ? ` Marca estrella: ${topBrand.name} (${topBrand.count}).` : ''}
          {stats.busiestMonth ? ` Mes más movido: ${monthLabel(stats.busiestMonth.month)} (${stats.busiestMonth.count}).` : ''}
        </Text>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <StatTile label="Bebidas" value={String(stats.total)} />
        <StatTile label="Marcas distintas" value={String(stats.uniqueBrands)} />
        <StatTile label="Valoración media" value={stats.avgRating !== null ? `★ ${fmt(stats.avgRating)}` : '—'} />
        <StatTile label="Graduación media" value={stats.avgAbv !== null ? `${fmt(stats.avgAbv)}%` : '—'} />
      </View>

      <Card>
        <Title>Por tipo</Title>
        <BarList rows={stats.byType.map((t) => ({ label: `${typeInfo(t.type).emoji} ${typeInfo(t.type).label}`, value: t.count }))} />
      </Card>

      <Card>
        <Title>Marcas más repetidas</Title>
        {stats.topBrands.length ? <BarList rows={toRows(stats.topBrands)} /> : <Empty text="Aún no hay marcas." />}
      </Card>

      <Card>
        <Title>Variedades más repetidas</Title>
        {stats.topVarieties.length ? <BarList rows={toRows(stats.topVarieties)} /> : <Empty text="Aún no hay variedades." />}
      </Card>

      <Card>
        <Title>Productos favoritos (marca + variedad)</Title>
        {stats.topProducts.length ? <BarList rows={toRows(stats.topProducts, 6)} /> : <Empty text="Aún no hay datos." />}
      </Card>

      <Card>
        <Title>Mejor valoradas</Title>
        {stats.bestRated.length ? (
          <BarList
            rows={stats.bestRated.map((c) => ({
              label: c.name,
              value: c.avgRating ?? 0,
              valueLabel: `★ ${fmt(c.avgRating ?? 0)}`,
              sub: `${c.count} veces`,
            }))}
          />
        ) : (
          <Empty text="Valora al menos 2 bebidas de una misma marca para ver este ranking." />
        )}
      </Card>

      <Card>
        <Title>Lugares</Title>
        {stats.topPlaces.length ? <BarList rows={toRows(stats.topPlaces, 6)} /> : <Empty text="Añade el lugar al registrar bebidas." />}
      </Card>

      <Card>
        <Title>Por mes</Title>
        <BarList rows={stats.byMonth.slice(-12).map((m) => ({ label: monthLabel(m.month), value: m.count }))} />
      </Card>
    </ScrollView>
  );
}
