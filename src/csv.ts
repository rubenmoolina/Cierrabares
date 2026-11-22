// Exportar e importar el historial como CSV (sirve de copia de seguridad).
import { isDrinkType, makeId } from './types';
import type { Drink } from './types';
import { isValidDate } from './dates';

export const CSV_HEADER = ['fecha', 'tipo', 'marca', 'variedad', 'graduacion', 'valoracion', 'lugar', 'notas'];

function escapeCell(value: string): string {
  return /[",;\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(drinks: Drink[]): string {
  const rows = drinks.map((d) =>
    [
      d.date,
      d.type,
      d.brand,
      d.variety,
      d.abv === undefined ? '' : String(d.abv),
      d.rating === undefined ? '' : String(d.rating),
      d.place ?? '',
      d.notes ?? '',
    ]
      .map(escapeCell)
      .join(','),
  );
  // El BOM inicial hace que Excel abra bien las tildes.
  return '﻿' + [CSV_HEADER.join(','), ...rows].join('\r\n');
}

/** Parser CSV mínimo con soporte de comillas, comas y saltos de línea dentro de celdas. */
export function parseRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === delimiter) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += c;
    }
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function parseCsv(input: string): { drinks: Drink[]; errors: string[] } {
  const text = input.replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.includes(',') ? ',' : firstLine.includes(';') ? ';' : ',';
  const rows = parseRows(text, delimiter);
  const errors: string[] = [];
  if (rows.length === 0) return { drinks: [], errors: ['El texto está vacío.'] };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  if (col('fecha') < 0 || col('tipo') < 0) {
    return { drinks: [], errors: ['No encuentro las columnas "fecha" y "tipo". Pega el CSV exportado desde la app.'] };
  }

  const drinks: Drink[] = [];
  const now = Date.now();
  rows.slice(1).forEach((r, i) => {
    const get = (name: string) => (col(name) >= 0 ? (r[col(name)] ?? '').trim() : '');
    const line = i + 2;
    const date = get('fecha');
    const type = get('tipo').toLowerCase();
    if (!isValidDate(date)) {
      errors.push(`Línea ${line}: fecha no válida (${date || 'vacía'}).`);
      return;
    }
    if (!isDrinkType(type)) {
      errors.push(`Línea ${line}: tipo no válido (${type || 'vacío'}).`);
      return;
    }
    const abv = parseFloat(get('graduacion').replace(',', '.'));
    const rating = parseInt(get('valoracion'), 10);
    drinks.push({
      id: makeId(),
      type,
      brand: get('marca'),
      variety: get('variedad'),
      abv: Number.isFinite(abv) && abv >= 0 && abv <= 100 ? abv : undefined,
      rating: Number.isFinite(rating) && rating >= 1 && rating <= 5 ? rating : undefined,
      place: get('lugar') || undefined,
      notes: get('notas') || undefined,
      date,
      createdAt: now + i,
    });
  });
  return { drinks, errors };
}
