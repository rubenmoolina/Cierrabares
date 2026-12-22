import React, { startTransition, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Switch, View } from 'react-native';
import { lensAllowed } from './Lupa';
import { ms } from '../motion';
import { useTheme } from '../theme';
import { CURVE } from '../webMotion';

const W = 58;
const H = 28;
const KNOB = 36;
const GAP = 2;

interface Props {
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}

/** Interruptor. En la web, como en iOS 26: al tocarlo el botón se hincha, se vuelve de cristal y deja ver el color al cruzar. */
export function Toggle({ value, onValueChange, disabled, label }: Props) {
  const { c, isDark } = useTheme();
  const [glass, setGlass] = useState(false);
  const timer = useRef<any>(null);
  // El botón cambia en el mismo toque; lo que dependa del ajuste (rehacer las pantallas) se prepara después, sin frenarlo.
  const [on, setOn] = useState(value);
  const real = useRef(value);
  real.current = value;
  const check = useRef<any>(null);
  useEffect(() => setOn(value), [value]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(check.current);
    },
    [],
  );
  if (Platform.OS !== 'web') return <Switch value={value} disabled={disabled} onValueChange={onValueChange} trackColor={{ true: c.ok }} accessibilityLabel={label} />;

  const melt = () => {
    clearTimeout(timer.current);
    if (!disabled && lensAllowed()) setGlass(true);
  };
  const settle = (after = 0) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setGlass(false), after);
  };
  const flip = () => {
    melt();
    settle(300);
    const next = !on;
    setOn(next);
    startTransition(() => onValueChange(next));
    // Si el cambio no se ha aceptado, vuelve a su sitio.
    clearTimeout(check.current);
    check.current = setTimeout(() => setOn(real.current), 1500);
  };
  const move = (props: string, d: number) => ({ transitionProperty: props, transitionDuration: `${ms(d)}ms`, transitionTimingFunction: CURVE });
  const web = {
    onKeyDown: (e: any) => {
      if (e.key !== ' ') return;
      e.preventDefault();
      flip();
    },
  } as any;
  return (
    <Pressable
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      hitSlop={10}
      onTouchStart={melt}
      onTouchEnd={() => settle(300)}
      onTouchCancel={() => settle()}
      onPress={flip}
      {...web}
      style={{ width: W, height: H, opacity: disabled ? 0.45 : 1, ...({ userSelect: 'none', WebkitTouchCallout: 'none' } as any) }}
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: H / 2, backgroundColor: on ? c.ok : isDark ? 'rgba(255,255,255,0.2)' : 'rgba(60,60,90,0.2)', ...(move('background-color', 260) as any) }} />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute', left: GAP, top: GAP, width: KNOB, height: H - GAP * 2, borderRadius: 999,
          backgroundColor: glass ? 'rgba(255,255,255,0.32)' : '#FFFFFF',
          transform: [{ translateX: on ? W - KNOB - GAP * 2 : 0 }, { scaleX: glass ? 1.32 : 1 }, { scaleY: glass ? 1.5 : 1 }],
          ...(move('transform, background-color, box-shadow', 300) as any),
          ...({ boxShadow: glass
            ? 'inset 0 1px 1px rgba(255,255,255,.95), inset 0 -1px 1px rgba(255,255,255,.8), inset 3px 0 4px -3px rgba(125,180,255,.55), inset -3px 0 4px -3px rgba(255,192,122,.6), 0 0 0 .5px rgba(40,40,80,.22), 0 5px 12px rgba(20,20,50,.24)'
            : 'inset 0 0 0 rgba(255,255,255,0), inset 0 0 0 rgba(255,255,255,0), inset 0 0 0 rgba(125,180,255,0), inset 0 0 0 rgba(255,192,122,0), 0 0 0 .5px rgba(40,40,80,.06), 0 1px 4px rgba(20,20,50,.22)' } as any),
        }}
      />
    </Pressable>
  );
}
