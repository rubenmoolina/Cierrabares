import React, { useRef, useState } from 'react';
import { Dimensions, PixelRatio, Platform, Pressable, StatusBar, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { APP_VERSION } from '../version';
import { useInsets } from '../insets';

/** Mide la pantalla en la web (para localizar huecos o recortes en iOS). */
function measure(native?: { top: number; bottom: number }): string {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    const win = Dimensions.get('window');
    const scr = Dimensions.get('screen');
    return [
      `Cierrabares ${APP_VERSION} · ${Platform.OS} ${String(Platform.Version)}`,
      ...(Platform.OS === 'android' ? [`móvil ${[(Platform.constants as any)?.Manufacturer, (Platform.constants as any)?.Model].filter(Boolean).join(' ')} · Android ${(Platform.constants as any)?.Release ?? ''}`] : []),
      `márgenes del sistema arriba ${native?.top ?? 0} · abajo ${native?.bottom ?? 0}`,
      `StatusBar.currentHeight ${StatusBar.currentHeight ?? 'n/d'}`,
      `ventana ${Math.round(win.width)}×${Math.round(win.height)} · pantalla ${Math.round(scr.width)}×${Math.round(scr.height)}`,
      `densidad ${PixelRatio.get()} · zoom de letra ${PixelRatio.getFontScale()}`,
    ].join('\n');
  }
  const w = window as any;
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;left:0;top:0;width:1px;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const ins = `${cs.paddingTop}/${cs.paddingRight}/${cs.paddingBottom}/${cs.paddingLeft}`;
  const units: Record<string, number> = {};
  for (const u of ['vh', 'dvh', 'svh', 'lvh']) {
    probe.style.padding = '0';
    probe.style.height = `100${u}`;
    units[u] = probe.offsetHeight;
  }
  document.body.removeChild(probe);
  const root = document.getElementById('root');
  const r = root ? root.getBoundingClientRect() : null;
  const vv = w.visualViewport;
  const mm = (q: string) => (w.matchMedia ? w.matchMedia(q).matches : false);
  return [
    `Cierrabares ${APP_VERSION}`,
    `innerHeight ${w.innerHeight} · innerWidth ${w.innerWidth} · outerHeight ${w.outerHeight}`,
    `screen ${w.screen.width}×${w.screen.height} · dpr ${w.devicePixelRatio}`,
    `visualViewport ${vv ? `${Math.round(vv.height)} (offsetTop ${Math.round(vv.offsetTop)})` : 'n/d'}`,
    `100vh ${units.vh} · 100dvh ${units.dvh} · 100svh ${units.svh} · 100lvh ${units.lvh}`,
    `safe-area arriba/dcha/abajo/izq ${ins}`,
    `#root ${r ? `top ${Math.round(r.top)} · alto ${Math.round(r.height)} · bottom ${Math.round(r.bottom)}` : 'n/d'}`,
    `--app-h ${document.documentElement.style.getPropertyValue('--app-h') || 'sin fijar'}`,
    `standalone ${String((navigator as any).standalone)} · display-mode ${mm('(display-mode: standalone)') ? 'standalone' : 'navegador'}`,
    `UA ${navigator.userAgent}`,
  ].join('\n');
}

/** Texto de versión; 7 toques seguidos abren el panel de diagnóstico. */
export function VersionFooter() {
  const { c } = useTheme();
  const ins = useInsets();
  const taps = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function tap() {
    taps.current += 1;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => (taps.current = 0), 1200);
    if (taps.current >= 7) {
      taps.current = 0;
      setReport(measure(ins));
      setCopied(false);
    }
  }

  async function copy() {
    try {
      await (navigator as any).clipboard.writeText(report);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <View style={{ alignItems: 'center', marginTop: 4 }}>
      <Pressable onPress={tap} hitSlop={12}>
        <Text style={{ color: c.textTertiary, fontSize: 12, textAlign: 'center' }}>Cierrabares · v{APP_VERSION}</Text>
      </Pressable>
      {report ? (
        <View style={{ marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: c.fill, alignSelf: 'stretch' }}>
          <Text selectable style={{ color: c.text, fontSize: 11, lineHeight: 16 }}>{report}</Text>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 10 }}>
            <Pressable onPress={() => setReport(measure(ins))}><Text style={{ color: c.accent, fontSize: 13, fontWeight: '600' }}>Medir de nuevo</Text></Pressable>
            {Platform.OS === 'web' ? <Pressable onPress={copy}><Text style={{ color: c.accent, fontSize: 13, fontWeight: '600' }}>{copied ? 'Copiado' : 'Copiar'}</Text></Pressable> : null}
            <Pressable onPress={() => setReport(null)}><Text style={{ color: c.textSecondary, fontSize: 13 }}>Cerrar</Text></Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
