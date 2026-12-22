import React from 'react';
import { hapticsOn } from '../haptics';

/**
 * Golpecito en iPhone. Safari no deja vibrar por código, y desde iOS 26.5 tampoco vale pulsar un interruptor oculto desde el
 * programa: solo vibra si el dedo lo toca de verdad. Por eso esta etiqueta invisible cubre el botón: el toque cae en ella, el
 * botón lo recibe igual y ella se lo pasa a su interruptor. Va dentro del botón y solo se pone cuando el toque va a servir.
 * Ojo: no se puede quitar al pulsar. El navegador avisa al interruptor después del botón, y si ya no está no vibra.
 */
export function HapticTap() {
  // En Android vibra navigator.vibrate; aquí no hace falta nada.
  if (!hapticsOn() || typeof navigator === 'undefined' || typeof navigator.vibrate === 'function') return null;
  return (
    <label aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 2, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
      <input
        type="checkbox"
        {...({ switch: '' } as object)}
        tabIndex={-1}
        // El toque ya ha llegado al botón: si este segundo clic subiera, el botón se pulsaría dos veces.
        onClick={(e) => e.stopPropagation()}
        style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, margin: 0, visibility: 'hidden' }}
      />
    </label>
  );
}
