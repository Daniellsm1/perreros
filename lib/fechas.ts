// Fechas en formato local 'YYYY-MM-DD' (sin zonas horarias).
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function deIso(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function sumarDias(s: string, n: number) {
  const d = deIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

/** Lunes de la semana que contiene la fecha. */
export function lunesDe(s: string) {
  const d = deIso(s);
  const dia = (d.getDay() + 6) % 7; // 0 = lunes
  d.setDate(d.getDate() - dia);
  return iso(d);
}

export function hoyIso() {
  return iso(new Date());
}

/** "04 ene" o "04 ene 2027" */
export function corta(s: string, conAnio = false) {
  const d = deIso(s);
  const base = `${String(d.getDate()).padStart(2, '0')} ${MESES[d.getMonth()]}`;
  return conAnio ? `${base} ${d.getFullYear()}` : base;
}

export function rango(a: string, b: string) {
  return `${corta(a)} – ${corta(b, true)}`;
}

/** Edad a partir de la fecha de nacimiento: «3 años 4 meses», «8 meses», «Menos de 1 mes». */
export function edadDe(fechaNac: string, hoy = hoyIso()) {
  if (!fechaNac) return '—';
  const n = deIso(fechaNac);
  const h = deIso(hoy);
  let meses = (h.getFullYear() - n.getFullYear()) * 12 + (h.getMonth() - n.getMonth());
  if (h.getDate() < n.getDate()) meses -= 1;
  if (meses < 1) return 'Menos de 1 mes';
  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const txtA = anios ? `${anios} año${anios > 1 ? 's' : ''}` : '';
  const txtM = resto ? `${resto} mes${resto > 1 ? 'es' : ''}` : '';
  return [txtA, txtM].filter(Boolean).join(' ');
}

/** Edad corta para tarjetas: «3 años», «8 meses». */
export function edadCorta(fechaNac: string, hoy = hoyIso()) {
  const e = edadDe(fechaNac, hoy);
  return /año/.test(e) ? e.replace(/ \d+ mes(es)?$/, '') : e;
}

const DIAS_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** "Martes 15 de diciembre de 2026" */
export function larga(s: string) {
  const d = deIso(s);
  return `${DIAS_LARGOS[d.getDay()]} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]} de ${d.getFullYear()}`;
}
