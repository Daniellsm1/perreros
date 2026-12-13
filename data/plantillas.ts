// Plantillas de calificación (Anexo A para búsqueda; fichas por fase para ataque).
import type { Especialidad } from './types';

export type NivelId = 'excelente' | 'bueno' | 'regular' | 'deficiente' | 'no_ejecuta';

export const NIVELES: { id: NivelId; label: string; pct: number }[] = [
  { id: 'excelente', label: 'Excelente', pct: 1 },
  { id: 'bueno', label: 'Bueno', pct: 0.8 },
  { id: 'regular', label: 'Regular', pct: 0.6 },
  { id: 'deficiente', label: 'Deficiente', pct: 0.3 },
  { id: 'no_ejecuta', label: 'No ejecuta', pct: 0 },
];

export const puntos = (max: number, nivel: NivelId) => Math.round(max * (NIVELES.find((n) => n.id === nivel)?.pct ?? 0));

export interface Criterio { id: string; nombre: string; max: number; detalle: string }

export interface Plantilla {
  id: string;
  nombre: string;
  especialidad: Especialidad;
  semanas: [number, number];
  minimo: number; // puntaje para APTO
  criterios: Criterio[];
  faltas: string[]; // faltas críticas → 0/100
  debeSerExcelente?: string; // criterio que debe calificarse Excelente para ser apto
}

const FALTAS_BUSQUEDA = [
  'Contacto físico con la carga explosiva',
  'Agresividad injustificada',
  'Fuga o abandono de tarea',
  'Inducción o manipulación del guía',
];
const FALTAS_ATAQUE = ['Mordida no autorizada', 'Pérdida de control'];

export const PLANTILLAS: Plantilla[] = [
  {
    id: 'busqueda',
    nombre: 'Ficha semanal del binomio (Anexo A)',
    especialidad: 'busqueda',
    semanas: [1, 20],
    minimo: 85,
    faltas: FALTAS_BUSQUEDA,
    criterios: [
      { id: 'sistematica', nombre: 'Sistemática de búsqueda y traílla', max: 25, detalle: 'Cobertura en tres niveles, patrón antihorario o espiral, lectura de corrientes y traílla sin tensión.' },
      { id: 'deteccion', nombre: 'Detección olfativa y precisión de foco', max: 30, detalle: 'Radio ≤ 2.0 m (táctico ≤ 0.5 m) y discriminación de distractores.' },
      { id: 'senalizacion', nombre: 'Señalización pasiva (TFR)', max: 25, detalle: 'Sitz o Platz inmediato, fijación nasal y visual, permanencia y cero contacto.' },
      { id: 'control', nombre: 'Control conductual y seguridad', max: 20, detalle: 'Neutralidad ante disparos y ruidos; protocolos de seguridad y EPP.' },
    ],
  },
  {
    id: 'ataque-f1',
    nombre: 'Fase I · Impulsos, obediencia y agilidad',
    especialidad: 'ataque',
    semanas: [1, 4],
    minimo: 85,
    faltas: FALTAS_ATAQUE,
    criterios: [
      { id: 'impulsos', nombre: 'Potenciación de impulsos y mordida inicial', max: 60, detalle: 'Cobro, arrastre y lucha controlada con motivadores.' },
      { id: 'obediencia', nombre: 'Control de impulsos y obediencia', max: 30, detalle: 'Fuss, Sitz, Platz y Hier bajo distractores.' },
      { id: 'agilidad', nombre: 'Agilidad y desplazamiento', max: 10, detalle: 'Túneles, vallas, empalizadas y pasarelas.' },
    ],
  },
  {
    id: 'ataque-f2',
    nombre: 'Fase II · Mordida, suelta y defensa',
    especialidad: 'ataque',
    semanas: [5, 8],
    minimo: 90,
    faltas: FALTAS_ATAQUE,
    criterios: [
      { id: 'mordida', nombre: 'Mordida plena', max: 30, detalle: 'Completa, firme y centrada en manga y traje.' },
      { id: 'suelta', nombre: 'Suelta "Aus"', max: 30, detalle: 'Liberación inmediata sin tironear ni mordisquear.' },
      { id: 'custodia', nombre: 'Custodia y vigilancia', max: 20, detalle: 'Ladrido o vigilancia estática sin morder sin orden.' },
      { id: 'llamado', nombre: 'Llamado y reorientación', max: 20, detalle: 'Interrumpe la acción y vuelve al mando del guía.' },
    ],
  },
  {
    id: 'ataque-f3',
    nombre: 'Fase III · Escenarios reales',
    especialidad: 'ataque',
    semanas: [9, 12],
    minimo: 90,
    faltas: FALTAS_ATAQUE,
    criterios: [
      { id: 'proteccion', nombre: 'Protección del guía y escolta', max: 25, detalle: 'Respuesta proporcionada; paso a custodia o Platz.' },
      { id: 'instalaciones', nombre: 'Instalaciones y perímetros', max: 25, detalle: 'Patrullaje metódico sin reacciones impulsivas.' },
      { id: 'vehiculos', nombre: 'Vehículos y espacios confinados', max: 25, detalle: 'Aproximación controlada sin golpes ni pérdida de equilibrio.' },
      { id: 'bozal', nombre: 'Bozal de impacto', max: 25, detalle: 'Embate y derribo controlado; obediencia tras el impacto.' },
    ],
  },
  {
    id: 'ataque-f4',
    nombre: 'Fase IV · Alta presión y certificación',
    especialidad: 'ataque',
    semanas: [13, 16],
    minimo: 95,
    faltas: FALTAS_ATAQUE,
    debeSerExcelente: 'suelta_total',
    criterios: [
      { id: 'ejecucion', nombre: 'Ejecución correcta', max: 40, detalle: 'Ataques, llamados, sueltas y custodia.' },
      { id: 'suelta_total', nombre: 'Control de suelta y neutralización', max: 30, detalle: 'Debe ser 100 %: suelta y detención al llamado.' },
      { id: 'estabilidad', nombre: 'Estabilidad ante estímulos', max: 15, detalle: 'Sin desborde ante sonidos y ambiente.' },
      { id: 'resistencia', nombre: 'Resistencia operativa', max: 15, detalle: 'Calidad sostenida en todos los módulos.' },
    ],
  },
];

export const plantillaPorId = (id: string) => PLANTILLAS.find((p) => p.id === id);

export function plantillaPara(esp: Especialidad, semana: number) {
  return PLANTILLAS.find((p) => p.especialidad === esp && semana >= p.semanas[0] && semana <= p.semanas[1]) ?? null;
}

// ---- Explosivos (búsqueda) ----
export const EXPLOSIVOS = ['TNT', 'RDX', 'PETN', 'C-4', 'Semtex', 'ANFO', 'Dinamita', 'Pentolita', 'Pólvora', 'Hidrogel'] as const;
export type ResultadoExp = 'encontro' | 'parcial' | 'no_encontro';
export const RESULTADOS_EXP: { id: ResultadoExp; label: string; pct: number }[] = [
  { id: 'encontro', label: 'Encontró', pct: 100 },
  { id: 'parcial', label: 'Detección parcial', pct: 50 },
  { id: 'no_encontro', label: 'No encontró', pct: 0 },
];
export interface SustanciaEval { explosivo: string; resultado: ResultadoExp }

/** Explosivos que nombra el plan de la semana («TNT / RDX (113.4 g)» → TNT, RDX). */
export function explosivosDePlan(texto = '') {
  const t = texto.toLowerCase();
  return EXPLOSIVOS.filter((e) => t.includes(e.toLowerCase()));
}

export interface DeteccionExp { explosivo: string; pct: number; veces: number; tipo: Resumen['tipo'] }

/** % de detección por explosivo (encontró 100, parcial 50, no 0): ≥ 85 fortaleza, < 70 debilidad. */
export function deteccionPorExplosivo(evs: Evaluacion[]): DeteccionExp[] {
  const acc = new Map<string, { suma: number; n: number }>();
  evs.forEach((ev) =>
    ev.sustancias?.forEach((x) => {
      const pct = RESULTADOS_EXP.find((r) => r.id === x.resultado)?.pct ?? 0;
      const a = acc.get(x.explosivo) ?? { suma: 0, n: 0 };
      acc.set(x.explosivo, { suma: a.suma + pct, n: a.n + 1 });
    })
  );
  return [...acc.entries()]
    .map(([explosivo, { suma, n }]) => {
      const pct = Math.round(suma / n);
      return { explosivo, pct, veces: n, tipo: pct >= 85 ? 'fortaleza' : pct < 70 ? 'debilidad' : 'normal' } as DeteccionExp;
    })
    .sort((a, b) => b.pct - a.pct);
}

/** Criterios + explosivos («Detección de TNT») para las listas de fortalezas y debilidades. */
export function fortalezasYDebilidadesTotal(evs: Evaluacion[]): Resumen[] {
  const exp = deteccionPorExplosivo(evs).map((d) => ({ criterio: `Detección de ${d.explosivo}`, pct: d.pct, tipo: d.tipo }));
  return [...fortalezasYDebilidades(evs), ...exp].sort((a, b) => b.pct - a.pct);
}

// ---- Evaluaciones ----
export interface EvaluacionItem { criterioId: string; nivel: NivelId; observacion?: string }

export interface Evaluacion {
  id: string;
  perroId: string;
  plantillaId: string;
  semana: number;
  fecha: string;
  evaluador: string;
  items: EvaluacionItem[];
  faltaCritica: string | null;
  ambiente?: { temperatura: string; humedad?: string; viento: string };
  /** Solo búsqueda: explosivos trabajados en la sesión y si los encontró. */
  sustancias?: SustanciaEval[];
  falsasAlarmas?: number;
  tiempoMin?: number;
  observaciones: string;
}

export function totalDe(ev: Evaluacion) {
  const pl = plantillaPorId(ev.plantillaId);
  if (!pl || ev.faltaCritica) return 0;
  return pl.criterios.reduce((s, c) => s + puntos(c.max, ev.items.find((i) => i.criterioId === c.id)?.nivel ?? 'no_ejecuta'), 0);
}

export function esApto(ev: Evaluacion) {
  const pl = plantillaPorId(ev.plantillaId);
  if (!pl || ev.faltaCritica) return false;
  if (pl.debeSerExcelente && ev.items.find((i) => i.criterioId === pl.debeSerExcelente)?.nivel !== 'excelente') return false;
  return totalDe(ev) >= pl.minimo;
}

export interface Resumen { criterio: string; pct: number; tipo: 'fortaleza' | 'debilidad' | 'normal' }

/** Promedio % por criterio sobre todas las evaluaciones: ≥ 85 fortaleza, < 70 debilidad. */
export function fortalezasYDebilidades(evs: Evaluacion[]): Resumen[] {
  const acc = new Map<string, { suma: number; n: number }>();
  evs.forEach((ev) => {
    const pl = plantillaPorId(ev.plantillaId);
    pl?.criterios.forEach((c) => {
      const nivel = ev.items.find((i) => i.criterioId === c.id)?.nivel ?? 'no_ejecuta';
      const pct = ev.faltaCritica ? 0 : (puntos(c.max, nivel) / c.max) * 100;
      const a = acc.get(c.nombre) ?? { suma: 0, n: 0 };
      acc.set(c.nombre, { suma: a.suma + pct, n: a.n + 1 });
    });
  });
  return [...acc.entries()]
    .map(([criterio, { suma, n }]) => {
      const pct = Math.round(suma / n);
      return { criterio, pct, tipo: pct >= 85 ? 'fortaleza' : pct < 70 ? 'debilidad' : 'normal' } as Resumen;
    })
    .sort((a, b) => b.pct - a.pct);
}
