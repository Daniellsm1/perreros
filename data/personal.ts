// Personal de la unidad (solo lo ve y edita el administrador). El estado se mantiene hasta que se cambie.

export interface Persona {
  id: string;
  nombre: string;
  estado: string; // uno de ESTADOS_BASE o un estado creado por el admin
}

export const ESTADOS_BASE = ['DISPONIBLE', 'VACACIONES', 'AGREGADO', 'COMISIÓN', 'NO DISPONIBLE'] as const;
export const ESTADO_INICIAL = 'DISPONIBLE';
export const FILAS_INICIALES = 12;
export const MAX_PERSONAS = 50;

/** Nombre de estado normalizado: mayúsculas y espacios simples. */
export const normalizarEstado = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleUpperCase('es');

/** «DISPONIBLE» → «Disponible», «NO DISPONIBLE» → «No disponible». */
export const estadoLegible = (s: string) => s.charAt(0) + s.slice(1).toLocaleLowerCase('es');

export const esEstadoBase = (s: string) => (ESTADOS_BASE as readonly string[]).includes(s);
