// Geometría de gráficas compartida entre la app (react-native-svg) y el reporte PDF (SVG en HTML).
import { esApto, plantillaPorId, puntos, totalDe, type Evaluacion } from '@/data/plantillas';

export interface Eje { label: string; pct: number }

/** Promedio % por criterio de la plantilla más reciente (ejes del radar). */
export function ejesRadar(evs: Evaluacion[]): { plantilla: string; ejes: Eje[] } | null {
  const ultima = evs[evs.length - 1];
  const pl = ultima && plantillaPorId(ultima.plantillaId);
  if (!pl) return null;
  const mismas = evs.filter((e) => e.plantillaId === pl.id);
  const ejes = pl.criterios.map((c) => {
    const suma = mismas.reduce((s, e) => {
      const nivel = e.items.find((i) => i.criterioId === c.id)?.nivel ?? 'no_ejecuta';
      return s + (e.faltaCritica ? 0 : (puntos(c.max, nivel) / c.max) * 100);
    }, 0);
    return { label: c.nombre, pct: Math.round(suma / mismas.length) };
  });
  return { plantilla: pl.nombre, ejes };
}

export function radar(ejes: Eje[], size: number, margen = 0) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - margen;
  const n = ejes.length;
  const punto = (i: number, f: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: cx + Math.cos(a) * r * f, y: cy + Math.sin(a) * r * f, cos: Math.cos(a) };
  };
  const anillos = [0.25, 0.5, 0.75, 1].map((f) => ejes.map((_, i) => punto(i, f)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  const umbral = ejes.map((_, i) => punto(i, 0.85)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const rayos = ejes.map((_, i) => punto(i, 1));
  const etiquetas = ejes.map((e, i) => {
    const p = punto(i, 1.13);
    return { ...e, x: p.x, y: p.y, ancla: (Math.abs(p.cos) < 0.2 ? 'middle' : p.cos > 0 ? 'start' : 'end') as 'middle' | 'start' | 'end' };
  });
  const poligono = ejes.map((e, i) => punto(i, Math.max(0.02, e.pct / 100)));
  return { cx, cy, r, anillos, umbral, rayos, etiquetas, poligono, poligonoTxt: poligono.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') };
}

export const ESCALA_MIN = 40;

/** Línea de evolución: totales por evaluación en escala 40–100. */
export function linea(evs: Evaluacion[], w: number, h: number, pad = { l: 36, r: 16, t: 16, b: 28 }) {
  const y = (v: number) => pad.t + (1 - (Math.max(ESCALA_MIN, Math.min(100, v)) - ESCALA_MIN) / (100 - ESCALA_MIN)) * (h - pad.t - pad.b);
  const n = evs.length;
  const x = (i: number) => (n <= 1 ? (pad.l + w - pad.r) / 2 : pad.l + (i * (w - pad.l - pad.r)) / (n - 1));
  const pts = evs.map((e, i) => ({ x: x(i), y: y(totalDe(e)), total: totalDe(e), apto: esApto(e), semana: e.semana }));
  const minimo = plantillaPorId(evs[n - 1]?.plantillaId ?? '')?.minimo ?? 85;
  return {
    pts,
    path: pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    area: pts.length ? `M${pts[0].x.toFixed(1)},${y(ESCALA_MIN)} ${pts.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} L${pts[pts.length - 1].x.toFixed(1)},${y(ESCALA_MIN)} Z` : '',
    umbralY: y(minimo),
    minimo,
    guias: [40, 60, 80, 100].map((v) => ({ v, y: y(v) })),
    base: h - pad.b,
    izq: pad.l,
    der: w - pad.r,
  };
}
