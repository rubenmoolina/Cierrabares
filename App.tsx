import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GlassBackground } from './src/components/Glass';
import { Pager } from './src/components/Pager';
import { Scanner } from './src/components/Scanner';
import { ShareSheet, StoryViewer } from './src/components/Share';
import type { ShareData } from './src/components/Share';
import { TABS, TabBar } from './src/components/TabBar';
import { Toast } from './src/components/Toast';
import type { ToastData } from './src/components/Toast';
import AddScreen from './src/screens/AddScreen';
import AddSheet from './src/screens/AddSheet';
import type { Prefill } from './src/screens/AddSheet';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import type { SummaryFocus } from './src/screens/SummaryScreen';
import { lookupBarcode } from './src/barcode';
import { ONLY_ALCOHOL, servingMl } from './src/limits';
import { loadExtraCatalog } from './src/catalog/remote';
import { shouldAskBackup, unsavedDrinks } from './src/backup';
import type { BackupState } from './src/backup';
import { toCsv } from './src/csv';
import { exportCsv } from './src/exportFile';
import { todayStr } from './src/dates';
import { disableSummaryNotifications, enableSummaryNotifications } from './src/notifications';
import { onStorageIssue, loadAscoSeen, loadBackupState, loadDrinks, loadSeen, loadSettings, saveAscoSeen, saveBackupState, saveDrinks, saveSeen, saveSettings } from './src/storage';
import type { Settings } from './src/storage';
import { AscoPopup } from './src/components/Asco';
import { IMPORT_PHRASES, addPhrase, pickPhrase } from './src/phrases';
import type { ImportReport } from './src/importReport';
import { freshCards, pruneSeen, rankFor, summarize } from './src/asco';
import type { Rank } from './src/asco';
import type { EarnedCard } from './src/asco';
import { currentNight } from './src/nights';
import { dropEarlySeen, pendingSummaries } from './src/summaries';
import type { PendingSummary } from './src/summaries';
import { TINTS, MAX_WIDTH, useTheme } from './src/theme';
import { drinkTitle, makeId } from './src/types';
import type { Drink, DrinkType } from './src/types';
import { notify } from './src/dialog';

import { InsetsProvider } from './src/insets';

export default function App() {
  return (
    <InsetsProvider>
      <Main />
    </InsetsProvider>
  );
}

function Main() {
  const { c, isDark } = useTheme();
  // Web: el fondo del documento tiene el color de la app (Safari tiñe de ahí la barra de estado).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = c.bg;
    document.body.style.backgroundColor = c.bg;
    let fs = document.getElementById('cc-font') as HTMLStyleElement | null;
    if (!fs) { fs = document.createElement('style'); fs.id = 'cc-font'; document.head.appendChild(fs); }
    fs.textContent = [700, 800].map((w) => `@font-face{font-family:'Poppins';font-weight:${w};font-display:swap;src:url(./fonts/poppins-latin-${w}-normal.woff2) format('woff2')}`).join('');
    let st = document.getElementById('cc-focus') as HTMLStyleElement | null;
    if (!st) { st = document.createElement('style'); st.id = 'cc-focus'; document.head.appendChild(st); }
    st.textContent = `input:not([aria-label]):focus-visible,textarea:focus-visible{outline:2px solid ${c.accent} !important;outline-offset:2px;border-radius:10px}`
      // Notas ocupa la tarjeta entera: el marco va por dentro (paralelo a sus esquinas) para que no se corte, y la línea gris de encima se esconde.
      + 'textarea:focus-visible{outline-offset:-6px;border-radius:22px}div:has(+ div textarea:focus-visible)>[data-linea]{opacity:0}';
  }, [c.bg, c.accent]);
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const tab = TABS[tabIndex].key;
  const [diarySheet, setDiarySheet] = useState(false);
  const [sheet, setSheet] = useState<{ type: DrinkType; prefill?: Prefill } | null>(null);
  const sheetType = sheet?.type ?? null;
  const [scanOpen, setScanOpen] = useState(false);
  const [share, setShare] = useState<{ data: ShareData | null; open: boolean; story: boolean }>({ data: null, open: false, story: false });
  const [editing, setEditing] = useState<Drink | null>(null);
  // Posición continua del pager (0 = Añadir … 3 = Ajustes). La comparten la barra y las páginas.
  const pos = useRef(new Animated.Value(0)).current;
  const native = Platform.OS !== 'web';
  const goTo = useCallback(
    (i: number, velocity = 0) => {
      // Primero arranca el movimiento; la página nueva se prepara en segundo plano para no retrasarlo.
      Animated.spring(pos, { toValue: i, velocity, stiffness: 190, damping: 23, mass: 1, useNativeDriver: native }).start();
      startTransition(() => setTabIndex(i));
    },
    [pos, native],
  );
  const stopPager = useCallback(() => pos.stopAnimation(), [pos]);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [notificationsOn, setNotificationsOn] = useState(false);
  const [settings, setSettings] = useState<Settings>({ notifications: false, asco: true, weekendStart: 4, haptics: true });
  const ascoSeen = useRef<string[]>([]);
  const [popup, setPopup] = useState<EarnedCard[] | null>(null);
  const [rankUp, setRankUp] = useState<Rank | null>(null);
  const [backup, setBackup] = useState<BackupState>({ at: 0, askedAt: 0 });
  const [focus, setFocus] = useState<SummaryFocus | null>(null);
  const announced = useRef(false);
  const toastId = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const drinksRef = useRef(drinks);
  drinksRef.current = drinks;

  useEffect(() => {
    (async () => {
      const [d, s, st, as, bk] = await Promise.all([loadDrinks(), loadSeen(), loadSettings(), loadAscoSeen(), loadBackupState()]);
      setBackup(bk);
      setDrinks(d);
      setSeen(dropEarlySeen(s, new Date()));
      setNotificationsOn(st.notifications);
      setSettings(st);
      ascoSeen.current = as;
      setLoaded(true);
    })();
    // Catálogo extra: usa el guardado al momento y busca novedades sin bloquear nada.
    loadExtraCatalog();
  }, []);

  // Con los datos cargados y la primera pantalla pintada, el logo de arranque (solo en la web) se abre y deja ver la app.
  useEffect(() => {
    if (!loaded || Platform.OS !== 'web') return;
    requestAnimationFrame(() => requestAnimationFrame(() => (window as unknown as { __ccReady?: () => void }).__ccReady?.()));
  }, [loaded]);

  // Guardamos tras cada cambio, pero nunca antes de haber cargado (evita pisar los datos con una lista vacía).
  useEffect(() => {
    if (loaded) void saveDrinks(drinks);
  }, [drinks, loaded]);

  const showToast = useCallback((t: Omit<ToastData, 'id'>) => {
    toastId.current += 1;
    setToast({ ...t, id: toastId.current });
  }, []);

  // Avisos si los datos guardados estaban dañados o si no se puede guardar.
  useEffect(
    () =>
      onStorageIssue((issue) => {
        const text = {
          'read-failed': ['No he podido abrir tus bebidas', 'Siguen guardadas. Cierra la app y vuelve a abrirla. Lo que apuntes ahora no se guardará, para no pisar lo que tenías.'],
          corrupt: ['No he podido leer tus datos guardados', 'Se ha guardado una copia en este dispositivo. Si faltan bebidas, no añadas más y pásasela a quien te ayuda con la app.'],
          'unreadable-entries': ['Algunas bebidas no se han podido leer', 'Se ha guardado una copia por si hace falta recuperarlas.'],
          'save-failed': ['No se está guardando', 'El almacenamiento está lleno o bloqueado. Exporta una copia desde Ajustes para no perder tus bebidas.'],
        }[issue];
        // Aviso a pantalla completa: un cartel de resumen no debe taparlo.
        setTimeout(() => notify(text[0], text[1]), 700);
      }),
    [],
  );

  const pending: PendingSummary[] = useMemo(() => (loaded ? pendingSummaries(drinks, new Date(), seen) : []), [loaded, drinks, seen]);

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
    goTo(2);
  }, [goTo]);

  const patchBackup = useCallback((patch: Partial<BackupState>) => {
    setBackup((cur) => {
      const next = { ...cur, ...patch };
      void saveBackupState(next);
      return next;
    });
  }, []);

  /** Saca la copia por el menú de compartir (Archivos, iCloud, correo…). Solo cuenta como guardada si se elige un destino. */
  const saveCopy = useCallback(async () => {
    const at = Date.now();
    const list = drinksRef.current;
    if (!list.length) return notify('Nada que exportar', 'Todavía no has añadido ninguna bebida.');
    if (!(await exportCsv(toCsv(list), `cierrabares-${todayStr()}.csv`))) return;
    patchBackup({ at });
    showToast({ title: 'Copia guardada', text: `${list.length === 1 ? 'Va 1 bebida' : `Van ${list.length} bebidas`}. Para recuperarla: Ajustes, «Importar copia».`, icon: 'check', color: c.ok });
  }, [patchBackup, showToast, c.ok]);

  // Al abrir la app, un aviso (una sola vez) por el resumen más importante que aún no has visto.
  useEffect(() => {
    if (!loaded || announced.current) return;
    // Cada resumen avisa una sola vez (clave «a:…»); la insignia de Resumen sigue hasta que lo abres.
    const p = pending.find((x) => !seen.includes('a:' + x.key));
    if (!p) {
      // Sin resúmenes que anunciar, se recuerda la copia si hace falta (como mucho una vez por semana).
      const now = Date.now();
      if (!shouldAskBackup(drinks, backup, now)) return;
      announced.current = true;
      patchBackup({ askedAt: now });
      showToast({
        title: `${unsavedDrinks(drinks, backup).length} bebidas sin copia`,
        text: 'Solo están en este móvil: si borras la app o lo cambias, se pierden.',
        icon: 'download',
        color: c.accent,
        sticky: true,
        actionLabel: 'Guardar copia',
        onAction: () => void saveCopy(),
      });
      return;
    }
    announced.current = true;
    markSeen('a:' + p.key);
    showToast({ title: p.title, text: p.text, icon: p.kind === 'year' ? 'play' : 'chart', color: c.accent, sticky: true, onPress: () => openSummary(p) });
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // Si se borran bebidas, las tarjetas de esas noches dejan de estar «ya avisadas»: al volver a apuntarlas, vuelven a salir.
  useEffect(() => {
    if (!loaded) return;
    const kept = pruneSeen(drinks, ascoSeen.current);
    if (kept.length !== ascoSeen.current.length) {
      ascoSeen.current = kept;
      void saveAscoSeen(kept);
    }
  }, [drinks, loaded]);

  const addDrink = useCallback(
    (d: Drink) => {
      setDrinks((prev) => {
        const next = [...prev, d];
        // Ascómetro: ¿esta bebida desbloquea alguna tarjeta nueva de esta noche?
        if (settingsRef.current.asco) {
          const night = currentNight(new Date());
          const fresh = freshCards(next, night, ascoSeen.current);
          if (fresh.length) {
            ascoSeen.current = [...ascoSeen.current, ...fresh.map((e) => `${night}:${e.card.id}`)];
            void saveAscoSeen(ascoSeen.current);
            const before = rankFor(summarize(prev).points).index;
            const after = rankFor(summarize(next).points);
            setTimeout(() => {
              setRankUp(after.index > before ? after.rank : null);
              setPopup(fresh);
            }, 700);
          }
        }
        return next;
      });
      showToast({
        title: 'Añadida',
        text: drinkTitle(d),
        detail: addPhrase(),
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
      setSheet(null);
      setEditing(null);
    },
    [editing, addDrink, showToast],
  );

  const repeat = useCallback(
    (d: Drink) => addDrink({ ...d, id: makeId(), date: todayStr(), createdAt: Date.now() }),
    [addDrink],
  );
  // «Repetir una reciente» puede ser de hace semanas: va solo la bebida. «Repetir último» sí lo copia todo (misma fiesta, mismo sitio).
  const repeatPlain = useCallback((d: Drink) => repeat({ ...d, notes: undefined, rating: undefined, place: undefined }), [repeat]);

  const remove = useCallback(
    (d: Drink) => {
      setDrinks((prev) => prev.filter((x) => x.id !== d.id));
      showToast({ title: 'Borrada', text: drinkTitle(d), icon: 'trash', color: c.danger, actionLabel: 'Deshacer', onAction: () => setDrinks((prev) => [...prev, d]) });
    },
    [showToast, c.danger],
  );

  const changeSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((cur) => {
      const n = { ...cur, ...patch };
      void saveSettings(n);
      return n;
    });
  }, []);

  const onImported = useCallback(
    (r: ImportReport) => {
      if (r.fresh.length) {
        // Móvil recién estrenado: lo que entra viene de una copia, así que no está «sin guardar».
        if (!drinksRef.current.length) patchBackup({ at: Date.now() });
        setDrinks((prev) => [...prev, ...r.fresh]);
      }
      showToast({
        title: r.title,
        detail: [r.text, ...r.notes, pickPhrase(IMPORT_PHRASES[r.kind])].join('\n'),
        icon: r.kind === 'ok' ? 'check' : r.kind === 'same' ? 'info' : 'x',
        color: r.kind === 'ok' ? c.ok : r.kind === 'same' ? c.accent : c.danger,
        // Si hay algo que leer con calma, se queda hasta que lo cierres.
        sticky: r.kind === 'bad' || r.notes.length > 0,
      });
    },
    [patchBackup, showToast, c.ok, c.accent, c.danger],
  );

  const closeSheet = useCallback(() => {
    setSheet(null);
    setEditing(null);
  }, []);

  const toggleNotifications = useCallback(
    async (on: boolean) => {
      if (on) {
        const r = await enableSummaryNotifications();
        if (r !== 'ok') {
          notify('No se han activado', r === 'denied' ? 'Permite las notificaciones de Cierrabares en los ajustes del móvil.' : 'Los avisos del móvil no están disponibles en la web.');
          return false;
        }
      } else {
        await disableSummaryNotifications();
      }
      setNotificationsOn(on);
      setSettings((cur) => {
        const n = { ...cur, notifications: on };
        void saveSettings(n);
        return n;
      });
      return true;
    },
    [],
  );

  // Última bebida de la categoría abierta, para «Repetir último».
  const lastOfType = useMemo(() => {
    if (!sheetType) return undefined;
    let best: Drink | undefined;
    for (const d of drinks) {
      if (d.type !== sheetType) continue;
      if (!best || d.date > best.date || (d.date === best.date && d.createdAt > best.createdAt)) best = d;
    }
    return best;
  }, [drinks, sheetType]);
  const accent = sheetType ? TINTS[sheetType].main : c.accent;

  // Escáner del acceso directo: lee el código, lo busca y abre la ficha ya clasificada.
  const openScan = useCallback(() => setScanOpen(true), []);

  const onScanned = useCallback(
    async (raw: string) => {
      setScanOpen(false);
      const code = raw.replace(/\D/g, '');
      showToast({ title: 'Buscando el código…', text: code, icon: 'scan', color: c.accent });
      const r = await lookupBarcode(code);
      if (r.status === 'found' && r.soft) {
        showToast({ title: 'Eso no se apunta', text: `${[r.brand, r.product].filter(Boolean).join(' ')}: ${ONLY_ALCOHOL}`, icon: 'info', color: c.accent });
        return;
      }
      setEditing(null);
      if (r.status === 'found') {
        const serving = servingMl(r.type, r.ml);
        setSheet({ type: r.type, prefill: { brand: r.brand, product: r.product, variety: r.variety, abv: r.abv, ml: serving.ml, can: r.can, barcode: code, note: `Detectado por el código de barras. Revisa los datos antes de añadir.${serving.note}` } });
      } else {
        setSheet({
          type: 'otros',
          prefill: { barcode: code, note: r.status === 'not-found' ? 'No tengo ese código. Elige la categoría y rellena la ficha a mano; el código se guarda igualmente.' : 'No he podido consultar internet. Elige la categoría y rellena la ficha a mano.' },
        });
      }
    },
    [showToast, c.accent],
  );

  // Las pantallas solo se vuelven a dibujar si cambian sus datos: cambiar de pestaña, abrir una hoja o mostrar un aviso no las toca.
  const pages = useMemo(
    () =>
      !loaded
    ? []
    : [
        <AddScreen key="add" drinks={drinks} onPick={(t) => { setEditing(null); setSheet({ type: t }); }} onRepeat={repeatPlain} onScan={() => setScanOpen(true)} />,
        <HistoryScreen key="history" drinks={drinks} onEdit={(d) => { setEditing(d); setSheet({ type: d.type }); }} onRepeat={repeat} onDelete={remove} onSheet={setDiarySheet} />,
        <SummaryScreen key="summary" drinks={drinks} focus={focus} settings={settings} onViewed={markSeen} onShare={(data) => setShare({ data, open: true, story: false })} />,
        <SettingsScreen
          key="settings"
          drinks={drinks}
          notificationsOn={notificationsOn}
          settings={settings}
          onSettings={changeSettings}
          onToggleNotifications={toggleNotifications}
          backup={backup}
          onExport={() => void saveCopy()}
          onImported={onImported}
          onClear={() => setDrinks([])}
        />,
      ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loaded, drinks, focus, notificationsOn, settings, backup, saveCopy, patchBackup, changeSettings, repeat, repeatPlain, remove, markSeen, toggleNotifications, onImported],
  );

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <GlassBackground tint={sheetType} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH }}>
          {loaded ? <Pager pos={pos} index={tabIndex} pages={pages} onSwipeStart={stopPager} onSwipeEnd={goTo} /> : null}
        </View>
      </View>

      <TabBar pos={pos} index={tabIndex} onChange={goTo} onScrubStart={stopPager} onScrubEnd={goTo} onScan={openScan} accent={accent} badge={pending.length > 0 && tab !== 'summary' ? 'summary' : null} hidden={diarySheet} />
      <AddSheet
        type={sheetType}
        editing={editing}
        prefill={sheet?.prefill}
        lastOfType={lastOfType}
        history={drinks}
        onChangeType={(t) => setSheet((cur) => (cur ? { ...cur, type: t } : cur))}
        onClose={closeSheet}
        onSave={saveFromSheet}
        onRepeatLast={(d) => {
          repeat(d);
          closeSheet();
        }}
      />
      <ShareSheet
        open={share.open}
        data={share.data}
        onClose={() => setShare((s) => ({ ...s, open: false }))}
        onStory={() => setShare((s) => ({ ...s, open: false, story: true }))}
      />
      <StoryViewer open={share.story} data={share.data} onClose={() => setShare((s) => ({ ...s, story: false }))} />
      <Scanner open={scanOpen} onClose={() => setScanOpen(false)} onDetected={(code) => void onScanned(code)} />
      <AscoPopup cards={popup} rankUp={rankUp} onClose={() => setPopup(null)} onOpenSummary={() => goTo(2)} />
      <Toast toast={toast} onDismiss={(id) => setToast((cur) => (cur?.id === id ? null : cur))} />
    </View>
  );
}
