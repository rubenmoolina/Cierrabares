import React, { startTransition, useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Pressable, View } from 'react-native';
import { lensAllowed } from './Lupa';
import { useTheme } from '../theme';
import type { ToggleProps } from './Toggle';

const W = 58;
const H = 28;
const KNOB = 36;
const GAP = 2;
const TRIP = W - KNOB - GAP * 2;
const MS = 210;

/**
 * Interruptor de cristal, como el de iOS 26: al cambiarlo, el botón se hincha, deja ver el color y vuelve a ser blanco.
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
      const [green, knob, white, glass] = ['g', 'k', 'w', 'v'].map((k) => copy.current!.querySelector(`[data-p="${k}"]`)!);
      const o = (easing: string): KeyframeAnimationOptions => ({ duration: MS, easing, fill: 'both' });
      const [a, b] = next ? [0, TRIP] : [TRIP, 0];
      green.animate([{ opacity: next ? 0 : 1 }, { opacity: next ? 1 : 0 }], o('ease-out'));
      knob.animate([{ transform: `translateX(${a}px) scale(1, 1)` }, { transform: `translateX(${(a + b) / 2}px) scale(1.3, 1.45)`, offset: 0.35 }, { transform: `translateX(${b}px) scale(1.2, 1.35)`, offset: 0.65 }, { transform: `translateX(${b}px) scale(1, 1)` }], o('linear'));
      white.animate([{ opacity: 1 }, { opacity: 0, offset: 0.25 }, { opacity: 0, offset: 0.65 }, { opacity: 1 }], o('linear'));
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
  const shadow = '0 0 0 .5px rgba(40,40,80,.06), 0 1px 4px rgba(20,20,50,.22)';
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
        <View pointerEvents="none" style={{ width: W, height: H, borderRadius: H / 2, backgroundColor: on ? c.ok : grey, visibility: fly ? 'hidden' : 'visible' } as any}>
          <View style={{ position: 'absolute', left: GAP + (on ? TRIP : 0), top: GAP, width: KNOB, height: H - GAP * 2, borderRadius: 999, backgroundColor: '#FFFFFF', boxShadow: shadow } as any} />
        </View>
      </Pressable>
      {fly
        ? createPortal(
            <div key={fly.n} ref={copy} aria-hidden style={{ position: 'fixed', left: fly.left, top: fly.top, width: W, height: H, zIndex: 9000, pointerEvents: 'none' }}>
              <div style={{ ...full, background: grey }} />
              <div data-p="g" style={{ ...full, background: c.ok }} />
              <div data-p="k" style={{ position: 'absolute', left: GAP, top: GAP, width: KNOB, height: H - GAP * 2 }}>
                <div data-p="w" style={{ ...full, background: '#fff', boxShadow: shadow }} />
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
