// Persistencia local. En el móvil usa almacenamiento nativo; en la web, el del navegador.
// No hay servidor ni cuentas: los datos viven en cada dispositivo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isDrinkType } from './types';
import type { Drink } from './types';
import { isValidDate } from './dates';

const KEY = 'cuenta-copas:drinks:v1';

export async function loadDrinks(): Promise<Drink[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d): d is Drink =>
        typeof d === 'object' &&
        d !== null &&
        typeof d.id === 'string' &&
        isDrinkType(d.type) &&
        typeof d.date === 'string' &&
        isValidDate(d.date),
    );
  } catch {
    return [];
  }
}

export async function saveDrinks(drinks: Drink[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(drinks));
  } catch {
    // Si falla el guardado (almacenamiento lleno o bloqueado) no rompemos la app.
  }
}
