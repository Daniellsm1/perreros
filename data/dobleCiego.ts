// Registro de evaluación doble ciego (Anexo B). Solo perros de búsqueda.
export const PISTAS = [
  { n: 1, escenario: 'Vehículo liviano', blanco: false },
  { n: 2, escenario: 'Edificación (Oficina 102)', blanco: false },
  { n: 3, escenario: 'Blanco A', blanco: true },
  { n: 4, escenario: 'Paquetería', blanco: false },
  { n: 5, escenario: 'Aeronave (carga DPE)', blanco: false },
  { n: 6, escenario: 'Blanco B', blanco: true },
  { n: 7, escenario: 'Vehículo de carga (chasis)', blanco: false },
  { n: 8, escenario: 'Edificación (Bodega B)', blanco: false },
  { n: 9, escenario: 'Equipaje en cinta', blanco: false },
  { n: 10, escenario: 'Blanco C', blanco: true },
] as const;

export type ResultadoPista = 'detecto' | 'no_detecto' | 'blanco_ok' | 'blanco_marco';

export const RESULTADOS: Record<ResultadoPista, string> = {
  detecto: 'Detección correcta',
  no_detecto: 'No detectó',
  blanco_ok: 'Sin marcación (correcto)',
  blanco_marco: 'Marcó en blanco (falsa alarma)',
};

export interface Pista { resultado: ResultadoPista | null; sustancia: string; tiempo: string; falsasAlarmas: number }

export interface DobleCiego {
  id: string;
  perroId: string;
  fecha: string;
  setTimeMin: number;
  pistas: Pista[]; // 10, en el orden de PISTAS
  firmas: { oficial: string; instructor: string; veterinario: string; comandante: string };
  observaciones: string;
}

export const SET_TIME_MIN = 20;

/** Sensibilidad = aciertos en pistas con carga; falsas alarmas = (FA registradas + blancos marcados) / 10 pistas. */
export function dictamen(dc: Pick<DobleCiego, 'pistas' | 'setTimeMin'>) {
  const conCarga = PISTAS.filter((p) => !p.blanco);
  const aciertos = conCarga.filter((p) => dc.pistas[p.n - 1]?.resultado === 'detecto').length;
  const sensibilidad = Math.round((aciertos / conCarga.length) * 100);
  const fa = dc.pistas.reduce((s, p) => s + (p.falsasAlarmas || 0) + (p.resultado === 'blanco_marco' ? 1 : 0), 0);
  const tasaFA = Math.round((fa / PISTAS.length) * 100);
  const certificado = sensibilidad >= 95 && tasaFA <= 10 && dc.setTimeMin >= SET_TIME_MIN;
  return { aciertos, conCarga: conCarga.length, sensibilidad, fa, tasaFA, certificado };
}
