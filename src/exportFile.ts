// Entrega un fichero CSV al usuario según la plataforma.
import { Platform, Share } from 'react-native';

export async function exportCsv(csv: string, filename: string): Promise<void> {
  if (Platform.OS !== 'web') {
    await Share.share({ message: csv, title: filename });
    return;
  }

  const file = new File([csv], filename, { type: 'text/csv' });
  // En iPhone/Android la hoja de compartir permite guardarlo en Archivos, enviarlo por WhatsApp, etc.
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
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
  URL.revokeObjectURL(url);
}
