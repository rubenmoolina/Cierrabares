import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GlassBackground } from './src/components/Glass';
import { TabBar } from './src/components/TabBar';
import type { Tab } from './src/components/TabBar';
import { Toast } from './src/components/Toast';
import type { ToastData } from './src/components/Toast';
import AddScreen from './src/screens/AddScreen';
import AddSheet from './src/screens/AddSheet';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import type { SummaryFocus } from './src/screens/SummaryScreen';
import { todayStr } from './src/dates';
import { disableSummaryNotifications, enableSummaryNotifications } from './src/notifications';
import { loadDrinks, loadSeen, loadSettings, saveDrinks, saveSeen, saveSettings } from './src/storage';
import { pendingSummaries } from './src/summaries';
import type { PendingSummary } from './src/summaries';
import { MAX_WIDTH, TINTS, useTheme } from './src/theme';
import { drinkTitle, makeId } from './src/types';
import type { Drink, DrinkType } from './src/types';
import { notify } from './src/dialog';

export default function App() {
  const { c, isDark } = useTheme();
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('add');
  const [sheetType, setSheetType] = useState<DrinkType | null>(null);
  const [editing, setEditing] = useState<Drink | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [notificationsOn, setNotificationsOn] = useState(false);
  const [focus, setFocus] = useState<SummaryFocus | null>(null);
  const announced = useRef(false);
  const toastId = useRef(0);

  useEffect(() => {
    (async () => {
      const [d, s, st] = await Promise.all([loadDrinks(), loadSeen(), loadSettings()]);
      setDrinks(d);
      setSeen(s);
      setNotificationsOn(st.notifications);
      setLoaded(true);
    })();
  }, []);

  // Guardamos tras cada cambio, pero nunca antes de haber cargado (evita pisar los datos con una lista vacía).
  useEffect(() => {
    if (loaded) void saveDrinks(drinks);
  }, [drinks, loaded]);

  const showToast = useCallback((t: Omit<ToastData, 'id'>) => {
    toastId.current += 1;
    setToast({ ...t, id: toastId.current });
  }, []);

  const pending: PendingSummary[] = loaded ? pendingSummaries(drinks, new Date(), seen) : [];

  const markSeen = useCallback((key: string) => {
    setSeen((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      void saveSeen(next);
      return next;
    });
  }, []);

  const openSummary = useCallback((p: PendingSummary) => {
    setFocus({ kind: p.kind, anchor: p.anchor, nonce: Date.now() });
    setTab('summary');
  }, []);

  // Al abrir la app, un aviso por el resumen más importante que aún no has visto.
  useEffect(() => {
    if (!loaded || announced.current || pending.length === 0) return;
    announced.current = true;
    const p = pending[0];
    showToast({ title: p.title, text: p.text, icon: p.kind === 'year' ? 'sparkle' : 'chart', color: c.accent, sticky: true, onPress: () => openSummary(p) });
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const addDrink = useCallback(
    (d: Drink) => {
      setDrinks((prev) => [...prev, d]);
      showToast({
        title: 'Añadida',
        text: drinkTitle(d),
        icon: d.type,
        color: TINTS[d.type].main,
        actionLabel: 'Deshacer',
        onAction: () => setDrinks((prev) => prev.filter((x) => x.id !== d.id)),
      });
    },
    [showToast],
  );

  const saveFromSheet = useCallback(
    (d: Drink) => {
      if (editing) {
        setDrinks((prev) => prev.map((x) => (x.id === d.id ? d : x)));
        showToast({ title: 'Guardado', text: drinkTitle(d), icon: d.type, color: TINTS[d.type].main });
      } else {
        addDrink(d);
      }
      setSheetType(null);
      setEditing(null);
    },
    [editing, addDrink, showToast],
  );

  const repeat = useCallback(
    (d: Drink) => addDrink({ ...d, id: makeId(), date: todayStr(), createdAt: Date.now() }),
    [addDrink],
  );

  const remove = useCallback(
    (d: Drink) => {
      setDrinks((prev) => prev.filter((x) => x.id !== d.id));
      showToast({ title: 'Borrada', text: drinkTitle(d), icon: 'trash', color: c.danger, actionLabel: 'Deshacer', onAction: () => setDrinks((prev) => [...prev, d]) });
    },
    [showToast, c.danger],
  );

  const closeSheet = useCallback(() => {
    setSheetType(null);
    setEditing(null);
  }, []);

  const toggleNotifications = useCallback(
    async (on: boolean) => {
      if (on) {
        const r = await enableSummaryNotifications();
        if (r !== 'ok') {
          notify('No se han activado', r === 'denied' ? 'Permite las notificaciones de Cuenta Copas en los ajustes del móvil.' : 'Los avisos del móvil no están disponibles en la web.');
          return false;
        }
      } else {
        await disableSummaryNotifications();
      }
      setNotificationsOn(on);
      void saveSettings({ notifications: on });
      return true;
    },
    [],
  );

  const accent = sheetType ? TINTS[sheetType].main : c.accent;

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <GlassBackground tint={sheetType} />

      <View style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH }}>
          {!loaded ? null : tab === 'add' ? (
            <AddScreen drinks={drinks} onPick={(t) => { setEditing(null); setSheetType(t); }} onRepeat={repeat} />
          ) : tab === 'history' ? (
            <HistoryScreen drinks={drinks} onEdit={(d) => { setEditing(d); setSheetType(d.type); }} onRepeat={repeat} onDelete={remove} />
          ) : tab === 'summary' ? (
            <SummaryScreen drinks={drinks} focus={focus} onViewed={markSeen} />
          ) : (
            <SettingsScreen
              drinks={drinks}
              notificationsOn={notificationsOn}
              onToggleNotifications={toggleNotifications}
              onImport={(imported) => setDrinks((prev) => [...prev, ...imported])}
              onClear={() => setDrinks([])}
            />
          )}
        </View>
      </View>

      <TabBar tab={tab} onChange={setTab} accent={accent} badge={pending.length > 0 && tab !== 'summary' ? 'summary' : null} />
      <AddSheet type={sheetType} editing={editing} onClose={closeSheet} onSave={saveFromSheet} />
      <Toast toast={toast} onDismiss={(id) => setToast((cur) => (cur?.id === id ? null : cur))} />
    </View>
  );
}
