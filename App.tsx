import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AddScreen from './src/screens/AddScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StatsScreen from './src/screens/StatsScreen';
import { todayStr } from './src/dates';
import { loadDrinks, saveDrinks } from './src/storage';
import { colors, MAX_WIDTH } from './src/theme';
import { makeId } from './src/types';
import type { Drink } from './src/types';

type Tab = 'add' | 'history' | 'stats' | 'settings';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'add', label: 'Añadir', icon: '➕' },
  { key: 'history', label: 'Historial', icon: '📜' },
  { key: 'stats', label: 'Estadísticas', icon: '📊' },
  { key: 'settings', label: 'Ajustes', icon: '⚙️' },
];

// Márgenes de seguridad (notch / barra de gestos). En la web usamos las variables CSS env().
const topInset: any = Platform.select<number | string>({
  ios: 54,
  android: RNStatusBar.currentHeight ?? 28,
  default: 'env(safe-area-inset-top, 0px)',
});
const bottomInset: any = Platform.select<number | string>({
  ios: 22,
  android: 10,
  default: 'env(safe-area-inset-bottom, 0px)',
});

export default function App() {
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('add');
  const [editing, setEditing] = useState<Drink | null>(null);

  useEffect(() => {
    loadDrinks().then((d) => {
      setDrinks(d);
      setLoaded(true);
    });
  }, []);

  // Guardamos tras cada cambio, pero nunca antes de haber cargado (evita pisar los datos con una lista vacía).
  useEffect(() => {
    if (loaded) void saveDrinks(drinks);
  }, [drinks, loaded]);

  const saveDrink = useCallback(
    (drink: Drink) => {
      setDrinks((prev) => {
        const exists = prev.some((d) => d.id === drink.id);
        return exists ? prev.map((d) => (d.id === drink.id ? drink : d)) : [...prev, drink];
      });
      if (editing) {
        setEditing(null);
        setTab('history');
      }
    },
    [editing],
  );

  const repeatDrink = useCallback((d: Drink) => {
    setDrinks((prev) => [...prev, { ...d, id: makeId(), date: todayStr(), createdAt: Date.now() }]);
  }, []);

  const deleteDrink = useCallback((id: string) => {
    setDrinks((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const startEdit = useCallback((d: Drink) => {
    setEditing(d);
    setTab('add');
  }, []);

  const goTo = (t: Tab) => {
    if (t !== 'add') setEditing(null);
    setTab(t);
  };

  return (
    <View style={[styles.root, { paddingTop: topInset }]}>
      <StatusBar style="light" />
      <View style={styles.column}>
        <View style={{ flex: 1 }}>
          {!loaded ? null : tab === 'add' ? (
            <AddScreen drinks={drinks} editing={editing} onSave={saveDrink} onCancelEdit={() => { setEditing(null); setTab('history'); }} />
          ) : tab === 'history' ? (
            <HistoryScreen drinks={drinks} onEdit={startEdit} onRepeat={repeatDrink} onDelete={deleteDrink} />
          ) : tab === 'stats' ? (
            <StatsScreen drinks={drinks} />
          ) : (
            <SettingsScreen
              drinks={drinks}
              onImport={(imported) => setDrinks((prev) => [...prev, ...imported])}
              onClear={() => setDrinks([])}
            />
          )}
        </View>

        <View style={[styles.tabBar, { paddingBottom: bottomInset }]}>
          {TABS.map((t) => (
            <Pressable key={t.key} style={styles.tab} onPress={() => goTo(t.key)} accessibilityRole="tab">
              <Text style={{ fontSize: 20, opacity: tab === t.key ? 1 : 0.5 }}>{t.icon}</Text>
              <Text style={[styles.tabLabel, tab === t.key && { color: colors.accent, fontWeight: '700' }]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  tabLabel: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
