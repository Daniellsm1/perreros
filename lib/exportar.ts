import { Platform } from 'react-native';
import * as Print from 'expo-print';

/**
 * Abre el diálogo de impresión con el HTML del reporte; allí se elige "Guardar como PDF".
 * Web: iframe oculto (no imprime la app). Nativo: diálogo del sistema vía expo-print.
 */
export async function exportarPdf(html: string) {
  if (Platform.OS !== 'web') {
    await Print.printAsync({ html });
    return;
  }
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(iframe);
  await new Promise<void>((ok) => {
    iframe.onload = () => ok();
    iframe.srcdoc = html;
  });
  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  setTimeout(() => iframe.remove(), 60_000);
}
