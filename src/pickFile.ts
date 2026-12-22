// Elegir una copia guardada en el dispositivo (solo en la web: iPhone y navegador).
import { Platform } from 'react-native';

export const canPickFile = Platform.OS === 'web';

/** Abre el selector de archivos y devuelve el texto. null si se cancela. */
export function pickTextFile(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,.txt,text/csv,text/comma-separated-values,text/plain';
    input.style.display = 'none';
    const done = (v: string | null) => {
      input.remove();
      resolve(v);
    };
    input.addEventListener('cancel', () => done(null));
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return done(null);
      try {
        const bytes = await file.arrayBuffer();
        const utf8 = new TextDecoder('utf-8').decode(bytes);
        // Un CSV guardado de nuevo con Excel puede venir en la codificación antigua: así no se rompen las tildes.
        done(utf8.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(bytes) : utf8);
      } catch (e) {
        input.remove();
        reject(e);
      }
    });
    document.body.appendChild(input);
    input.click();
  });
}
