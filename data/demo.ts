// Registros de ejemplo generados de forma determinista (se reemplazan con datos reales en Supabase).
import { PLAN } from './plan';
import { EXPLOSIVOS, NIVELES, explosivosDePlan, plantillaPara, type Evaluacion, type NivelId, type ResultadoExp } from './plantillas';
import type { EntradaBitacora, Perro, RegistroVet } from './types';
import { sumarDias } from '@/lib/fechas';

// Pseudoaleatorio estable a partir de una cadena.
function azar(semilla: string) {
  let h = 2166136261;
  for (let i = 0; i < semilla.length; i++) h = Math.imul(h ^ semilla.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

function nivelDemo(semilla: string, sesgo: number): NivelId {
  const r = azar(semilla) * 0.75 + sesgo * 0.25; // sesgo 0..1 = "talento" del perro
  if (r > 0.78) return 'excelente';
  if (r > 0.48) return 'bueno';
  if (r > 0.24) return 'regular';
  if (r > 0.06) return 'deficiente';
  return 'no_ejecuta';
}

// Explosivos de la semana (o 3 al azar si el plan no los nombra). Cada perro tiene un explosivo «difícil».
function sustanciasDemo(id: string, semana: number, texto: string | undefined, talento: number) {
  let lista: string[] = explosivosDePlan(texto);
  if (!lista.length) lista = [...EXPLOSIVOS].filter((e) => azar(id + e + semana) > 0.6).slice(0, 3);
  const dificil = EXPLOSIVOS[Math.floor(azar(id + 'dificil') * EXPLOSIVOS.length)];
  return lista.map((explosivo) => {
    const r = azar(id + explosivo + semana) * 0.6 + talento * 0.4 - (explosivo === dificil ? 0.45 : 0);
    const resultado: ResultadoExp = r > 0.38 ? 'encontro' : r > 0.2 ? 'parcial' : 'no_encontro';
    return { explosivo, resultado };
  });
}

const EVALUADORES = ['Sgto. Rojas', 'Cabo Méndez', 'Inst. Pardo'];
export const SEMANAS_DEMO = 4;

export function evaluacionesDemo(perros: Perro[]): Evaluacion[] {
  const out: Evaluacion[] = [];
  perros.forEach((p) => {
    const talento = azar(p.id + 'talento');
    for (let s = 1; s <= SEMANAS_DEMO; s++) {
      const pl = plantillaPara(p.especialidad, s);
      const sem = PLAN[p.especialidad].find((x) => x.semana === s);
      if (!pl || !sem) continue;
      const mejora = (s - 1) * 0.08;
      out.push({
        id: `ev-${p.id}-${s}`,
        perroId: p.id,
        plantillaId: pl.id,
        semana: s,
        fecha: sumarDias(sem.inicio, 3),
        evaluador: EVALUADORES[Math.floor(azar(p.id + s) * EVALUADORES.length)],
        items: pl.criterios.map((c) => ({ criterioId: c.id, nivel: nivelDemo(`${p.id}${c.id}${s}`, Math.min(1, talento + mejora)) })),
        faltaCritica: null,
        sustancias: p.especialidad === 'busqueda' ? sustanciasDemo(p.id, s, sem.sustancias, talento) : undefined,
        falsasAlarmas: p.especialidad === 'busqueda' ? Math.floor(azar(p.id + 'fa' + s) * 3) : undefined,
        tiempoMin: p.especialidad === 'busqueda' ? 8 + Math.floor(azar(p.id + 't' + s) * 10) : undefined,
        observaciones: '',
      });
    }
  });
  return out;
}

export function vetDemo(perros: Perro[]): RegistroVet[] {
  return perros.flatMap((p) => {
    const t1 = 38.2 + Math.round(azar(p.id + 'v1') * 10) / 10;
    const t2 = p.motivo.startsWith('En observación') ? 39.7 : 38.3 + Math.round(azar(p.id + 'v2') * 10) / 10;
    return [
      { id: `vet-${p.id}-1`, perroId: p.id, fecha: '2026-11-12', peso: p.peso, temperatura: t1, vacunas: 'Rabia y polivalente al día', desparasitacion: 'Interna y externa', observaciones: 'Control mensual sin novedad.', veterinario: 'Dra. Salazar' },
      { id: `vet-${p.id}-2`, perroId: p.id, fecha: '2026-12-08', peso: p.peso, temperatura: t2, vacunas: '—', desparasitacion: '—', observaciones: p.estado === 'veterinaria' ? p.motivo : 'Apto para entrenamiento.', veterinario: 'Dr. Ortiz' },
    ];
  });
}

export function bitacoraDemo(perros: Perro[]): EntradaBitacora[] {
  return perros.flatMap((p) => {
    const sem = PLAN[p.especialidad].find((s) => s.semana === 1)!;
    return [0, 1, 2, 3].map((d) => ({
      id: `bit-${p.id}-${d}`,
      perroId: p.id,
      fecha: sumarDias(sem.inicio, d),
      ejercicios: sem.ejercicios.map((e, i) => ({ nombre: e, nivel: NIVELES[Math.floor(azar(p.id + d + i) * 3)].id })),
      horasOlfativo: p.especialidad === 'busqueda' ? 1 + Math.round(azar(p.id + 'h' + d) * 2) / 2 : 0,
      tempCorporal: 38.4 + Math.round(azar(p.id + 'tc' + d) * 8) / 10,
      observaciones: '',
    }));
  });
}
