import React, { createContext, useContext, useMemo } from 'react';
import { Dimensions, Keyboard, Platform, StatusBar, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Única fuente de los márgenes de seguridad (barra de estado, muesca, barra de botones o de gestos).
 * - Web: variables CSS env(), que el navegador actualiza solo.
 * - Android e iOS nativo: medidas reales y en vivo del sistema, que cambian al girar, plegar o cambiar el zoom de pantalla.
 * Toda pantalla, hoja o aviso debe usar `useInsets()`; ningún número a mano.
 */
interface Raw {
  top: number;
  bottom: number;
}
const Ctx = createContext<Raw>({ top: 0, bottom: 0 });

function Bridge({ children }: { children: React.ReactNode }) {
  const i = useSafeAreaInsets();
  const v = useMemo<Raw>(() => ({ top: i.top, bottom: i.bottom }), [i.top, i.bottom]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function InsetsProvider({ children }: { children: React.ReactNode }) {
  if (Platform.OS === 'web') return <>{children}</>;
  return (
    <SafeAreaProvider>
      <Bridge>{children}</Bridge>
    </SafeAreaProvider>
  );
}

export interface Insets {
  top: number;
  bottom: number;
  /** Margen superior: lo que ocupa el sistema arriba más `extra`. */
  pt: (extra?: number) => number | string;
  /** Margen inferior: lo que ocupa el sistema abajo (barra de botones o gestos) más `extra`. */
  pb: (extra?: number) => number | string;
}

/**
 * Respaldo para Android: algunos móviles (Xiaomi/MIUI, Samsung con 3 botones) no declaran la altura de la barra de botones
 * y la app se dibuja por debajo. En ese caso la ventana mide menos que la pantalla real; la diferencia es esa barra.
 * Se descarta lo que sea solo la barra de estado y lo que no tenga sentido (menos de 20 o más de 80 dp).
 */
/** Margen inferior mínimo en Android (dp): la altura típica de la barra de gestos. */
export const ANDROID_MIN_BOTTOM = 16;

export function androidNavGuess(screenH: number, windowH: number): number {
  if (Platform.OS !== 'android') return 0;
  const diff = Math.round(screenH - windowH);
  const sb = Math.round(StatusBar.currentHeight ?? 0);
  if (diff < 20) return 0;
  if (sb && Math.abs(diff - sb) <= 6) return 0;
  if (diff <= 80) return diff;
  const rest = diff - sb;
  return rest >= 20 && rest <= 80 ? rest : 0;
}

/**
 * Medida de la ventana que solo avisa cuando cambia ella. En la web `useWindowDimensions` salta también cada vez que el
 * teclado encoge la ventana, y redibujaba la app entera en plena animación.
 */
function useWebMeasure(read: () => number): number {
  return React.useSyncExternalStore(
    (fn) => {
      const g = globalThis as any;
      g.addEventListener?.('resize', fn);
      return () => g.removeEventListener?.('resize', fn);
    },
    read,
    read,
  );
}

/** Ancho de la ventana, sin redibujar cuando lo que cambia es el alto. */
export const useWinWidth: () => number =
  Platform.OS === 'web' ? () => useWebMeasure(() => (globalThis as any).innerWidth ?? 0) : () => useWindowDimensions().width;

const WEB_INSETS: Insets = {
  top: 0,
  bottom: 0,
  pt: (e = 0) => `calc(env(safe-area-inset-top, 0px) + ${e}px)`,
  pb: (e = 0) => `calc(env(safe-area-inset-bottom, 0px) + ${e}px)`,
};

export const useInsets: () => Insets = Platform.OS === 'web' ? () => WEB_INSETS : useNativeInsets;

function useNativeInsets(): Insets {
  const { top, bottom } = useContext(Ctx);
  const win = useWindowDimensions();
  const guess = androidNavGuess(Dimensions.get('screen').height, win.height);
  return useMemo<Insets>(() => {
    // Android: si el sistema no da la altura de la barra de estado, se usa la del propio sistema como respaldo.
    const t = Math.max(top, Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0);
    // Margen mínimo en Android: hay móviles (Xiaomi HyperOS, Samsung One UI) que declaran 0 con la barra puesta; nunca se pega al borde.
    const b = Math.max(bottom, guess, Platform.OS === 'android' ? ANDROID_MIN_BOTTOM : 0);
    return { top: t, bottom: b, pt: (e = 0) => t + e, pb: (e = 0) => b + e };
  }, [top, bottom, guess]);
}

export interface KeyboardBox {
  /** Altura que tapa el teclado. 0 si no hay. */
  kb: number;
  /** Zona realmente visible (web): arriba y alto respecto a la ventana de la página, por debajo de la barra de estado. */
  top: number;
  height: number;
}

/** Margen superior seguro (barra de estado / isla) en la web, en píxeles. 0 en un navegador normal. */
function webSafeTop(): number {
  try {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(d);
    const v = parseFloat(getComputedStyle(d).paddingTop) || 0;
    d.remove();
    return Math.round(v);
  } catch {
    return 0;
  }
}

/**
 * Teclado que tapa la pantalla y zona visible. La hoja de añadir se coloca justo en esa zona
 * para que lo que escribes no se mueva ni quede tapado.
 * - Web: visualViewport. En iPhone el teclado no cambia la ventana, solo la vista; además Safari desplaza la página,
 *   por eso se usa la posición real de la zona visible (offsetTop) y no solo el alto.
 * - Móvil: eventos del teclado; en Android se mide contra la ventana real por si el sistema ya la redimensiona.
 */
/** Alto de la app sin contar el teclado. En la web, el de la ventana encoge mientras se escribe y no sirve para medir. */
export const useAppHeight: () => number =
  Platform.OS === 'web'
    ? () => useWebMeasure(() => (globalThis as any).document?.getElementById('root')?.clientHeight || (globalThis as any).innerHeight || 0)
    : () => useWindowDimensions().height;

const NONE: KeyboardBox & { typing: boolean } = { kb: 0, top: 0, height: 0, typing: false };
let web = NONE;
const watchers = new Set<() => void>();
let started = false;
/** Tiempo sin cambios para dar por quieto el teclado. */
const STILL_MS = 70;

/** ¿Hay teclado abierto ahora mismo? (web) */
export const keyboardOpen = (): boolean => web.kb > 0;

const focusedField = (): HTMLElement | null => {
  const ae = (globalThis as any).document?.activeElement as HTMLElement | null;
  return ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && (ae as HTMLInputElement).type !== 'checkbox' ? ae : null;
};

/**
 * Cuánto ha subido Safari la app al abrir el teclado. Puede contarlo la vista (`offsetTop`), la posición de la app o,
 * como en el iPhone, las dos cosas a la vez con el mismo valor: por eso se coge el mayor y no se suman.
 */
export function pageShift(): number {
  const g = globalThis as any;
  const base = g.document?.getElementById('root')?.getBoundingClientRect().top ?? 0;
  return Math.max(0, g.visualViewport?.offsetTop ?? 0, -base);
}

/** Zona que se ve por encima del teclado, en las mismas coordenadas que da `getBoundingClientRect`. */
export function visibleZone(): { top: number; bottom: number } {
  const g = globalThis as any;
  const base = g.document?.getElementById('root')?.getBoundingClientRect().top ?? 0;
  const top = pageShift() + Math.min(0, base);
  return { top, bottom: top + (g.visualViewport?.height ?? g.innerHeight) };
}

function publish(next: typeof NONE) {
  if (next.kb === web.kb && next.top === web.top && next.height === web.height && next.typing === web.typing) return;
  web = next;
  watchers.forEach((fn) => fn());
}

/** Se mide una sola vez para toda la app: la hoja, sus botones y su altura cambian en el mismo instante, no uno detrás de otro. */
function startWatching() {
  if (started) return;
  started = true;
  const g = globalThis as any;
  const vv = g.visualViewport;
  const doc = g.document;
  // Altura de la ventana sin teclado. En iPhone `innerHeight` puede venir ya encogida cuando el campo es el último de la
  // ficha (Notas) y Safari sube la página: restar con ella daba 0 y parecía que no había teclado.
  let full = g.innerHeight as number;
  let width = g.innerWidth as number;
  let lastVisible = 0;
  let waiting: any;
  let waitingSince = 0;
  let safeTop: number | null = null;
  const measure = () => {
    clearTimeout(waiting);
    waitingSince = 0;
    if (g.innerWidth !== width) {
      safeTop = null;
      width = g.innerWidth;
      full = g.innerHeight; // se ha girado la pantalla
      lastVisible = 0;
    }
    // Sin un campo enfocado no hay teclado: al pulsar «Listo» la hoja se recoloca ya, sin esperar a que termine de bajar.
    if (!focusedField()) {
      full = Math.max(full, g.innerHeight);
      return publish(NONE);
    }
    if (!vv) return;
    full = Math.max(full, g.innerHeight);
    const shift = Math.round(pageShift());
    let visible = Math.round(vv.height);
    // Página subida sin que la vista diga que ha encogido: el teclado está, así que se usa la última altura conocida.
    if (full - visible <= 120 && shift > 60) visible = lastVisible || Math.round(full * 0.54);
    if (full - visible > 120) {
      lastVisible = visible;
      // La altura visible ya descuenta la barra de autorrelleno. La hoja empieza por debajo de la barra de estado.
      const safe = (safeTop ??= webSafeTop());
      publish({ kb: Math.round(full - visible), top: shift + safe, height: visible - safe, typing: true });
    } else if (web.kb) publish({ ...NONE, typing: web.typing });
  };
  /**
   * Safari abre el teclado a pasitos y avisa en cada uno. Se espera a que se quede quieto y la hoja hace un solo
   * movimiento; antes empezaba uno nuevo con cada aviso y de ahí venían los tirones.
   */
  const measureWhenStill = () => {
    if (!focusedField()) return measure();
    const now = Date.now();
    if (!waitingSince) waitingSince = now;
    clearTimeout(waiting);
    waiting = setTimeout(measure, Math.max(0, Math.min(STILL_MS, waitingSince + 450 - now)));
  };
  let late: any;
  doc?.addEventListener?.('focusin', () => {
    // Safari tarda en encoger la zona visible tras enfocar: se vuelve a mirar varias veces.
    [60, 250, 600, 1200].forEach((ms) => setTimeout(measureWhenStill, ms));
    clearTimeout(late);
    // Teclado que no se detecta (o uno físico): pasado un momento se enseña «Listo» igualmente.
    late = setTimeout(() => focusedField() && !web.typing && publish({ ...web, typing: true }), 700);
  });
  // Al pasar de un campo a otro hay un instante sin foco: se espera un poco antes de darlo por cerrado.
  doc?.addEventListener?.('focusout', () => setTimeout(measure, 40));
  vv?.addEventListener('resize', measureWhenStill);
  vv?.addEventListener('scroll', measureWhenStill);
}

function useWebKeyboard() {
  return React.useSyncExternalStore(
    (fn) => {
      startWatching();
      watchers.add(fn);
      return () => watchers.delete(fn);
    },
    () => web,
    () => web,
  );
}

/** Avisa la próxima vez que cambie el teclado (web). Devuelve cómo dejar de escuchar. */
export function onKeyboardChange(fn: () => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}

function useNativeKeyboard(): KeyboardBox {
  const [box, setBox] = React.useState<KeyboardBox>({ kb: 0, top: 0, height: 0 });
  React.useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      const win = Dimensions.get('window').height;
      const kb = Platform.OS === 'ios' ? e.endCoordinates.height : Math.max(0, Math.round(win - e.endCoordinates.screenY));
      setBox({ kb, top: 0, height: win - kb });
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setBox({ kb: 0, top: 0, height: 0 }));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return box;
}

export const useKeyboardBox: () => KeyboardBox = Platform.OS === 'web' ? useWebKeyboard : useNativeKeyboard;

/** En la web: ¿se está escribiendo en un campo? */
export const useTyping: () => boolean = Platform.OS === 'web' ? () => useWebKeyboard().typing : () => false;
