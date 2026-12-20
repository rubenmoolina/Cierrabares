import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { usePagerLock } from '../components/Pager';
import { Chip, EmptyState, Group, Row, SearchBar, Screen, Stars } from '../components/ui';
import { dayHeader, dayLabel } from '../dates';
import { confirmAsync } from '../dialog';
import { drinkMetrics } from '../nutrition';
import { normalize } from '../stats';
import { kindTint, TINTS, useTheme } from '../theme';
import { useInsets } from '../insets';
import { DRINK_TYPES, drinkMeta, drinkTitle, kindIcon, kindLabel, statKind, typeInfo } from '../types';
import type { Drink, StatKind } from '../types';

/** Filtros del Diario: las categorías de siempre y, tras Licor, el Carajillo (que cuenta aparte). */
const FILTERS: StatKind[] = DRINK_TYPES.flatMap((t) => (t.key === 'licor' ? ['licor' as const, 'carajillo' as const] : [t.key]));

const PAGE = 14; // días que se muestran de golpe

interface Props {
  drinks: Drink[];
  onEdit: (d: Drink) => void;
  onRepeat: (d: Drink) => void;
  onDelete: (d: Drink) => void;
  /** Avisa de que la hoja de detalle está abierta (la barra de pestañas se esconde para no taparla). */
  onSheet?: (open: boolean) => void;
}

export default function HistoryScreen({ drinks, onEdit, onRepeat, onDelete, onSheet }: Props) {
  const { c } = useTheme();
  const pagerLock = usePagerLock();
  const { pb } = useInsets();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<StatKind | null>(null);
  const [days, setDays] = useState(PAGE);
  const [selected, setSelected] = useState<Drink | null>(null);
  const [lastSelected, setLastSelected] = useState<Drink | null>(null);
  if (selected && selected !== lastSelected) setLastSelected(selected);
  const shown = selected ?? lastSelected;
  const isOpen = selected !== null;
  useEffect(() => {
    onSheet?.(isOpen);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const q = normalize(query);
    const list = drinks
      .filter((d) => !typeFilter || statKind(d) === typeFilter)
      .filter((d) => !q || normalize([d.brand, d.product ?? '', d.variety, d.region ?? '', d.mixer ?? '', d.place ?? '', d.notes ?? ''].join(' ')).includes(q))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const map = new Map<string, Drink[]>();
    for (const d of list) map.set(d.date, [...(map.get(d.date) ?? []), d]);
    return { total: list.length, days: [...map.entries()] };
  }, [drinks, query, typeFilter]);

  async function askDelete(d: Drink) {
    if (await confirmAsync('Borrar bebida', `¿Borrar "${drinkTitle(d)}" del ${dayLabel(d.date)}?`, 'Borrar')) {
      setSelected(null);
      onDelete(d);
    }
  }

  const m = shown ? drinkMetrics(shown) : null;

  return (
    <>
      <Screen title="Diario">
        {drinks.length === 0 ? (
          <EmptyState icon="list" title="Aún no hay nada" text="Cuando añadas tu primera bebida, aparecerá aquí ordenada por días." />
        ) : (
          <>
            <SearchBar value={query} onChangeText={setQuery} placeholder="Marca, variedad, lugar…" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }} {...pagerLock}>
              <Chip height={38} label="Todo" active={typeFilter === null} onPress={() => setTypeFilter(null)} />
              {FILTERS.map((k) => (
                <Chip height={38} key={k} label={kindLabel(k)} active={typeFilter === k} color={kindTint(k).main} onPress={() => setTypeFilter(typeFilter === k ? null : k)} />
              ))}
            </ScrollView>
            <Text style={{ color: c.textSecondary, fontSize: 14, marginBottom: 14, marginLeft: 4 }}>
              {groups.total} {groups.total === 1 ? 'bebida' : 'bebidas'}
            </Text>

            {groups.total === 0 ? (
              <EmptyState icon="search" title="Sin resultados" text="Prueba con otra palabra o quita el filtro de tipo." />
            ) : (
              groups.days.slice(0, days).map(([date, list]) => (
                <Group key={date} header={dayHeader(date)}>
                  {list.map((d) => (
                    <Row
                      key={d.id}
                      icon={kindIcon(statKind(d))}
                      iconColor={kindTint(statKind(d)).main}
                      title={drinkTitle(d)}
                      subtitle={[...drinkMeta(d), d.place].filter(Boolean).join(' · ') || typeInfo(d.type).label}
                      right={d.rating ? <Stars value={d.rating} size={12} /> : undefined}
                      onPress={() => setSelected(d)}
                    />
                  ))}
                </Group>
              ))
            )}
            {groups.days.length > days && (
              <Group>
                <Row title="Mostrar días anteriores" onPress={() => setDays((n) => n + PAGE)} chevron />
              </Group>
            )}
          </>
        )}
      </Screen>

      <Sheet
        open={selected !== null}
        onClose={() => setSelected(null)}
        header={
          shown ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: TINTS[shown.type].main + '30', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={shown.type} size={26} color={TINTS[shown.type].main} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }} numberOfLines={2}>
                  {drinkTitle(shown)}
                </Text>
                <Text style={{ color: c.textSecondary, fontSize: 14 }}>{dayLabel(shown.date)}</Text>
              </View>
            </View>
          ) : (
            <View />
          )
        }
      >
        {shown && m ? (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: pb(18) as any }} style={{ maxHeight: 520 }}>
            <Group>
              <Row icon="pencil" title="Editar" onPress={() => { const d = shown; setSelected(null); onEdit(d); }} />
              <Row icon="repeat" title="Otra igual, hoy" onPress={() => { const d = shown; setSelected(null); onRepeat(d); }} />
              <Row icon="trash" title="Borrar" destructive onPress={() => void askDelete(shown)} />
            </Group>
            <Group header="Detalles">
              <Row title={[shown.variety, shown.region, shown.format].filter(Boolean).join(' · ') || typeInfo(shown.type).label} subtitle={shown.place ? `En ${shown.place}` : undefined} />
              {shown.notes ? <Row title={shown.notes} /> : null}
              <Row title={`≈ ${m.ube.toFixed(1).replace('.', ',')} UBE · ${Math.round(m.kcal)} kcal`} subtitle={m.estimated ? 'Estimado con valores típicos' : 'Calculado con tus datos'} />
            </Group>
          </ScrollView>
        ) : null}
      </Sheet>
    </>
  );
}
