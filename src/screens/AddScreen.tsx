import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Glass } from '../components/Glass';
import { Icon } from '../components/Icon';
import { Group, Row, Screen } from '../components/ui';
import { dayHeader } from '../dates';
import { TINTS, useTheme } from '../theme';
import { DRINK_TYPES, drinkMeta, drinkTitle, typeInfo } from '../types';
import type { Drink, DrinkType } from '../types';
import { tap } from '../haptics';

/** Fase 1: elegir qué te has tomado. La fase 2 es la hoja AddSheet. */
export default function AddScreen({
  drinks,
  onPick,
  onRepeat,
}: {
  drinks: Drink[];
  onPick: (type: DrinkType) => void;
  onRepeat: (d: Drink) => void;
}) {
  const { c } = useTheme();

  // Últimas bebidas distintas, para repetirlas con un toque.
  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: Drink[] = [];
    for (const d of [...drinks].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)) {
      const k = `${d.type}|${drinkTitle(d)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(d);
      if (out.length === 4) break;
    }
    return out;
  }, [drinks]);

  return (
    <Screen title="Añadir">
      <Text style={{ color: c.textSecondary, fontSize: 17, marginTop: -8, marginBottom: 18 }}>¿Qué te has tomado?</Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 26 }}>
        {DRINK_TYPES.map((t) => {
          const color = TINTS[t.key].main;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
                tap();
                onPick(t.key);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${t.label}: ${t.hint}`}
              style={({ pressed }) => ({ flexBasis: '47%', flexGrow: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}
            >
              <Glass radius={26} tintColor={color + '1C'} contentStyle={{ padding: 16, minHeight: 146, justifyContent: 'space-between' }}>
                <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: color + '30', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={t.key} size={30} color={color} strokeWidth={1.9} />
                </View>
                <View>
                  <Text style={{ color: c.text, fontSize: 19, fontWeight: '700' }}>{t.label}</Text>
                  <Text style={{ color: c.textSecondary, fontSize: 13, marginTop: 2 }}>{t.hint}</Text>
                </View>
              </Glass>
            </Pressable>
          );
        })}
      </View>

      {recents.length > 0 && (
        <Group header="Repetir una reciente" footer="Se añade con la fecha de hoy.">
          {recents.map((d) => (
            <Row
              key={d.id}
              icon={d.type}
              iconColor={TINTS[d.type].main}
              title={drinkTitle(d)}
              subtitle={[typeInfo(d.type).label, ...drinkMeta(d).slice(0, 2), dayHeader(d.date)].join(' · ')}
              right={<Icon name="repeat" size={20} color={c.textSecondary} />}
              onPress={() => onRepeat(d)}
            />
          ))}
        </Group>
      )}
    </Screen>
  );
}
