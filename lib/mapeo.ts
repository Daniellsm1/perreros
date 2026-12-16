// Conversión filas de Supabase (snake_case) ↔ tipos de la app.
import type { DobleCiego } from '@/data/dobleCiego';
import type { Persona } from '@/data/personal';
import type { Evaluacion } from '@/data/plantillas';
import type { OrdenTrabajo } from '@/data/trabajo';
import type { EntradaBitacora, EstadoDia, Perro, RegistroVet } from '@/data/types';

type Fila = Record<string, unknown>;
const num = (v: unknown) => (v == null ? undefined : Number(v));

export const perroDe = (f: Fila): Perro => ({
  id: f.id as string, nombre: f.nombre as string, raza: f.raza as string, sexo: f.sexo as Perro['sexo'],
  fechaNac: f.fecha_nac as string, peso: f.peso as string, microchip: (f.microchip as string) ?? undefined, guia: (f.guia as string) ?? undefined,
  especialidad: f.especialidad as Perro['especialidad'], estado: f.estado as Perro['estado'], canilId: f.canil_id as string,
  motivo: f.motivo as string, cuidados: f.cuidados as string, ultimaRevision: f.ultima_revision as string,
});
export const filaPerro = (p: Perro) => ({
  id: p.id, nombre: p.nombre, raza: p.raza, sexo: p.sexo, fecha_nac: p.fechaNac, peso: p.peso, microchip: p.microchip ?? null, guia: p.guia ?? null,
  especialidad: p.especialidad, estado: p.estado, canil_id: p.canilId, motivo: p.motivo, cuidados: p.cuidados, ultima_revision: p.ultimaRevision,
});

export const evaluacionDe = (f: Fila): Evaluacion => ({
  id: f.id as string, perroId: f.perro_id as string, plantillaId: f.plantilla_id as string, semana: f.semana as number,
  fecha: f.fecha as string, evaluador: f.evaluador as string, items: f.items as Evaluacion['items'], faltaCritica: (f.falta_critica as string) ?? null,
  ambiente: (f.ambiente as Evaluacion['ambiente']) ?? undefined, sustancias: (f.sustancias as Evaluacion['sustancias']) ?? [], falsasAlarmas: num(f.falsas_alarmas), tiempoMin: num(f.tiempo_min),
  observaciones: f.observaciones as string,
});
export const filaEvaluacion = (e: Evaluacion) => ({
  id: e.id, perro_id: e.perroId, plantilla_id: e.plantillaId, semana: e.semana, fecha: e.fecha, evaluador: e.evaluador, items: e.items,
  falta_critica: e.faltaCritica, ambiente: e.ambiente ?? null, sustancias: e.sustancias ?? [], falsas_alarmas: e.falsasAlarmas ?? null, tiempo_min: e.tiempoMin ?? null,
  observaciones: e.observaciones,
});

export const bitacoraDe = (f: Fila): EntradaBitacora => ({
  id: f.id as string, perroId: f.perro_id as string, fecha: f.fecha as string, ejercicios: f.ejercicios as EntradaBitacora['ejercicios'],
  horasOlfativo: Number(f.horas_olfativo), ciclos: num(f.ciclos), tempCorporal: Number(f.temp_corporal), observaciones: f.observaciones as string,
});
export const filaBitacora = (b: EntradaBitacora) => ({
  id: b.id, perro_id: b.perroId, fecha: b.fecha, ejercicios: b.ejercicios, horas_olfativo: b.horasOlfativo, ciclos: b.ciclos ?? null,
  temp_corporal: b.tempCorporal, observaciones: b.observaciones,
});

export const dobleCiegoDe = (f: Fila): DobleCiego => ({
  id: f.id as string, perroId: f.perro_id as string, fecha: f.fecha as string, setTimeMin: f.set_time_min as number,
  pistas: f.pistas as DobleCiego['pistas'], firmas: f.firmas as DobleCiego['firmas'], observaciones: f.observaciones as string,
});
export const filaDobleCiego = (d: DobleCiego) => ({
  id: d.id, perro_id: d.perroId, fecha: d.fecha, set_time_min: d.setTimeMin, pistas: d.pistas, firmas: d.firmas, observaciones: d.observaciones,
});

export const vetDe = (f: Fila): RegistroVet => ({
  id: f.id as string, perroId: f.perro_id as string, fecha: f.fecha as string, peso: f.peso as string, temperatura: Number(f.temperatura),
  vacunas: f.vacunas as string, desparasitacion: f.desparasitacion as string, observaciones: f.observaciones as string, veterinario: f.veterinario as string,
});
export const filaVet = (r: RegistroVet) => ({
  id: r.id, perro_id: r.perroId, fecha: r.fecha, peso: r.peso, temperatura: r.temperatura, vacunas: r.vacunas,
  desparasitacion: r.desparasitacion, observaciones: r.observaciones, veterinario: r.veterinario,
});

export const asistenciaDe = (filas: Fila[]) => {
  const out: Record<string, Record<string, EstadoDia>> = {};
  filas.forEach((f) => ((out[f.perro_id as string] ??= {})[f.fecha as string] = f.estado as EstadoDia));
  return out;
};

export const ordenDe = (f: Fila): OrdenTrabajo => ({
  fecha: f.fecha as string, tamano: Number(f.tamano) as OrdenTrabajo['tamano'],
  grupos: (f.grupos as string[][]) ?? [], creadoPor: (f.creado_por as string) ?? '', creadoEn: f.creado_en as string,
  grupoLlamado: Number(f.grupo_llamado ?? 0), llamadoEn: (f.llamado_en as string) ?? undefined,
});
// grupo_llamado no se envía: lo pone la base (0) y solo lo cambia la función «llamar-grupo».
export const filaOrden = (o: OrdenTrabajo) => ({
  fecha: o.fecha, tamano: o.tamano, grupos: o.grupos, creado_por: o.creadoPor, creado_en: o.creadoEn,
});

export const personaDe = (f: Fila): Persona => ({ id: f.id as string, nombre: f.nombre as string, estado: f.estado as string });
export const filaPersona = (p: Persona, orden: number) => ({ id: p.id, nombre: p.nombre, estado: p.estado, orden });
