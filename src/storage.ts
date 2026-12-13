// Persistencia local. En el móvil usa almacenamiento nativo; en la web, el del navegador.
// No hay servidor ni cuentas: los datos viven en cada dispositivo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { migrateType, upgradeType } from './types';
import type { Drink } from './types';
import { isValidDate } from './dates';

const KEY = 'cuenta-copas:drinks:v1';
const SEEN_KEY = 'cuenta-copas:seen:v1';
const SETTINGS_KEY = 'cuenta-copas:settings:v1';

export interface Settings {
  notifications: boolean;
  /** Ascómetro: tarjetas con puntos y frases. */
  asco: boolean;
  ascoLevel: 'suave' | 'normal' | 'bestia';
  /** Primer día del finde: 4 = viernes, 5 = sábado. */
  weekendStart: 4 | 5;
}

async function readJson(key: string): Promise<unknown> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Si falla el guardado (almacenamiento lleno o bloqueado) no rompemos la app.
  }
}

export async function loadDrinks(): Promise<Drink[]> {
  const parsed = await readJson(KEY);
  if (!Array.isArray(parsed)) return [];
  const out: Drink[] = [];
  for (const d of parsed) {
    if (typeof d !== 'object' || d === null || typeof d.id !== 'string' || typeof d.date !== 'string' || !isValidDate(d.date)) continue;
    const type = migrateType(d.type); // convierte los tipos de la versión anterior
    if (!type) continue;
    const up = upgradeType(type, typeof d.variety === 'string' ? d.variety : '');
    out.push({ ...d, type: up.type, brand: typeof d.brand === 'string' ? d.brand : '', variety: up.variety });
  }
  return out;
}

export const saveDrinks = (drinks: Drink[]) => writeJson(KEY, drinks);

export async function loadSeen(): Promise<string[]> {
  const v = await readJson(SEEN_KEY);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export const saveSeen = (seen: string[]) => writeJson(SEEN_KEY, seen.slice(-60));

export async function loadSettings(): Promise<Settings> {
  const v = (await readJson(SETTINGS_KEY)) as Partial<Settings> | null;
  return {
    notifications: v?.notifications === true,
    asco: v?.asco !== false,
    ascoLevel: v?.ascoLevel === 'suave' || v?.ascoLevel === 'bestia' ? v.ascoLevel : 'normal',
    weekendStart: v?.weekendStart === 5 ? 5 : 4,
  };
}

export const saveSettings = (s: Settings) => writeJson(SETTINGS_KEY, s);

const ASCO_KEY = 'cuenta-copas:asco:v1';

/** Tarjetas del Ascómetro ya avisadas («noche:id»), para no repetir el aviso. */
export async function loadAscoSeen(): Promise<string[]> {
  const v = await readJson(ASCO_KEY);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export const saveAscoSeen = (seen: string[]) => writeJson(ASCO_KEY, seen.slice(-400));
