import React from 'react';
import { Switch } from 'react-native';
import { useTheme } from '../theme';

export interface ToggleProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}

/** Interruptor. En el móvil, el del sistema; en la web, el de cristal de Toggle.web.tsx. */
export function Toggle({ value, onValueChange, disabled, label }: ToggleProps) {
  const { c } = useTheme();
  return <Switch value={value} disabled={disabled} onValueChange={onValueChange} trackColor={{ true: c.ok }} accessibilityLabel={label} />;
}
