// Orden de trabajo del día: el administrador sortea a los caninos disponibles en grupos de 1 a 4.
import type { BloqueId, Perro } from '@/data/types';

// El administrador puede marcar uno o varios bloques a la vez (A y B, B y C, los tres…).
export const BLOQUES_TODOS: BloqueId[] = ['A', 'B', 'C'];
export const TAMANOS = [1, 2, 3, 4] as const;
export type Tamano = (typeof TAMANOS)[number];

export interface OrdenTrabajo {
  fecha: string; // 'YYYY-MM-DD' — uno solo por día
  bloques: BloqueId[]; // bloques incluidos en el sorteo (al menos uno)
  tamano: Tamano;
  grupos: string[][]; // ids de perros, en el orden en que se entrenan
  creadoPor: string;
  creadoEn: string; // ISO con hora
}

/** Entero aleatorio en [0, n): usa crypto si está disponible. */
function azar(n: number) {
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    const b = new Uint32Array(1);
    c.getRandomValues(b);
    return b[0] % n;
  }
  return Math.floor(Math.random() * n);
}

/** Fisher–Yates: cada orden posible es igual de probable. */
export function barajar<T>(lista: T[]): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = azar(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Baraja y corta en grupos del tamaño pedido; el último grupo lleva los que sobren (puede quedar más pequeño). */
export function sortearGrupos(ids: string[], tamano: number): string[][] {
  const mezcla = barajar(ids);
  const grupos: string[][] = [];
  for (let i = 0; i < mezcla.length; i += tamano) grupos.push(mezcla.slice(i, i + tamano));
  return grupos;
}

export const enBloques = (p: Perro, bloques: BloqueId[]) => bloques.some((b) => p.canilId.startsWith(`${b}-`));

/** «Bloque A», «Bloques A y B», «Todos los bloques». */
export function nombreBloques(bloques: BloqueId[]) {
  const l = BLOQUES_TODOS.filter((b) => bloques.includes(b));
  if (l.length === BLOQUES_TODOS.length) return 'Todos los bloques';
  if (l.length === 1) return `Bloque ${l[0]}`;
  return `Bloques ${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
}

/** Órdenes guardados en el dispositivo con el formato anterior (un solo bloque o «todos»). */
export function normalizarOrden(o: OrdenTrabajo & { bloque?: string }): OrdenTrabajo {
  if (Array.isArray(o.bloques) && o.bloques.length) return o;
  const { bloque, ...resto } = o;
  return { ...resto, bloques: bloque && bloque !== 'todos' ? [bloque as BloqueId] : [...BLOQUES_TODOS] };
}
