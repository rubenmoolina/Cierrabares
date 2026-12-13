import React, { createContext, useContext, useMemo } from 'react';
import { Platform, StatusBar } from 'react-native';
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
