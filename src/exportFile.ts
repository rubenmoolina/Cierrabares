// Entrega un fichero CSV al usuario según la plataforma.
import { Platform, Share } from 'react-native';

/** Devuelve si la copia ha salido de la app (false si se cierra el menú de compartir sin elegir nada). */
export async function exportCsv(csv: string, filename: string): Promise<boolean> {
  if (Platform.OS !== 'web') {
    const r = await Share.share({ message: csv, title: filename });
    return r.action !== Share.dismissedAction;
  }

  const file = new File([csv], filename, { type: 'text/csv' });
  // En iPhone/Android la hoja de compartir permite guardarlo en Archivos, enviarlo por WhatsApp, etc.
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: filename });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // Si falla por otro motivo, caemos a la descarga normal.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari puede cancelar la descarga si la dirección desaparece en el acto.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}
