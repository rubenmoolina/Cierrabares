// Exportar e importar el historial como CSV (sirve de copia de seguridad).
import { makeId, migrateType, upgradeType } from './types';
import type { Drink } from './types';
import { dateToStr, isValidDate } from './dates';
import { MIN_DATE, parseMl, parseNumber } from './limits';

export const CSV_HEADER = [
  'fecha', 'tipo', 'marca', 'referencia', 'variedad', 'formato', 'ml', 'graduacion',
  'mezcla', 'region', 'codigo_barras', 'valoracion', 'lugar', 'notas', 'apuntada',
];

const two = (n: number) => String(n).padStart(2, '0');
/** Momento en que se apuntó, en hora local: «2026-12-20 02:05:33». Sin él, la madrugada cambiaría de noche al importar. */
function stamp(ms: number): string {
  const d = new Date(ms);
  if (!ms || Number.isNaN(d.getTime())) return '';
  return `${dateToStr(d)} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
function parseStamp(s: string): number | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (!m || !isValidDate(m[1]) || +m[2] > 23 || +m[3] > 59) return undefined;
  const [y, mo, d] = m[1].split('-').map(Number);
  return new Date(y, mo - 1, d, +m[2], +m[3], +(m[4] ?? 0)).getTime();
}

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
      d.place ?? '', d.notes ?? '', stamp(d.createdAt),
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

/** Quita la unidad («330 ml», «5 %») antes de leer el número. */
const bare = (s: string) => s.replace(/\s*(ml|%)\s*$/i, '');

/** Lee CSV exportados por esta versión y por la anterior (sin referencia, formato ni mezcla). */
export function parseCsv(input: string, at = new Date()): { drinks: Drink[]; errors: string[]; blanked: number } {
  const text = input.replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.includes(',') ? ',' : firstLine.includes(';') ? ';' : ',';
  const rows = parseRows(text, delimiter);
  const errors: string[] = [];
  if (rows.length === 0) return { drinks: [], errors: ['El texto está vacío.'], blanked: 0 };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  if (col('fecha') < 0 || col('tipo') < 0) {
    return { drinks: [], errors: ['No encuentro las columnas "fecha" y "tipo". Pega el CSV exportado desde la app.'], blanked: 0 };
  }

  const drinks: Drink[] = [];
  const now = at.getTime();
  // Copias antiguas, sin hora: a las bebidas de hoy no se les inventa la hora de la importación.
  const noHour = new Date(at.getFullYear(), at.getMonth(), at.getDate() - 1).getTime();
  const today = dateToStr(at);
  const tomorrow = dateToStr(new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1));
  let blanked = 0;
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
    if (date > tomorrow || date < MIN_DATE) {
      errors.push(`Línea ${line}: fecha imposible (${date}).`);
      return;
    }
    // Un dato imposible se deja en blanco (la bebida entra igual), pero se cuenta para avisar.
    const pick = (n: number | undefined, ok: (n: number) => boolean) => {
      if (n === undefined || ok(n)) return n;
      blanked++;
      return undefined;
    };
    const abv = pick(parseNumber(bare(get('graduacion'))), (n) => n >= 0 && n <= 100);
    const ml = pick(parseMl(bare(get('ml'))), (n) => n > 0 && n <= 5000);
    const rating = pick(parseNumber(get('valoracion')), (n) => n >= 1 && n <= 5);
    const up = upgradeType(type, get('variedad'));
    drinks.push({
      id: makeId(),
      type: up.type,
      brand: get('marca'),
      variety: up.variety,
      product: get('referencia') || undefined,
      format: get('formato') || undefined,
      ml,
      abv,
      mixer: get('mezcla') || undefined,
      region: get('region') || undefined,
      barcode: get('codigo_barras') || undefined,
      rating: rating === undefined ? undefined : Math.round(rating),
      place: get('lugar') || undefined,
      notes: get('notas') || undefined,
      date,
      createdAt: parseStamp(get('apuntada')) ?? (date === today ? noHour + i : now + i),
    });
  });
  return { drinks, errors, blanked };
}
