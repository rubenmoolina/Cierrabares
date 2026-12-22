// Persistencia local. En el móvil usa almacenamiento nativo; en la web, el del navegador.
// No hay servidor ni cuentas: los datos viven en cada dispositivo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setHapticsEnabled } from './haptics';
import { migrateType, upgradeType } from './types';
import type { BackupState } from './backup';
import type { Drink } from './types';
import { isValidDate } from './dates';

const KEY = 'cuenta-copas:drinks:v1';
const SEEN_KEY = 'cuenta-copas:seen:v1';
const SETTINGS_KEY = 'cuenta-copas:settings:v1';

export interface Settings {
  notifications: boolean;
  /** Ascómetro: tarjetas con puntos y frases. */
  asco: boolean;
  /** Primer día del finde: 4 = viernes, 5 = sábado. */
  weekendStart: 4 | 5;
  /** Vibración al pulsar, guardar y sacar chapas. */
  haptics: boolean;
}

export type StorageIssue = 'read-failed' | 'corrupt' | 'unreadable-entries' | 'save-failed';

const listeners = new Set<(issue: StorageIssue) => void>();
const queued: StorageIssue[] = [];
let saveFailedReported = false;
/** Falso si al abrir no se pudieron leer las bebidas: hasta reabrir la app no se guarda nada encima. */
let readable = true;

/** Avisos sobre el almacenamiento. Los que ocurren antes de suscribirse se entregan al suscribirse. */
export function onStorageIssue(fn: (issue: StorageIssue) => void): () => void {
  listeners.add(fn);
  while (queued.length) fn(queued.shift() as StorageIssue);
  return () => {
    listeners.delete(fn);
  };
}

function report(issue: StorageIssue) {
  if (listeners.size === 0) queued.push(issue);
  else listeners.forEach((fn) => fn(issue));
}

/** Guarda tal cual el texto que no se pudo leer, para que nunca se pierda al guardar encima. Una copia por día. */
async function backupRaw(raw: string) {
  try {
    const d = new Date();
    const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    await AsyncStorage.setItem(`${KEY}:backup:${day}`, raw);
  } catch {
    // Si ni la copia se puede guardar, el aviso de «no se guarda» saldrá al primer cambio.
  }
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
    // Si falla el guardado (almacenamiento lleno o bloqueado) no rompemos la app, pero avisamos una vez.
    if (!saveFailedReported) {
      saveFailedReported = true;
      report('save-failed');
    }
  }
}

export async function loadDrinks(): Promise<Drink[]> {
  let raw: string | null = null;
  try {
    raw = await AsyncStorage.getItem(KEY).catch(() => AsyncStorage.getItem(KEY)); // un segundo intento
  } catch {
    // Las bebidas pueden seguir ahí aunque ahora no se lean: guardar la lista vacía las borraría.
    readable = false;
    report('read-failed');
    return [];
  }
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }
  if (!Array.isArray(parsed)) {
    // Datos dañados: copia aparte antes de que el siguiente guardado los pise.
    await backupRaw(raw);
    report('corrupt');
    return [];
  }
  const out: Drink[] = [];
  let dropped = 0;
  for (const d of parsed) {
    if (typeof d !== 'object' || d === null || typeof d.id !== 'string' || typeof d.date !== 'string' || !isValidDate(d.date)) {
      dropped++;
      continue;
    }
    const type = migrateType(d.type); // convierte los tipos de la versión anterior
    if (!type) {
      dropped++;
      continue;
    }
    const up = upgradeType(type, typeof d.variety === 'string' ? d.variety : '');
    out.push({ ...d, type: up.type, brand: typeof d.brand === 'string' ? d.brand : '', variety: up.variety });
  }
  if (dropped > 0) {
    await backupRaw(raw);
    report('unreadable-entries');
  }
  return out;
}

export const saveDrinks = async (drinks: Drink[]) => {
  if (readable) await writeJson(KEY, drinks);
};

export async function loadSeen(): Promise<string[]> {
  const v = await readJson(SEEN_KEY);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export const saveSeen = (seen: string[]) => writeJson(SEEN_KEY, seen.slice(-60));

export async function loadSettings(): Promise<Settings> {
  const v = (await readJson(SETTINGS_KEY)) as Partial<Settings> | null;
  setHapticsEnabled(v?.haptics !== false);
  return {
    notifications: v?.notifications === true,
    asco: v?.asco !== false,
    weekendStart: v?.weekendStart === 5 ? 5 : 4,
    haptics: v?.haptics !== false,
  };
}

export const saveSettings = (s: Settings) => {
  setHapticsEnabled(s.haptics);
  return writeJson(SETTINGS_KEY, s);
};

const ASCO_KEY = 'cuenta-copas:asco:v1';

/** Tarjetas del Ascómetro ya avisadas («noche:id»), para no repetir el aviso. */
export async function loadAscoSeen(): Promise<string[]> {
  const v = await readJson(ASCO_KEY);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export const saveAscoSeen = (seen: string[]) => writeJson(ASCO_KEY, seen.slice(-400));

const BACKUP_KEY = 'cuenta-copas:backup-state:v1';

/** Cuándo se guardó la última copia y cuándo se avisó por última vez. */
export async function loadBackupState(): Promise<BackupState> {
  const v = (await readJson(BACKUP_KEY)) as Partial<BackupState> | null;
  const n = (x: unknown) => (typeof x === 'number' && x > 0 ? Math.min(x, Date.now()) : 0);
  return { at: n(v?.at), askedAt: n(v?.askedAt) };
}

export const saveBackupState = (b: BackupState) => writeJson(BACKUP_KEY, b);
