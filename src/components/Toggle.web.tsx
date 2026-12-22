import React, { startTransition, useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Pressable, View } from 'react-native';
import { lensAllowed } from './Lupa';
import { useTheme } from '../theme';
import type { ToggleProps } from './Toggle';

// Carril fino y botón redondo que sobresale.
const W = 44;
const H = 22;
const RAIL = 15;
const TRIP = W - H;
const MS = 270;

/**
 * Interruptor con carril fino y botón redondo. Al cambiarlo, el botón se hincha como una gota de cristal, deja ver el carril y se asienta.
 * El cambio se ve en una copia por encima de la app (por lo mismo que la lupa: ver Lupa.web.tsx); el de la página salta ya a su sitio.
 */
export function Toggle({ value, onValueChange, disabled, label }: ToggleProps) {
  const { c, isDark } = useTheme();
  // Cambia en el mismo toque; lo que dependa del ajuste (rehacer las pantallas) se prepara después.
  const [on, setOn] = useState(value);
  const want = useRef<boolean | null>(null);
  const real = useRef(value);
  real.current = value;
  const [fly, setFly] = useState<{ left: number; top: number; to: boolean; n: number } | null>(null);
  const root = useRef<any>(null);
  const copy = useRef<HTMLDivElement>(null);
  const timers = useRef<any[]>([]);
  const count = useRef(0);
  useEffect(() => {
    if (want.current !== null && want.current !== value) return; // un cambio anterior que llega tarde
    want.current = null;
    setOn(value);
  }, [value]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const flip = () => {
    const next = !on;
    clear();
    want.current = next;
    const r = (root.current as HTMLElement | null)?.getBoundingClientRect?.();
    const show = !!r && lensAllowed();
    flushSync(() => {
      setOn(next);
      setFly(show ? { left: r!.left, top: r!.top, to: next, n: ++count.current } : null);
    });
    if (show && copy.current) {
      const [green, knob, before, after, glass] = ['g', 'k', 'b', 'a', 'v'].map((k) => copy.current!.querySelector(`[data-p="${k}"]`)!);
      const o = (easing: string): KeyframeAnimationOptions => ({ duration: MS, easing, fill: 'both' });
      const [a, b] = next ? [0, TRIP] : [TRIP, 0];
      green.animate([{ opacity: next ? 0 : 1 }, { opacity: next ? 1 : 0 }], o('ease-out'));
      knob.animate([{ transform: `translateX(${a}px) scale(1, 1)` }, { transform: `translateX(${(a + b) / 2}px) scale(1.75, 1.45)`, offset: 0.35 }, { transform: `translateX(${b}px) scale(1.5, 1.4)`, offset: 0.65 }, { transform: `translateX(${b}px) scale(1, 1)` }], o('linear'));
      before.animate([{ opacity: 1 }, { opacity: 0, offset: 0.25 }, { opacity: 0 }], o('linear'));
      after.animate([{ opacity: 0 }, { opacity: 0, offset: 0.65 }, { opacity: 1 }], o('linear'));
      glass.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], o('linear'));
      timers.current.push(setTimeout(() => setFly(null), MS));
    }
    startTransition(() => onValueChange(next));
    // Si el cambio no se ha aceptado, vuelve a su sitio.
    timers.current.push(
      setTimeout(() => {
        want.current = null;
        setOn(real.current);
      }, 1500),
    );
  };
  useEffect(() => {
    if (!fly) return;
    // Si la página se desplaza, la copia se quedaría flotando: fuera.
    const off = () => setFly(null);
    document.addEventListener('scroll', off, true);
    return () => document.removeEventListener('scroll', off, true);
  }, [fly]);

  const grey = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(60,60,90,0.2)';
  const shadow = '0 1px 3px rgba(0,0,0,.45)';
  const knobOf = (v: boolean) => (v ? '#009688' : '#FAFAFA');
  const rail: React.CSSProperties = { position: 'absolute', left: 2, right: 2, top: (H - RAIL) / 2, height: RAIL, borderRadius: RAIL / 2 };
  const full: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', borderRadius: 999 };
  return (
    <>
      <Pressable
        ref={root}
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        hitSlop={10}
        onPress={flip}
        {...({
          onKeyDown: (e: any) => {
            if (e.key !== ' ') return;
            e.preventDefault();
            flip();
          },
        } as any)}
        style={{ width: W, height: H, opacity: disabled ? 0.45 : 1, ...({ userSelect: 'none', WebkitTouchCallout: 'none' } as any) }}
      >
        <View pointerEvents="none" style={{ width: W, height: H, visibility: fly ? 'hidden' : 'visible' } as any}>
          <View style={{ ...(rail as any), backgroundColor: on ? c.ok : grey }} />
          <View style={{ position: 'absolute', left: on ? TRIP : 0, top: 0, width: H, height: H, borderRadius: H / 2, backgroundColor: knobOf(on), boxShadow: shadow } as any} />
        </View>
      </Pressable>
      {fly
        ? createPortal(
            <div key={fly.n} ref={copy} aria-hidden style={{ position: 'fixed', left: fly.left, top: fly.top, width: W, height: H, zIndex: 9000, pointerEvents: 'none' }}>
              <div style={{ ...rail, background: grey }} />
              <div data-p="g" style={{ ...rail, background: c.ok }} />
              <div data-p="k" style={{ position: 'absolute', left: 0, top: 0, width: H, height: H }}>
                <div data-p="b" style={{ ...full, background: knobOf(!fly.to), boxShadow: shadow }} />
                <div data-p="a" style={{ ...full, background: knobOf(fly.to), boxShadow: shadow, opacity: 0 }} />
                <div
                  data-p="v"
                  style={{ ...full, background: 'rgba(255,255,255,0.32)', boxShadow: 'inset 0 1px 1px rgba(255,255,255,.95), inset 0 -1px 1px rgba(255,255,255,.8), inset 3px 0 4px -3px rgba(125,180,255,.55), inset -3px 0 4px -3px rgba(255,192,122,.6), 0 0 0 .5px rgba(40,40,80,.22), 0 5px 12px rgba(20,20,50,.24)' }}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
