import React, { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { reduceMotion } from '../motion';
import { useTheme } from '../theme';
import type { Lens, LensOptions } from './Lupa';

/**
 * Lupa de cristal (como la de iOS 26) para lo que se desliza: la barra inferior y los selectores.
 *
 * Vive en una capa por encima de toda la app, no dentro de la página. Safari, si algo se anima en medio de una página, rehace
 * como capas sueltas todo lo que va detrás: el contenido desaparecía un momento y daba tirones. Y solo se animan `transform` y
 * `opacity`, que el móvil mueve sin pasar por el código de la app: va fluida aunque la pantalla se esté rehaciendo a la vez.
 */
const ZOOM = 1.16;
const STEP = 1000 / 60;
/** Lo que tarda en irse, ya con la forma y el sitio de la marca normal. */
const FADE = 90;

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
  itemW: number;
  itemH: number;
}

export function useLens({ row, count, pad = 0, out, extra, render }: LensOptions): Lens {
  const { c, isDark } = useTheme();
  const [box, setBox] = useState<Box | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const shape = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const rim = useRef<HTMLDivElement>(null);
  const s = useRef({ box: null as Box | null, p: 0, anims: [] as Animation[], timer: 0 as any, calm: 0 as any, raf: 0, follow: false, last: 0 }).current;

  const W = (b: Box) => b.itemW + extra;
  const lensX = (b: Box, p: number) => `translateX(${p * b.itemW - extra / 2}px)`;
  /**
   * El contenido va en sentido contrario y ampliado: así la lupa aumenta lo que tiene debajo. Deshace además el estirón de la
   * lupa (`sx`, `sy`), para que se deforme el vidrio y no las letras.
   */
  const innerT = (b: Box, p: number, sx = 1, sy = 1, zoom = ZOOM) =>
    `translateX(${W(b) / 2 - ((p + 0.5) * b.itemW * zoom) / sx}px) scale(${zoom / ZOOM / sx}, ${zoom / ZOOM / sy})`;

  const measure = (): Box | null => {
    const r = (row.current as HTMLElement | null)?.getBoundingClientRect?.();
    return r && r.width ? { left: r.left + pad, top: r.top + pad, itemW: (r.width - pad * 2) / count, itemH: r.height - pad * 2 } : null;
  };
  /** Dónde va ahora mismo, también a mitad de un viaje. */
  const where = () => {
    if (!s.box || !lens.current) return s.p;
    const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(lens.current).transform);
    return m ? (parseFloat(m[1].split(',')[4]) + extra / 2) / s.box.itemW : s.p;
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
    lens.current.style.transform = lensX(s.box, p);
    inner.current.style.transform = innerT(s.box, p);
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
    const steps = Math.min(3, Math.abs(to - from));
    const lazy = 1 / (1 + 0.07 * Math.max(0, steps - 1)); // los viajes largos, algo más pausados
    const land = grown ? 90 : 150 + 18 * steps; // cuándo empieza a encogerse
    const total = land + 230;
    const front = springy(from, to);
    const back = springy(from, to);
    const size = springy(grown ? 1 : 0, 1); // 0 = la marca normal, 1 = la lupa
    const H = b.itemH + out * 2;
    const f = { lens: [] as Keyframe[], inner: [] as Keyframe[], shape: [] as Keyframe[], rim: [] as Keyframe[] };
    const at = (hold: boolean) => {
      f.lens = [];
      f.inner = [];
      f.shape = [];
      f.rim = [];
      for (let t = 0; t <= total + 0.1; t += STEP) {
        const p = (front.x + back.x) / 2;
        const g = Math.max(-0.12, size.x);
        const base = b.itemW + extra * g;
        const w = Math.abs(front.x - back.x) * b.itemW + base;
        const sx = w / W(b);
        const sy = ((b.itemH + out * 2 * g) / H) * Math.pow(w / base, -0.32);
        f.lens.push({ transform: lensX(b, p) });
        f.inner.push({ transform: innerT(b, p, sx, sy, 1 + (ZOOM - 1) * Math.max(0, Math.min(1, g))) });
        f.shape.push({ transform: `scale(${sx}, ${sy})` });
        f.rim.push({ opacity: 0.2 + 0.45 * Math.min(1, Math.abs(front.v + back.v) / 12) });
        if (!hold && t >= land) size.to = 0;
        tick(front, 25 * lazy, 0.74);
        tick(back, 16.5 * lazy, 0.86);
        tick(size, size.to ? 27 : 24, size.to ? 0.66 : 0.52);
      }
    };
    at(false);
    place(to);
    s.follow = false;
    (['lens', 'inner', 'shape', 'rim'] as const).forEach((k) => run({ lens, inner, shape, rim }[k].current, f[k], total));
    s.timer = setTimeout(() => {
      if (stay?.()) {
        // El dedo sigue puesto: no se encoge, se queda lista para seguirlo.
        const el = shape.current;
        const now = el ? getComputedStyle(el).transform : 'none';
        stop();
        if (el) run(el, [{ transform: now }, { transform: 'none' }], 160, 'ease-out');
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
        for (let t = 0; t <= 260; t += STEP) {
          const sx = (b.itemW + extra * m.x) / W(b);
          const sy = (b.itemH + out * 2 * m.x) / (b.itemH + out * 2);
          shapes.push({ transform: `scale(${sx}, ${sy})` });
          tick(m, 27, 0.55);
        }
        run(shape.current, shapes, 260);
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
      if (shape.current) shape.current.style.transform = `scale(${1 + v * 0.16}, ${1 - v * 0.09})`;
      if (rim.current) rim.current.style.opacity = String(0.2 + v * 0.4);
      clearTimeout(s.calm);
      s.calm = setTimeout(() => {
        if (shape.current) shape.current.style.transform = 'none';
        if (rim.current) rim.current.style.opacity = '0.2';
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
    const w = W(box);
    const h = box.itemH + out * 2;
    const abs: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', borderRadius: h / 2, boxSizing: 'border-box' };
    const glow = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.95)';
    api.node = createPortal(
      <div ref={holder} aria-hidden style={{ position: 'fixed', left: box.left, top: box.top, width: 0, height: 0, zIndex: 9000, pointerEvents: 'none' }}>
        <div ref={lens} style={{ position: 'absolute', left: 0, top: -out, width: w, height: h, willChange: 'transform' }}>
          <div ref={shape} style={{ ...abs, transition: 'transform 260ms cubic-bezier(0.3, 1.7, 0.5, 1)', willChange: 'transform, opacity', boxShadow: isDark ? '0 8px 22px rgba(0,0,0,.5)' : '0 8px 22px rgba(30,30,80,.2)' }}>
            {/* Casi opaco a propósito: desenfocar lo de detrás en cada fotograma es lo más caro que hay, y aquí no se nota. */}
            <div style={{ ...abs, background: isDark ? 'linear-gradient(rgba(58,57,86,.97), rgba(46,46,71,.97))' : 'linear-gradient(rgba(250,250,254,.97), rgba(255,255,255,.98))' }} />
            <div style={{ ...abs, overflow: 'hidden', isolation: 'isolate' }}>
              <div ref={inner} style={{ position: 'absolute', left: 0, top: out, width: box.itemW * ZOOM * count, height: box.itemH, display: 'flex', transformOrigin: '0 50%', willChange: 'transform' }}>
                {Array.from({ length: count }, (_, i) => (
                  <div key={i} style={{ width: box.itemW * ZOOM, flexShrink: 0, height: box.itemH, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${ZOOM})` }}>
                    {render(i, dragging)}
                  </div>
                ))}
              </div>
            </div>
            {/* Color solo en los costados, azul y ámbar, como la luz al partirse en un canto de vidrio: casi nada en reposo. */}
            <div
              ref={rim}
              style={{
                ...abs, padding: 3, opacity: 0.2, transition: 'opacity 180ms linear',
                WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude',
                background: 'conic-gradient(from 0deg, #ffffff00 0 16%, #ffc07a 21%, #ffffff00 26%, #ffffff00 29%, #7db4ff 33%, #ffffff00 38% 64%, #ffc07a 69%, #ffffff00 73% 77%, #7db4ff 81%, #ffffff00 86%)',
              }}
            />
            <div style={{ ...abs, boxShadow: `inset 0 1.5px 1.5px ${glow}, inset 0 -1.5px 1.5px ${glow}, inset 0 9px 12px -8px ${isDark ? 'rgba(255,255,255,.35)' : 'rgba(60,60,110,.28)'}, inset 0 -8px 12px -9px rgba(60,60,110,.3), 0 0 0 .5px ${isDark ? 'rgba(255,255,255,.3)' : 'rgba(40,40,80,.22)'}`, color: c.text }} />
          </div>
        </div>
      </div>,
      document.body,
    );
  }
  return api;
}
