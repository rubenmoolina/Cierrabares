import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { canScan } from '../components/Scanner';
import { Glass } from '../components/Glass';
import { Icon } from '../components/Icon';
import { DONE_MS, RepeatMark } from '../components/RepeatMark';
import { Group, Row, Screen } from '../components/ui';
import { dayHeader } from '../dates';
import { success } from '../haptics';
import { TINTS, useTheme } from '../theme';
import { ADD_TYPES, drinkMeta, drinkTitle, typeInfo } from '../types';
import type { Drink, DrinkType } from '../types';

/** Dos bebidas iguales (tipo y nombre) son la misma fila en «Repetir una reciente». */
const sameRow = (d: Drink) => `${d.type}|${drinkTitle(d)}`;

/** Fase 1: elegir qué te has tomado. La fase 2 es la hoja AddSheet. */
export default function AddScreen({
  drinks,
  onPick,
  onRepeat,
  onScan,
}: {
  drinks: Drink[];
  onPick: (type: DrinkType) => void;
  onRepeat: (d: Drink) => void;
  onScan: () => void;
}) {
  const { c } = useTheme();

  // Últimas bebidas distintas, para repetirlas con un toque.
  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: Drink[] = [];
    for (const d of [...drinks].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)) {
      const k = sameRow(d);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(d);
      if (out.length === 4) break;
    }
    return out;
  }, [drinks]);
  // Al repetir, la fila se queda donde está mientras confirma; después sube al primer sitio. Si subiera ya, se iría de debajo del dedo.
  const [held, setHeld] = useState<Drink[] | null>(null);
  const [hit, setHit] = useState<{ row: string; n: number }>({ row: '', n: 0 });
  const timer = useRef<any>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const rows = held ?? recents;
  const again = (d: Drink) => {
    setHeld(rows);
    setHit((h) => ({ row: sameRow(d), n: h.n + 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHeld(null), DONE_MS + 100);
    success();
    onRepeat(d);
  };

  return (
    <Screen title="Añadir">
      <Text style={{ color: c.textSecondary, fontSize: 17, marginTop: -8, marginBottom: 18 }}>¿Qué te has tomado, cierrabares?</Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: canScan ? 12 : 26 }}>
        {ADD_TYPES.map((t) => {
          const color = TINTS[t.key].main;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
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
                  <Text style={{ color: c.textSecondary, fontSize: 14, marginTop: 2 }}>{t.hint}</Text>
                </View>
              </Glass>
            </Pressable>
          );
        })}
      </View>

      {canScan ? (
        <Pressable
          onPress={() => {
            onScan();
          }}
          accessibilityRole="button"
          accessibilityLabel="Escanear código de barras"
          style={({ pressed }) => ({ marginBottom: 26, transform: [{ scale: pressed ? 0.97 : 1 }] })}
        >
          <Glass radius={24} contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
            <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="scan" size={26} color="#fff" strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Escanear código de barras</Text>
              <Text style={{ color: c.textSecondary, fontSize: 14, marginTop: 2 }}>Rellena la ficha de manera automática con los datos básicos</Text>
            </View>
            <Icon name="next" size={18} color={c.textTertiary} />
          </Glass>
        </Pressable>
      ) : null}

      {rows.length > 0 && (
        <Group header="Repetir una reciente · solo la bebida" footer="Se añade con la fecha de hoy.">
          {rows.map((d) => (
            <Row
              key={sameRow(d)}
              icon={d.type}
              iconColor={TINTS[d.type].main}
              title={drinkTitle(d)}
              subtitle={[typeInfo(d.type).label, ...drinkMeta(d).slice(0, 2), dayHeader(d.date)].join(' · ')}
              right={<RepeatMark color={TINTS[d.type].main} n={hit.row === sameRow(d) ? hit.n : 0} />}
              haptic
              onPress={() => again(d)}
            />
          ))}
        </Group>
      )}
    </Screen>
  );
}
