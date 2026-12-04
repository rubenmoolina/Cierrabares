// Periodos (semana, mes, año) y avisos de resumen. Sin dependencias de React Native.
import type { Drink } from './types';
import { dateToStr } from './dates';

export type PeriodKind = 'week' | 'month' | 'year' | 'all';

export interface Range {
  start: string;
  end: string;
  label: string;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const pad = (n: number) => String(n).padStart(2, '0');

/** Lunes de la semana de `d` (en España la semana empieza en lunes). */
export function mondayOf(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function periodRange(kind: PeriodKind, anchor: Date): Range | null {
  if (kind === 'all') return null;
  if (kind === 'week') {
    const a = mondayOf(anchor);
    const b = addDays(a, 6);
    const label =
      a.getMonth() === b.getMonth()
        ? `${a.getDate()}–${b.getDate()} ${SHORT[a.getMonth()]}`
        : `${a.getDate()} ${SHORT[a.getMonth()]} – ${b.getDate()} ${SHORT[b.getMonth()]}`;
    return { start: dateToStr(a), end: dateToStr(b), label };
  }
  if (kind === 'month') {
    const y = anchor.getFullYear();
    const m = anchor.getMonth();
    const last = new Date(y, m + 1, 0).getDate();
    return { start: `${y}-${pad(m + 1)}-01`, end: `${y}-${pad(m + 1)}-${pad(last)}`, label: `${MONTHS[m][0].toUpperCase()}${MONTHS[m].slice(1)} ${y}` };
  }
  const y = anchor.getFullYear();
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) };
}

export function shiftAnchor(kind: PeriodKind, anchor: Date, delta: number): Date {
  if (kind === 'week') return addDays(anchor, 7 * delta);
  if (kind === 'month') return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
  if (kind === 'year') return new Date(anchor.getFullYear() + delta, 0, 1);
  return anchor;
}

export function filterRange(drinks: Drink[], r: Range | null): Drink[] {
  return r ? drinks.filter((d) => d.date >= r.start && d.date <= r.end) : drinks;
}

export interface Bucket {
  label: string;
  value: number;
  show?: boolean;
}

/** Columnas del gráfico de cada periodo. */
export function buckets(kind: PeriodKind, r: Range | null, drinks: Drink[]): Bucket[] {
  const byDate = new Map<string, number>();
  const byMonth = new Map<string, number>();
  for (const d of drinks) {
    byDate.set(d.date, (byDate.get(d.date) ?? 0) + 1);
    byMonth.set(d.date.slice(0, 7), (byMonth.get(d.date.slice(0, 7)) ?? 0) + 1);
  }
  if (kind === 'week' && r) {
    const [y, m, d] = r.start.split('-').map(Number);
    return ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((label, i) => ({ label, value: byDate.get(dateToStr(new Date(y, m - 1, d + i))) ?? 0 }));
  }
  if (kind === 'month' && r) {
    const [y, m] = r.start.split('-').map(Number);
    const days = new Date(y, m, 0).getDate();
    return Array.from({ length: days }, (_, i) => ({
      label: String(i + 1),
      value: byDate.get(`${y}-${pad(m)}-${pad(i + 1)}`) ?? 0,
      show: i === 0 || (i + 1) % 5 === 0,
    }));
  }
  if (kind === 'year' && r) {
    const y = r.start.slice(0, 4);
    return SHORT.map((label, i) => ({ label: label[0].toUpperCase(), value: byMonth.get(`${y}-${pad(i + 1)}`) ?? 0 }));
  }
  // Todo: los últimos 12 meses hasta el mes de la última bebida.
  const last = drinks.map((d) => d.date).sort().pop();
  if (!last) return [];
  const [ly, lm] = last.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const dt = new Date(ly, lm - 1 - (11 - i), 1);
    return { label: SHORT[dt.getMonth()], value: byMonth.get(`${dt.getFullYear()}-${pad(dt.getMonth() + 1)}`) ?? 0 };
  });
}

export interface PendingSummary {
  key: string;
  kind: Exclude<PeriodKind, 'all'>;
  anchor: Date;
  title: string;
  text: string;
}

const plural = (n: number) => `${n} ${n === 1 ? 'bebida' : 'bebidas'}`;

/**
 * Resúmenes que ya se pueden ver y el usuario aún no ha abierto:
 * la última semana y el último mes completos, y el rewind del año
 * (disponible desde el 1 de diciembre hasta el 31 de enero).
 */
export function pendingSummaries(drinks: Drink[], now: Date, seen: string[]): PendingSummary[] {
  const out: PendingSummary[] = [];
  const count = (r: Range | null) => filterRange(drinks, r).length;

  const rewindYear = now.getMonth() === 11 ? now.getFullYear() : now.getMonth() === 0 ? now.getFullYear() - 1 : null;
  if (rewindYear !== null) {
    const anchor = new Date(rewindYear, 0, 1);
    const n = count(periodRange('year', anchor));
    const key = `y:${rewindYear}`;
    if (n > 0 && !seen.includes(key)) out.push({ key, kind: 'year', anchor, title: `Tu rewind ${rewindYear} está listo`, text: `${plural(n)} este año. Ábrelo para ver tu año en bebidas.` });
  }

  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const mr = periodRange('month', prevMonth)!;
  const mKey = `m:${mr.start.slice(0, 7)}`;
  if (count(mr) > 0 && !seen.includes(mKey)) out.push({ key: mKey, kind: 'month', anchor: prevMonth, title: 'Tu resumen mensual', text: `${plural(count(mr))} en ${mr.label.toLowerCase()}.` });

  const prevWeek = addDays(mondayOf(now), -7);
  const wr = periodRange('week', prevWeek)!;
  const wKey = `w:${wr.start}`;
  if (count(wr) > 0 && !seen.includes(wKey)) out.push({ key: wKey, kind: 'week', anchor: prevWeek, title: 'Tu resumen semanal', text: `${plural(count(wr))} entre el ${wr.label}.` });

  return out;
}

/** Clave con la que se marca como visto el resumen de un periodo. */
export function summaryKey(kind: PeriodKind, anchor: Date): string | null {
  const r = periodRange(kind, anchor);
  if (!r) return null;
  if (kind === 'week') return `w:${r.start}`;
  if (kind === 'month') return `m:${r.start.slice(0, 7)}`;
  return `y:${r.start.slice(0, 4)}`;
}
