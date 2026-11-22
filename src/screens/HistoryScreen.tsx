import React, { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, Empty, Stars } from '../components/ui';
import { dayLabel } from '../dates';
import { confirmAsync } from '../dialog';
import { normalize } from '../stats';
import { colors } from '../theme';
import { DRINK_TYPES, typeInfo } from '../types';
import type { Drink, DrinkType } from '../types';

interface Props {
  drinks: Drink[];
  onEdit: (drink: Drink) => void;
  onRepeat: (drink: Drink) => void;
  onDelete: (id: string) => void;
}

export default function HistoryScreen({ drinks, onEdit, onRepeat, onDelete }: Props) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<DrinkType | null>(null);

  const visible = useMemo(() => {
    const q = normalize(query);
    return drinks
      .filter((d) => !typeFilter || d.type === typeFilter)
      .filter(
        (d) =>
          !q ||
          normalize([d.brand, d.variety, d.place ?? '', d.notes ?? ''].join(' ')).includes(q),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [drinks, query, typeFilter]);

  async function askDelete(d: Drink) {
    const name = [d.brand, d.variety].filter(Boolean).join(' · ');
    if (await confirmAsync('Borrar bebida', `¿Borrar "${name}" del ${dayLabel(d.date)}?`, 'Borrar')) onDelete(d.id);
  }

  return (
    <FlatList
      data={visible}
      keyExtractor={(d) => d.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ marginBottom: 8 }}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar marca, variedad, lugar…"
            placeholderTextColor={colors.muted}
            autoCorrect={false}
            style={{
              backgroundColor: colors.cardAlt,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 12,
              color: colors.text,
              fontSize: 16,
              marginBottom: 12,
            }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Chip label="Todo" active={typeFilter === null} onPress={() => setTypeFilter(null)} />
            {DRINK_TYPES.map((t) => (
              <Chip
                key={t.key}
                label={`${t.emoji} ${t.label}`}
                active={typeFilter === t.key}
                onPress={() => setTypeFilter(typeFilter === t.key ? null : t.key)}
              />
            ))}
          </View>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
            {visible.length} {visible.length === 1 ? 'bebida' : 'bebidas'}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <Empty text={drinks.length ? 'Nada coincide con tu búsqueda.' : 'Todavía no has añadido ninguna bebida. Empieza en la pestaña Añadir.'} />
      }
      renderItem={({ item: d }) => {
        const title = [d.brand, d.variety].filter(Boolean).join(' · ');
        const meta = [dayLabel(d.date), d.place, d.abv !== undefined ? `${String(d.abv).replace('.', ',')}%` : undefined]
          .filter(Boolean)
          .join('  ·  ');
        return (
          <Card style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={{ fontSize: 28, marginRight: 12 }}>{typeInfo(d.type).emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>
                <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>{meta}</Text>
                {d.rating !== undefined && (
                  <View style={{ marginTop: 6 }}>
                    <Stars value={d.rating} size={16} />
                  </View>
                )}
                {!!d.notes && <Text style={{ color: colors.text, fontSize: 14, marginTop: 6 }}>{d.notes}</Text>}
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Button label="Otra igual" kind="ghost" onPress={() => onRepeat(d)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Editar" kind="ghost" onPress={() => onEdit(d)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Borrar" kind="danger" onPress={() => askDelete(d)} />
              </View>
            </View>
          </Card>
        );
      }}
    />
  );
}
