import React, { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { reduceMotion } from '../motion';
import { useTheme } from '../theme';
import { cellAt, cellFrom, equalCells } from '../cells';
import type { Cell } from '../cells';
import type { Lens, LensOptions } from './Lupa';

/**
 * Lupa de cristal (como la de iOS 26) para lo que se desliza: la barra inferior y los selectores.
 *
 * Vive en una capa por encima de toda la app, no dentro de la página. Safari, si algo se anima en medio de una página, rehace
 * como capas sueltas todo lo que va detrás: el contenido desaparecía un momento y daba tirones. Y solo se animan `transform` y
 * `opacity`, que el móvil mueve sin pasar por el código de la app: va fluida aunque la pantalla se esté rehaciendo a la vez.
 */
const ZOOM = 1.06;
const STEP = 1000 / 60;
/** Color de los costados: un 20 % con la lupa quieta y hasta un 60 % en movimiento. */
const REST = 0.2;
const MOVING = 0.4;
/** Alto de la lupa de la barra, para el que están pensados los valores de arriba. En una más baja, el mismo canto abulta más y parece pintado. */
const FULL_H = 57;
const small = (h: number) => Math.min(1, h / FULL_H);
const fine = (h: number) => (small(h) < 0.95 ? 0.62 : 1);
/** Lo que conserva del color de la marca cuando es cristal. */
const GLASS_TINT = 0.35;
/** Lo que tarda en irse, ya con la forma y el sitio de la marca normal. */
const FADE = 120;

/** Un muelle: posición, velocidad y destino. Con `z` menor que 1 se pasa un poco y vuelve. */
const springy = (x: number, to: number) => ({ x, v: 0, to });
const tick = (m: { x: number; v: number; to: number }, w: number, z: number) => {
  const n = 8;
  const dt = STEP / 1000 / n;
  for (let i = 0; i < n; i++) {
    m.v += (w * w * (m.to - m.x) - 2 * z * w * m.v) * dt;
    m.x += m.v * dt;
  }
};

/** Sin lupa si el móvil pide menos movimiento. */
export const lensAllowed = () => !reduceMotion() && typeof document !== 'undefined' && 'animate' in Element.prototype;

interface Box {
  left: number;
  top: number;
  cells: Cell[];
  itemH: number;
}

export function useLens({ row, count, fit, pad = 0, out, extra, tint, render }: LensOptions): Lens {
  const { isDark } = useTheme();
  const [box, setBox] = useState<Box | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const shape = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const rim = useRef<HTMLDivElement>(null);
  const gloss = useRef<HTMLDivElement>(null);
  const paint = useRef<HTMLDivElement>(null);
  const s = useRef({ box: null as Box | null, p: 0, w: 0, anims: [] as Animation[], timer: 0 as any, calm: 0 as any, raf: 0, follow: false, last: 0 }).current;

  const rimK = () => (s.box ? fine(s.box.itemH + out * 2) : 1);
  /** Ancho de la lupa: el de la opción a la que va, más lo que sobresale. */
  const W = () => s.w + extra;
  const lensX = (mid: number) => `translateX(${mid - W() / 2}px)`;
  /**
   * El contenido va en sentido contrario y ampliado: así la lupa aumenta lo que tiene debajo. Deshace además el estirón de la
   * lupa (`sx`, `sy`), para que se deforme el vidrio y no las letras.
   */
  const innerT = (mid: number, sx = 1, sy = 1, zoom = ZOOM) =>
    `translateX(${W() / 2 - (mid * zoom) / sx}px) scale(${zoom / ZOOM / sx}, ${zoom / ZOOM / sy})`;

  const measure = (): Box | null => {
    const r = (row.current as HTMLElement | null)?.getBoundingClientRect?.();
    if (!r || !r.width) return null;
    const left = r.left + pad;
    const each = fit ? [...(row.current as HTMLElement).querySelectorAll('[role=button],button')].map((e) => e.getBoundingClientRect()) : [];
    const cells = each.length === count ? each.map((e) => ({ x: e.left - left, w: e.width })) : equalCells(count, (r.width - pad * 2) / count);
    return { left, top: r.top + pad, cells, itemH: r.height - pad * 2 };
  };
  /** Dónde va ahora mismo, también a mitad de un viaje. */
  const where = () => {
    if (!s.box || !lens.current) return s.p;
    const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(lens.current).transform);
    return m ? cellFrom(s.box.cells, parseFloat(m[1].split(',')[4]) + W() / 2) : s.p;
  };
  const stop = () => {
    clearTimeout(s.timer);
    clearTimeout(s.calm);
    s.anims.forEach((a) => a.cancel());
    s.anims = [];
  };
  const place = (p: number) => {
    s.p = p;
    if (!s.box || !lens.current || !inner.current) return;
    const { mid, w } = cellAt(s.box.cells, p);
    s.w = w;
    if (fit) lens.current.style.width = `${W()}px`;
    lens.current.style.transform = lensX(mid);
    inner.current.style.transform = innerT(mid);
  };
  /** Si la fila se mueve (la página se desplaza, la ficha cambia de alto), la lupa va con ella. */
  const track = () => {
    const now = measure();
    if (!s.box || !holder.current) return;
    if (!now) return close();
    holder.current.style.transform = `translate(${now.left - s.box.left}px, ${now.top - s.box.top}px)`;
    s.raf = requestAnimationFrame(track);
  };
  const open = (p: number, drag: boolean): boolean => {
    if (!lensAllowed()) return false;
    if (s.box) {
      setDragging(drag);
      const at = where();
      stop();
      place(at);
      setBusy(true);
      return true;
    }
    const b = measure();
    if (!b) return false;
    s.box = b;
    s.w = cellAt(b.cells, p).w;
    flushSync(() => {
      setBox(b);
      setBusy(true);
      setDragging(drag);
    });
    place(p);
    s.raf = requestAnimationFrame(track);
    return true;
  };
  const close = () => {
    stop();
    cancelAnimationFrame(s.raf);
    s.box = null;
    s.follow = false;
    setBox(null);
    setBusy(false);
  };
  const run = (el: HTMLElement | null, frames: Keyframe[], duration: number, easing = 'linear') => {
    if (el) s.anims.push(el.animate(frames, { duration, easing, fill: 'both' }));
  };
  /**
   * Viaje como una gota: el borde de delante sale primero, el de atrás lo persigue (por eso se estira) y al llegar se
   * encoge hasta la marca normal temblando un poco. Se calcula entero antes de empezar y lo mueve el navegador por su cuenta.
   */
  const travel = (from: number, to: number, grown: boolean, stay?: () => boolean) => {
    const b = s.box;
    if (!b) return;
    s.w = cellAt(b.cells, to).w; // al llegar tiene su medida justa, sin deformar las esquinas
    const steps = Math.min(3, Math.abs(to - from));
    const lazy = 1 / (1 + 0.07 * Math.max(0, steps - 1)); // los viajes largos, algo más pausados
    const land = grown ? 110 : 170 + 22 * steps; // cuándo empieza a encogerse
    const total = land + 290;
    const front = springy(from, to);
    const back = springy(from, to);
    const size = springy(grown ? 1 : 0, 1); // 0 = la marca normal, 1 = la lupa
    const H = b.itemH + out * 2;
    const f = { lens: [] as Keyframe[], inner: [] as Keyframe[], shape: [] as Keyframe[], rim: [] as Keyframe[], gloss: [] as Keyframe[], paint: [] as Keyframe[] };
    for (let t = 0; t <= total + 0.1; t += STEP) {
      // Termina de posarse justo antes de que asome la marca de debajo: si no, se verían dos cantos.
      const q = Math.max(0, Math.min(1, (t - (total - FADE - 150)) / 150));
      const calm = 1 - q * q * (3 - 2 * q);
      const lead = to + (front.x - to) * calm;
      const tail = to + (back.x - to) * calm;
      const p = (lead + tail) / 2;
      const g = Math.max(0, size.x) * calm;
      const a = cellAt(b.cells, lead).mid;
      const z = cellAt(b.cells, tail).mid;
      const mid = (a + z) / 2;
      const base = cellAt(b.cells, p).w + extra * g;
      const w = Math.abs(a - z) + base;
      const sx = w / W();
      const sy = ((b.itemH + out * 2 * g) / H) * Math.pow(w / base, -0.12);
      f.lens.push({ transform: lensX(mid) });
      f.inner.push({ transform: innerT(mid, sx, sy, 1 + (ZOOM - 1) * Math.min(1, g)) });
      f.shape.push({ transform: `scale(${sx}, ${sy})` });
      f.rim.push({ opacity: (REST * g + MOVING * Math.min(1, Math.abs(front.v + back.v) / 12)) * fine(H) });
      f.gloss.push({ opacity: Math.min(1, g) });
      f.paint.push({ opacity: 1 - (1 - GLASS_TINT) * Math.min(1, g) });
      if (t >= land) size.to = 0;
      // Sin rebotes: todo frena suave.
      tick(front, 19 * lazy, 0.95);
      tick(back, 14 * lazy, 1);
      tick(size, size.to ? 17 : 16, 1);
    }
    place(to);
    s.follow = false;
    (['lens', 'inner', 'shape', 'rim', 'gloss', 'paint'] as const).forEach((k) => run({ lens, inner, shape, rim, gloss, paint }[k].current, f[k], total));
    s.timer = setTimeout(() => {
      if (stay?.()) {
        // El dedo sigue puesto: no se encoge, se queda lista para seguirlo.
        const el = shape.current;
        const now = el ? getComputedStyle(el).transform : 'none';
        const shine = gloss.current ? getComputedStyle(gloss.current).opacity : '1';
        const colour = paint.current ? getComputedStyle(paint.current).opacity : '0';
        stop();
        if (el) run(el, [{ transform: now }, { transform: 'none' }], 200, 'ease-out');
        run(gloss.current, [{ opacity: shine }, { opacity: 1 }], 200, 'ease-out');
        run(paint.current, [{ opacity: colour }, { opacity: GLASS_TINT }], 200, 'ease-out');
        s.anims.forEach((a) => (a.onfinish = () => a.cancel()));
        s.follow = true;
        return;
      }
      s.timer = setTimeout(() => {
        setBusy(false);
        run(holder.current, [{ opacity: 1 }, { opacity: 0 }], FADE, 'ease-out');
        s.timer = setTimeout(close, FADE);
      }, total - FADE - land);
    }, land);
  };

  useEffect(
    () => () => {
      stop();
      cancelAnimationFrame(s.raf);
      s.box = null;
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const api: Lens = {
    busy,
    node: null,
    tap: (from, to, stay) => {
      const again = !!s.box;
      if (!open(from, false)) return false;
      travel(again ? s.p : from, to, again, stay);
      return true;
    },
    start: (p) => {
      const again = !!s.box;
      if (!open(p, true)) return false;
      s.follow = true;
      s.last = s.p;
      if (!again && s.box) {
        const b = s.box;
        const m = springy(0, 1);
        const shapes: Keyframe[] = [];
        const shine: Keyframe[] = [];
        const colour: Keyframe[] = [];
        for (let t = 0; t <= 260; t += STEP) {
          const sx = (s.w + extra * m.x) / W();
          const sy = (b.itemH + out * 2 * m.x) / (b.itemH + out * 2);
          shapes.push({ transform: `scale(${sx}, ${sy})` });
          shine.push({ opacity: Math.min(1, m.x) });
          colour.push({ opacity: 1 - (1 - GLASS_TINT) * Math.min(1, m.x) });
          tick(m, 20, 0.95);
        }
        run(shape.current, shapes, 260);
        run(gloss.current, shine, 260);
        run(paint.current, colour, 260);
      }
      s.anims.forEach((a) => (a.onfinish = () => a.cancel()));
      return true;
    },
    move: (p) => {
      if (!s.follow) return;
      const v = Math.min(1, Math.abs(p - s.last) * 6);
      s.last = p;
      place(p);
      // Se estira al ir deprisa y vuelve sola a su forma.
      if (shape.current) shape.current.style.transform = `scale(${1 + v * 0.1}, ${1 - v * 0.03})`;
      if (rim.current) rim.current.style.opacity = String((REST + v * MOVING) * rimK());
      clearTimeout(s.calm);
      s.calm = setTimeout(() => {
        if (shape.current) shape.current.style.transform = 'none';
        if (rim.current) rim.current.style.opacity = String(REST * rimK());
      }, 60);
    },
    end: (to) => {
      if (!s.box) return;
      const from = where();
      stop();
      if (shape.current) shape.current.style.transform = 'none';
      travel(from, to, true);
    },
  };

  if (box) {
    const w = W();
    const h = box.itemH + out * 2;
    const abs: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', borderRadius: h / 2, boxSizing: 'border-box' };
    api.node = createPortal(
      <div ref={holder} aria-hidden style={{ position: 'fixed', left: box.left, top: box.top, width: 0, height: 0, zIndex: 9000, pointerEvents: 'none' }}>
        <div ref={lens} style={{ position: 'absolute', left: 0, top: -out, width: w, height: h, willChange: 'transform' }}>
          <div ref={shape} style={{ ...abs, transition: 'transform 260ms cubic-bezier(0.3, 0.7, 0.2, 1)', willChange: 'transform' }}>
            {/* Con `gloss` a 0 y `paint` a 1 es idéntica a la marca normal: sale de ella y vuelve a ella sin que se note el cambio. */}
            {/* Casi opaco a propósito: desenfocar lo de detrás en cada fotograma es lo más caro que hay, y aquí no se nota. */}
            <div style={{ ...abs, background: isDark ? '#26263c' : '#fcfcfe' }} />
            <div ref={paint} style={{ ...abs, background: tint, opacity: GLASS_TINT }} />
            <div style={{ ...abs, overflow: 'hidden', isolation: 'isolate' }}>
              <div ref={inner} style={{ position: 'absolute', left: 0, top: out, width: box.cells.reduce((a, b) => a + b.w, 0) * ZOOM, height: box.itemH, display: 'flex', transformOrigin: '0 50%', willChange: 'transform' }}>
                {Array.from({ length: count }, (_, i) => (
                  <div key={i} style={{ width: box.cells[i].w * ZOOM, flexShrink: 0, height: box.itemH, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${ZOOM})` }}>
                    {render(i, dragging)}
                  </div>
                ))}
              </div>
            </div>
            {/* Color solo en los costados, azul y ámbar, como la luz al partirse en un canto de vidrio: casi nada en reposo. */}
            <div
              ref={rim}
              style={{
                ...abs, padding: 3 * small(h), opacity: REST * fine(h), transition: 'opacity 180ms linear',
                WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude',
                background: 'conic-gradient(from 0deg, #ffffff00 0 16%, #ffc07a 21%, #ffffff00 26%, #ffffff00 29%, #7db4ff 33%, #ffffff00 38% 64%, #ffc07a 69%, #ffffff00 73% 77%, #7db4ff 81%, #ffffff00 86%)',
              }}
            />
            <div
              ref={gloss}
              style={{
                ...abs,
                boxShadow: isDark
                  ? 'inset 0 1px 1px rgba(255,255,255,.32), inset 0 -1px 1px rgba(255,255,255,.16), 0 0 0 .5px rgba(255,255,255,.16), 0 4px 14px rgba(0,0,0,.3)'
                  : 'inset 0 1px 1px rgba(255,255,255,.95), inset 0 -1px 1px rgba(255,255,255,.8), inset 0 6px 10px -8px rgba(60,60,110,.2), 0 0 0 .5px rgba(40,40,80,.12), 0 4px 14px rgba(30,30,80,.12)',
              }}
            />
          </div>
        </div>
      </div>,
      document.body,
    );
  }
  return api;
}
