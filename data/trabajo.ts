// Orden de trabajo del día: el administrador sortea al personal DISPONIBLE en grupos de 1 a 4.
// El orden guarda una copia de los nombres: así lo ven todos los roles (la lista de personal es solo del admin)
// y no cambia aunque después alguien cambie de estado.

export const TAMANOS = [1, 2, 3, 4] as const;
export type Tamano = (typeof TAMANOS)[number];
export const ESTADO_SORTEO = 'DISPONIBLE';

export interface OrdenTrabajo {
  fecha: string; // 'YYYY-MM-DD' — uno solo por día
  tamano: Tamano;
  grupos: string[][]; // nombres de las personas, en el orden en que se trabaja
  creadoPor: string;
  creadoEn: string; // ISO con hora
  grupoLlamado?: number; // 0 o vacío = ningún grupo llamado; N = el grupo N está en turno
  llamadoEn?: string; // hora del último llamado (ISO)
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
export function sortearGrupos<T>(lista: T[], tamano: number): T[][] {
  const mezcla = barajar(lista);
  const grupos: T[][] = [];
  for (let i = 0; i < mezcla.length; i += tamano) grupos.push(mezcla.slice(i, i + tamano));
  return grupos;
}

/** Tamaños resultantes sin sortear (vista previa): 9 en grupos de 4 → 4 · 4 · 1. */
export function tamanosDe(n: number, t: number) {
  const out: number[] = [];
  for (let i = 0; i < n; i += t) out.push(Math.min(t, n - i));
  return out;
}

/** Orden de la versión anterior (sorteaba caninos): sus grupos tienen ids de perros en vez de nombres. */
export const esOrdenAnterior = (o: OrdenTrabajo, esPerro: (id: string) => boolean) => o.grupos.flat().some(esPerro);
