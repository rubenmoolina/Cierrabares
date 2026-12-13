// Catálogo actualizable sin recompilar: la app descarga catalog-extra.json (del mismo sitio donde está la web),
// lo valida, lo guarda para usarlo sin conexión y lo suma al catálogo incluido. Para añadir marcas basta con
// editar public/catalog-extra.json en el repositorio (ver docs/CATALOGO.md).
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setExtraCatalog } from './index';
import { validateExtra } from './extra';

const CACHE_KEY = 'cuenta-copas:catalog-extra:v1';
const STAMP_KEY = 'cuenta-copas:catalog-extra-at:v1';
const EVERY_MS = 12 * 3600 * 1000;
const REMOTE_URL = 'https://rubenmoolina.github.io/cuenta-copas/catalog-extra.json';

function remoteUrl(): string {
  if (Platform.OS === 'web') {
    try {
      return new URL('catalog-extra.json', (globalThis as any).document?.baseURI ?? REMOTE_URL).href;
    } catch {
      return REMOTE_URL;
    }
  }
  return REMOTE_URL;
}

/** Usa lo guardado al momento y, como mucho cada 12 horas, intenta traer la versión nueva sin molestar. */
export async function loadExtraCatalog(): Promise<void> {
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) setExtraCatalog(validateExtra(JSON.parse(cached)));
  } catch {
    /* sin caché: se sigue con el catálogo incluido */
  }
  try {
    const at = Number((await AsyncStorage.getItem(STAMP_KEY)) ?? 0);
    if (Date.now() - at < EVERY_MS) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(remoteUrl(), { signal: ctrl.signal, cache: 'no-cache' });
      if (!res.ok) return;
      const json = await res.json();
      const items = validateExtra(json);
      setExtraCatalog(items);
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ items }));
      await AsyncStorage.setItem(STAMP_KEY, String(Date.now()));
    } finally {
      clearTimeout(timer);
    }
  } catch {
    /* sin conexión: queda lo que había */
  }
}
