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

export function useInsets(): Insets {
  const { top, bottom } = useContext(Ctx);
  const win = useWindowDimensions();
  const guess = androidNavGuess(Dimensions.get('screen').height, win.height);
  return useMemo<Insets>(() => {
    if (Platform.OS === 'web') {
      return {
        top: 0,
        bottom: 0,
        pt: (e = 0) => `calc(env(safe-area-inset-top, 0px) + ${e}px)`,
        pb: (e = 0) => `calc(env(safe-area-inset-bottom, 0px) + ${e}px)`,
      };
    }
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
export function useKeyboardBox(): KeyboardBox {
  const [box, setBox] = React.useState<KeyboardBox>({ kb: 0, top: 0, height: 0 });
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      const vv = (globalThis as any).visualViewport;
      if (!vv) return;
      const update = () => {
        const inner = (globalThis as any).innerHeight;
        const rawPlain = Math.round(inner - vv.height - vv.offsetTop);
        // En iPhone, al abrirse el teclado Safari desplaza la pantalla (offsetTop sube) y la cuenta de arriba da 0:
        // si hay un campo de texto enfocado se mira solo cuánto se ha encogido la zona visible.
        const ae = (globalThis as any).document?.activeElement as HTMLElement | null;
        const typing = !!ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName);
        const raw = typing ? Math.max(rawPlain, Math.round(inner - vv.height)) : rawPlain;
        if (raw > 120) {
          // En iPhone la altura visible ya descuenta la barra de autorrelleno (medido en un iPhone real).
          // La hoja no debe invadir la barra de estado: se empieza por debajo de ella.
          const safe = webSafeTop();
          setBox({ kb: raw, top: Math.round(vv.offsetTop) + safe, height: Math.round(vv.height) - safe });
        } else setBox((b) => (b.kb === 0 ? b : { kb: 0, top: 0, height: 0 }));
      };
      update();
      const doc = (globalThis as any).document;
      // Safari tarda en encoger la zona visible tras enfocar: se vuelve a mirar varias veces.
      const onFocus = () => [60, 250, 600, 1200].forEach((ms) => setTimeout(update, ms));
      doc?.addEventListener?.('focusin', onFocus);
      doc?.addEventListener?.('focusout', onFocus);
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
      return () => {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
        doc?.removeEventListener?.('focusin', onFocus);
        doc?.removeEventListener?.('focusout', onFocus);
      };
    }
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

export function useKeyboardHeight(): number {
  return useKeyboardBox().kb;
}

/** En la web: ¿hay un campo de texto enfocado? (con un pequeño margen al pasar de un campo a otro). */
export function useTyping(): boolean {
  const [typing, setTyping] = React.useState(false);
  React.useEffect(() => {
    if (Platform.OS !== 'web') return;
    const doc = (globalThis as any).document;
    if (!doc?.addEventListener) return;
    let t: any;
    const check = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const ae = doc.activeElement as HTMLElement | null;
        setTyping(!!ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && (ae as HTMLInputElement).type !== 'checkbox');
      }, 120);
    };
    doc.addEventListener('focusin', check);
    doc.addEventListener('focusout', check);
    return () => {
      clearTimeout(t);
      doc.removeEventListener('focusin', check);
      doc.removeEventListener('focusout', check);
    };
  }, []);
  return typing;
}
