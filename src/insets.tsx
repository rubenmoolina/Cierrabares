import React, { createContext, useContext, useMemo } from 'react';
import { Dimensions, Keyboard, Platform, StatusBar } from 'react-native';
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

export function useInsets(): Insets {
  const { top, bottom } = useContext(Ctx);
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
    return { top: t, bottom, pt: (e = 0) => t + e, pb: (e = 0) => bottom + e };
  }, [top, bottom]);
}

/**
 * Altura del teclado que tapa la pantalla (0 si no hay). La hoja de añadir sube esa altura
 * para que lo que escribes no se mueva ni quede tapado.
 * - Web: visualViewport (en iPhone el teclado no cambia la ventana, solo la vista).
 * - Móvil: eventos del teclado; en Android se mide contra la ventana real por si el sistema ya la redimensiona.
 */
export function useKeyboardHeight(): number {
  const [h, setH] = React.useState(0);
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      const vv = (globalThis as any).visualViewport;
      if (!vv) return;
      const update = () => {
        const kb = Math.round((globalThis as any).innerHeight - vv.height - vv.offsetTop);
        setH(kb > 120 ? kb : 0);
      };
      update();
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
      return () => {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      };
    }
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      const win = Dimensions.get('window').height;
      setH(Platform.OS === 'ios' ? e.endCoordinates.height : Math.max(0, Math.round(win - e.endCoordinates.screenY)));
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return h;
}
