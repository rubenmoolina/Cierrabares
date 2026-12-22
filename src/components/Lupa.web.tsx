import React, { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { reduceMotion } from '../motion';
import { useTheme } from '../theme';
import { lensMs } from '../webMotion';
import type { Lens, LensOptions } from './Lupa';

/**
 * Lupa de cristal (como la de iOS 26) para lo que se desliza: la barra inferior y los selectores.
 *
 * Vive en una capa por encima de toda la app, no dentro de la página. Safari, si algo se anima en medio de una página, rehace
 * como capas sueltas todo lo que va detrás: el contenido desaparecía un momento y daba tirones. Y solo se animan `transform` y
 * `opacity`, que el móvil mueve sin pasar por el código de la app: va fluida aunque la pantalla se esté rehaciendo a la vez.
 */
const ZOOM = 1.16;
const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
/** Lo que tarda en deshacerse al llegar. */
const FADE = 110;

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
  // El contenido va en sentido contrario y ampliado: así la lupa aumenta lo que tiene debajo.
  const innerX = (b: Box, p: number) => `translateX(${W(b) / 2 - (p + 0.5) * b.itemW * ZOOM}px)`;
  /** Encogida al tamaño exacto de la marca normal, para salir de ella y volver a ella sin salto. */
  const small = (b: Box) => `scale(${b.itemW / W(b)}, ${b.itemH / (b.itemH + out * 2)})`;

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
    inner.current.style.transform = innerX(s.box, p);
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
  const run = (el: HTMLElement | null, frames: Keyframe[], duration: number, easing = EASE) => {
    if (el) s.anims.push(el.animate(frames, { duration, easing, fill: 'both' }));
  };
  /** Vuelve al tamaño de la marca, la destapa y se va. */
  const dissolve = () => {
    const b = s.box;
    if (!b || !shape.current) return close();
    setBusy(false);
    s.anims.push(shape.current.animate([{ transform: 'none', opacity: 1 }, { transform: `scale(${(1 + b.itemW / W(b)) / 2}, ${(1 + b.itemH / (b.itemH + out * 2)) / 2})`, opacity: 0 }], { duration: FADE, easing: 'ease-out', fill: 'both' }));
    s.timer = setTimeout(close, FADE);
  };
  const travel = (from: number, to: number, ms: number, grow: boolean, stay?: () => boolean) => {
    const b = s.box;
    if (!b) return;
    place(to);
    s.follow = false;
    run(lens.current, [{ transform: lensX(b, from) }, { transform: lensX(b, to) }], ms);
    run(inner.current, [{ transform: innerX(b, from) }, { transform: innerX(b, to) }], ms);
    run(shape.current, [{ transform: grow ? small(b) : 'none' }, { transform: 'scale(1.07, 0.96)', offset: 0.4 }, { transform: 'none' }], ms, 'ease-out');
    run(rim.current, [{ opacity: 0.6 }, { opacity: 0.2 }], ms, 'linear');
    s.timer = setTimeout(() => {
      if (!stay?.()) return dissolve();
      // El dedo sigue puesto: se queda, lista para seguirlo.
      stop();
      s.follow = true;
    }, ms);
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
      travel(again ? s.p : from, to, lensMs(to - from), !again, stay);
      return true;
    },
    start: (p) => {
      const again = !!s.box;
      if (!open(p, true)) return false;
      s.follow = true;
      s.last = s.p;
      if (!again && s.box) run(shape.current, [{ transform: small(s.box) }, { transform: 'none' }], 140, 'ease-out');
      s.anims.forEach((a) => (a.onfinish = () => a.cancel()));
      return true;
    },
    move: (p) => {
      if (!s.follow) return;
      const v = Math.min(1, Math.abs(p - s.last) * 6);
      s.last = p;
      place(p);
      // Se estira al ir deprisa y vuelve sola a su forma.
      if (shape.current) shape.current.style.transform = `scale(${1 + v * 0.1}, ${1 - v * 0.06})`;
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
      travel(from, to, 160, false);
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
          <div ref={shape} style={{ ...abs, transition: 'transform 140ms ease-out', willChange: 'transform, opacity', boxShadow: isDark ? '0 8px 22px rgba(0,0,0,.5)' : '0 8px 22px rgba(30,30,80,.2)' }}>
            {/* Casi opaco a propósito: desenfocar lo de detrás en cada fotograma es lo más caro que hay, y aquí no se nota. */}
            <div style={{ ...abs, background: isDark ? 'linear-gradient(rgba(58,57,86,.97), rgba(46,46,71,.97))' : 'linear-gradient(rgba(250,250,254,.97), rgba(255,255,255,.98))' }} />
            <div style={{ ...abs, overflow: 'hidden', isolation: 'isolate' }}>
              <div ref={inner} style={{ position: 'absolute', left: 0, top: out, width: box.itemW * ZOOM * count, height: box.itemH, display: 'flex', willChange: 'transform' }}>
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
