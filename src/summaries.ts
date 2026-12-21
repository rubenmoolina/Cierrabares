// Periodos (semana, mes, año) y avisos de resumen. Sin dependencias de React Native.
import type { Drink } from './types';
import { dateToStr } from './dates';
import { currentNight, nightOf, timedHour } from './nights';

export type PeriodKind = 'night' | 'weekend' | 'week' | 'month' | 'year' | 'all';

export interface Range {
  start: string;
  end: string;
  label: string;
  /** Si es cierto, se filtra por noches (la madrugada cuenta en la noche anterior) en vez de por fecha. */
  nights?: boolean;
}

export interface PeriodOpts {
  /** Día en que empieza el finde: 4 = viernes (por defecto), 5 = sábado. Lunes = 0. */
  weekendStart?: 4 | 5;
}

const WD = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** Fecha por defecto al elegir un periodo: la noche en curso o la última. */
export function defaultAnchor(kind: PeriodKind, now: Date): Date {
  if (kind === 'night') {
    const [y, m, d] = currentNight(now).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return now;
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

export function periodRange(kind: PeriodKind, anchor: Date, opts: PeriodOpts = {}): Range | null {
  if (kind === 'all') return null;
  if (kind === 'night') {
    const k = dateToStr(anchor);
    const wd = WD[(anchor.getDay() + 6) % 7];
    return { start: k, end: k, nights: true, label: `Noche del ${wd} ${anchor.getDate()} ${SHORT[anchor.getMonth()]}` };
  }
  if (kind === 'weekend') {
    const from = addDays(mondayOf(anchor), opts.weekendStart ?? 4);
    const to = addDays(mondayOf(anchor), 6);
    const label = from.getMonth() === to.getMonth() ? `Finde ${from.getDate()}–${to.getDate()} ${SHORT[from.getMonth()]}` : `Finde ${from.getDate()} ${SHORT[from.getMonth()]} – ${to.getDate()} ${SHORT[to.getMonth()]}`;
    return { start: dateToStr(from), end: dateToStr(to), nights: true, label };
  }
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
  if (kind === 'night') return addDays(anchor, delta);
  if (kind === 'week' || kind === 'weekend') return addDays(anchor, 7 * delta);
  if (kind === 'month') return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
  if (kind === 'year') return new Date(anchor.getFullYear() + delta, 0, 1);
  return anchor;
}

export function filterRange(drinks: Drink[], r: Range | null): Drink[] {
  if (!r) return drinks;
  if (r.nights) return drinks.filter((d) => {
    const n = nightOf(d);
    return n >= r.start && n <= r.end;
  });
  return drinks.filter((d) => d.date >= r.start && d.date <= r.end);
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
  if (kind === 'night') {
    // Franjas de dos horas, de la tarde a la madrugada. Solo cuentan las bebidas con hora conocida.
    const bins = [0, 0, 0, 0, 0, 0];
    for (const d of drinks) {
      const h = timedHour(d);
      if (h === null) continue;
      const i = h >= 6 && h < 20 ? 0 : h >= 20 ? Math.floor((h - 18) / 2) : Math.min(5, Math.floor((h + 6) / 2));
      bins[Math.min(5, i)] += 1;
    }
    return bins.some((x) => x > 0) ? ['tarde', '20', '22', '00', '02', '04'].map((label, i) => ({ label, value: bins[i] })) : [];
  }
  if (kind === 'weekend' && r) {
    const [y, m, d] = r.start.split('-').map(Number);
    const byNight = new Map<string, number>();
    for (const x of drinks) byNight.set(nightOf(x), (byNight.get(nightOf(x)) ?? 0) + 1);
    const len = r.end === r.start ? 1 : Math.round((new Date(r.end.replace(/-/g, '/')).getTime() - new Date(r.start.replace(/-/g, '/')).getTime()) / 86400000) + 1;
    return Array.from({ length: len }, (_, i) => {
      const dt = new Date(y, m - 1, d + i);
      return { label: ['L', 'M', 'X', 'J', 'V', 'S', 'D'][(dt.getDay() + 6) % 7], value: byNight.get(dateToStr(dt)) ?? 0 };
    });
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
  kind: 'week' | 'month' | 'year';
  anchor: Date;
  title: string;
  text: string;
}

const plural = (n: number) => `${n} ${n === 1 ? 'bebida' : 'bebidas'}`;

/**
 * Resúmenes que ya se pueden ver y el usuario aún no ha abierto:
 * la última semana y el último mes completos, y el recap del año
 * (disponible desde Nochebuena, 24 de diciembre, hasta el 31 de enero).
 */
export function pendingSummaries(drinks: Drink[], now: Date, seen: string[]): PendingSummary[] {
  const out: PendingSummary[] = [];
  const count = (r: Range | null) => filterRange(drinks, r).length;

  // El recap del año llega en Nochebuena (24 de diciembre) y dura hasta el 31 de enero.
  const recapYear = recapOpen(now, now.getFullYear()) ? now.getFullYear() : now.getMonth() === 0 ? now.getFullYear() - 1 : null;
  if (recapYear !== null) {
    const anchor = new Date(recapYear, 0, 1);
    const n = count(periodRange('year', anchor));
    const key = `recap:${recapYear}`;
    if (n > 0 && !seen.includes(key)) out.push({ key, kind: 'year', anchor, title: `Tu recap ${recapYear} está listo`, text: `${plural(n)} este año. Ábrelo para ver tu año en bebidas.` });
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
  if (kind === 'night' || kind === 'weekend') return null;
  const r = periodRange(kind, anchor);
  if (!r) return null;
  if (kind === 'week') return `w:${r.start}`;
  if (kind === 'month') return `m:${r.start.slice(0, 7)}`;
  return `recap:${r.start.slice(0, 4)}`;
}

/** El recap de un año se abre en Nochebuena, sin esperar a que acabe. */
const recapOpen = (now: Date, year: number) => now.getFullYear() > year || (now.getFullYear() === year && now.getMonth() === 11 && now.getDate() >= 24);

/**
 * ¿Cuenta como «visto» abrir este periodo ahora? Solo si ya ha terminado: mirar la semana a medias no debe
 * quitarte el aviso de su resumen cuando acabe.
 */
export function countsAsSeen(kind: PeriodKind, anchor: Date, now: Date): boolean {
  const r = periodRange(kind, anchor);
  if (!r) return false;
  return kind === 'year' ? recapOpen(now, anchor.getFullYear()) : r.end < dateToStr(now);
}

/** Quita de lo ya visto los periodos sin terminar que versiones anteriores marcaban antes de tiempo. */
export function dropEarlySeen(seen: string[], now: Date): string[] {
  const week = `w:${dateToStr(mondayOf(now))}`;
  const month = `m:${dateToStr(now).slice(0, 7)}`;
  return seen.filter((k) => k !== week && k !== month);
}
