// Exportar e importar el historial como CSV (sirve de copia de seguridad).
import { makeId, migrateType, upgradeType } from './types';
import type { Drink } from './types';
import { isValidDate } from './dates';

export const CSV_HEADER = [
  'fecha', 'tipo', 'marca', 'referencia', 'variedad', 'formato', 'ml', 'graduacion',
  'mezcla', 'region', 'codigo_barras', 'valoracion', 'lugar', 'notas',
];

function escapeCell(value: string): string {
  return /[",;\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(drinks: Drink[]): string {
  const rows = drinks.map((d) =>
    [
      d.date, d.type, d.brand, d.product ?? '', d.variety, d.format ?? '',
      d.ml === undefined ? '' : String(d.ml),
      d.abv === undefined ? '' : String(d.abv),
      d.mixer ?? '', d.region ?? '', d.barcode ?? '',
      d.rating === undefined ? '' : String(d.rating),
      d.place ?? '', d.notes ?? '',
    ]
      .map(escapeCell)
      .join(','),
  );
  // El BOM inicial hace que Excel abra bien las tildes.
  return '﻿' + [CSV_HEADER.join(','), ...rows].join('\r\n');
}

/** Clave para reconocer una bebida igual (sin el identificador). */
const sameKey = (d: Drink) =>
  [d.date, d.type, d.brand, d.product ?? '', d.variety, d.format ?? '', d.ml ?? '', d.abv ?? '', d.mixer ?? '', d.place ?? '', d.notes ?? '']
    .join('\u0001')
    .toLowerCase();

/** Separa lo que ya estaba de lo nuevo. Cuenta repeticiones: dos cañas iguales el mismo día son dos bebidas, no un duplicado. */
export function mergeImported(existing: Drink[], imported: Drink[]): { fresh: Drink[]; skipped: number } {
  const have = new Map<string, number>();
  for (const d of existing) have.set(sameKey(d), (have.get(sameKey(d)) ?? 0) + 1);
  const fresh: Drink[] = [];
  let skipped = 0;
  for (const d of imported) {
    const k = sameKey(d);
    const n = have.get(k) ?? 0;
    if (n > 0) {
      have.set(k, n - 1);
      skipped++;
    } else fresh.push(d);
  }
  return { fresh, skipped };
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

const num = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

/** Lee CSV exportados por esta versión y por la anterior (sin referencia, formato ni mezcla). */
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
    const type = migrateType(get('tipo').toLowerCase());
    if (!isValidDate(date)) {
      errors.push(`Línea ${line}: fecha no válida (${date || 'vacía'}).`);
      return;
    }
    if (!type) {
      errors.push(`Línea ${line}: tipo no válido (${get('tipo') || 'vacío'}).`);
      return;
    }
    const abv = num(get('graduacion'));
    const ml = num(get('ml'));
    const rating = parseInt(get('valoracion'), 10);
    const up = upgradeType(type, get('variedad'));
    drinks.push({
      id: makeId(),
      type: up.type,
      brand: get('marca'),
      variety: up.variety,
      product: get('referencia') || undefined,
      format: get('formato') || undefined,
      ml: ml !== undefined && ml > 0 && ml <= 5000 ? ml : undefined,
      abv: abv !== undefined && abv >= 0 && abv <= 100 ? abv : undefined,
      mixer: get('mezcla') || undefined,
      region: get('region') || undefined,
      barcode: get('codigo_barras') || undefined,
      rating: Number.isFinite(rating) && rating >= 1 && rating <= 5 ? rating : undefined,
      place: get('lugar') || undefined,
      notes: get('notas') || undefined,
      date,
      createdAt: now + i,
    });
  });
  return { drinks, errors };
}
