// Reporte imprimible (HTML claro, apto para "Guardar como PDF") de la ficha de un canino.
import { ESTADOS } from '@/constants/theme';
import { PISTAS, RESULTADOS, dictamen, type DobleCiego } from '@/data/dobleCiego';
import { NIVELES, RESULTADOS_EXP, deteccionPorExplosivo, esApto, fortalezasYDebilidadesTotal, plantillaPorId, puntos, totalDe, type Evaluacion } from '@/data/plantillas';
import type { Canil, EntradaBitacora, Perro, RegistroVet } from '@/data/types';
import { corta, edadDe, hoyIso } from '@/lib/fechas';
import { ejesRadar, linea, radar } from '@/lib/graficas';

const AMBAR = '#B86E00'; // acento oscurecido para papel blanco
const ROJO = '#C0392B';
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const nivel = (id: string) => NIVELES.find((n) => n.id === id)?.label ?? id;

export interface DatosReporte {
  perro: Perro;
  canil: Canil;
  evaluaciones: Evaluacion[];
  bitacora: EntradaBitacora[];
  vet: RegistroVet[];
  dobleCiego: DobleCiego[];
}

function svgRadar(evs: Evaluacion[]) {
  const d = ejesRadar(evs);
  if (!d) return '';
  const size = 240;
  const g = radar(d.ejes, size, 28);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${g.anillos.map((a) => `<polygon points="${a}" fill="none" stroke="#DDD" />`).join('')}
    ${g.rayos.map((p) => `<line x1="${g.cx}" y1="${g.cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#DDD" />`).join('')}
    <polygon points="${g.umbral}" fill="none" stroke="${AMBAR}" stroke-opacity=".5" stroke-dasharray="4 4" />
    <polygon points="${g.poligonoTxt}" fill="${AMBAR}" fill-opacity=".18" stroke="${AMBAR}" stroke-width="2" />
    ${g.etiquetas.map((e, i) => `<text x="${e.x.toFixed(1)}" y="${(e.y + 4).toFixed(1)}" text-anchor="${e.ancla}" font-size="12" font-weight="700">${i + 1}</text>`).join('')}
  </svg>
  <ol class="leyenda">${d.ejes.map((e) => `<li>${esc(e.label)} <b style="color:${e.pct >= 85 ? AMBAR : e.pct < 70 ? ROJO : '#333'}">${e.pct} %</b></li>`).join('')}</ol>`;
}

function svgLinea(evs: Evaluacion[]) {
  if (!evs.length) return '';
  const w = 420;
  const h = 200;
  const g = linea(evs, w, h);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${g.guias.map((l) => `<line x1="${g.izq}" x2="${g.der}" y1="${l.y}" y2="${l.y}" stroke="#E5E5E5" /><text x="${g.izq - 6}" y="${l.y + 4}" text-anchor="end" font-size="10" fill="#777">${l.v}</text>`).join('')}
    <line x1="${g.izq}" x2="${g.der}" y1="${g.umbralY}" y2="${g.umbralY}" stroke="${AMBAR}" stroke-dasharray="5 5" />
    <path d="${g.area}" fill="${AMBAR}" fill-opacity=".08" />
    <path d="${g.path}" stroke="#555" stroke-width="2" fill="none" />
    ${g.pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${p.apto ? AMBAR : ROJO}" /><text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600">${p.total}</text><text x="${p.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#777">S${p.semana}</text>`).join('')}
  </svg>`;
}

export function reporteHtml({ perro, canil, evaluaciones: evs, bitacora, vet, dobleCiego }: DatosReporte) {
  const num = String(canil.numero).padStart(2, '0');
  const resumen = fortalezasYDebilidadesTotal(evs);
  const deteccion = deteccionPorExplosivo(evs);
  const aptas = evs.filter(esApto).length;
  const promedio = evs.length ? Math.round(evs.reduce((s, e) => s + totalDe(e), 0) / evs.length) : 0;
  const filas = (cols: string[]) => `<tr>${cols.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const dato = (k: string, v: unknown) => `<div class="dato"><span>${esc(k)}</span><b>${esc(v || '—')}</b></div>`;

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8" /><title>Ficha ${esc(perro.nombre)} · K-9</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #18181B; font-size: 11.5px; line-height: 1.45; margin: 0; padding: 24px; background: #fff; }
  h1, h2, .num { font-family: 'Space Grotesk', Inter, system-ui, sans-serif; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid ${AMBAR}; padding-bottom: 12px; margin-bottom: 18px; }
  header .marca { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 13px; letter-spacing: 2px; color: ${AMBAR}; }
  h1 { font-size: 34px; margin: 2px 0 0; line-height: 1; }
  .kicker { font-size: 10px; letter-spacing: 1.6px; text-transform: uppercase; color: #71717A; font-weight: 600; }
  h2 { font-size: 15px; margin: 22px 0 10px; padding-bottom: 4px; border-bottom: 1px solid #E4E4E7; break-after: avoid; }
  .datos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px 16px; }
  .dato span { display: block; font-size: 9px; letter-spacing: 1.2px; text-transform: uppercase; color: #71717A; font-weight: 600; }
  .kpis { display: flex; gap: 12px; margin-bottom: 12px; }
  .kpi { flex: 1; border: 1px solid #E4E4E7; border-radius: 10px; padding: 10px 12px; }
  .kpi .num { font-size: 24px; font-weight: 700; }
  .graficas { display: flex; gap: 24px; align-items: flex-start; break-inside: avoid; }
  .leyenda { margin: 6px 0 0; padding-left: 18px; }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; }
  th { text-align: left; font-size: 9px; letter-spacing: 1px; text-transform: uppercase; color: #71717A; border-bottom: 1px solid #D4D4D8; padding: 5px 6px; }
  td { border-bottom: 1px solid #F0F0F2; padding: 5px 6px; vertical-align: top; }
  tr { break-inside: avoid; }
  .apto { color: ${AMBAR}; font-weight: 700; } .ref { color: ${ROJO}; font-weight: 700; }
  .listas { display: flex; gap: 24px; } .listas > div { flex: 1; }
  .vacio { color: #71717A; font-style: italic; }
  .firmas { display: flex; gap: 24px; margin-top: 48px; break-inside: avoid; }
  .firmas div { flex: 1; border-top: 1px solid #18181B; padding-top: 6px; text-align: center; font-size: 10px; color: #52525B; }
  footer { margin-top: 24px; font-size: 9px; color: #A1A1AA; text-align: center; }
  svg { max-width: 100%; height: auto; }
  /* Vista previa en pantallas angostas (no afecta al PDF A4) */
  @media screen and (max-width: 640px) {
    body { padding: 14px; font-size: 11px; }
    header { flex-direction: column; align-items: flex-start; gap: 8px; }
    header > div:last-child { text-align: left !important; }
    .datos { grid-template-columns: 1fr 1fr !important; }
    .kpis, .graficas, .listas, .firmas { flex-wrap: wrap; }
    .kpi { flex: 1 1 40%; }
    .graficas > div, .listas > div { flex: 1 1 100%; }
    table { display: block; overflow-x: auto; font-size: 10px; }
  }
</style></head><body>
<header>
  <div><div class="kicker">Canil ${num} · Bloque ${canil.bloque} · ${perro.especialidad === 'busqueda' ? 'Búsqueda y detección' : 'Ataque · defensa y protección'}${canil.ubicacion ? ` · ${canil.ubicacion}` : ''}</div>
  <h1>${esc(perro.nombre)}</h1></div>
  <div style="text-align:right"><div class="marca">K-9 · FICHA DEL CANINO</div><div class="kicker">Emitido ${corta(hoyIso(), true)}</div></div>
</header>

<h2>Datos del canino</h2>
<div class="datos">
  ${dato('Raza', perro.raza)}${dato('Sexo', perro.sexo)}${dato('Edad', edadDe(perro.fechaNac))}${dato('Nacimiento', corta(perro.fechaNac, true))}${dato('Peso', perro.peso)}
  ${dato('Estado', ESTADOS[perro.estado].label)}${dato('Microchip', perro.microchip)}${dato('Guía', perro.guia)}${dato('Última revisión', perro.ultimaRevision)}
</div>
<div class="datos" style="grid-template-columns:1fr 1fr;margin-top:10px">${dato('Motivo / situación', perro.motivo)}${dato('Alergias / cuidados', perro.cuidados)}</div>

<h2>Calificaciones</h2>
${evs.length ? `
<div class="kpis">
  <div class="kpi"><div class="kicker">Fichas</div><div class="num">${evs.length}</div></div>
  <div class="kpi"><div class="kicker">Promedio</div><div class="num">${promedio}<small>/100</small></div></div>
  <div class="kpi"><div class="kicker">Aptas</div><div class="num">${aptas}/${evs.length}</div></div>
  <div class="kpi"><div class="kicker">Última</div><div class="num ${esApto(evs[evs.length - 1]) ? 'apto' : 'ref'}">${totalDe(evs[evs.length - 1])}</div></div>
</div>
<div class="graficas"><div>${svgRadar(evs)}</div><div>${svgLinea(evs)}</div></div>
<div class="listas">
  <div><h2>Fortalezas (≥ 85 %)</h2>${resumen.filter((r) => r.tipo === 'fortaleza').map((r) => `<div>${esc(r.criterio)} · <b class="apto">${r.pct} %</b></div>`).join('') || '<div class="vacio">Ninguna todavía.</div>'}</div>
  <div><h2>Debilidades (&lt; 70 %)</h2>${resumen.filter((r) => r.tipo === 'debilidad').map((r) => `<div>${esc(r.criterio)} · <b class="ref">${r.pct} %</b></div>`).join('') || '<div class="vacio">Sin debilidades.</div>'}</div>
</div>
${deteccion.length ? `<h2>Detección por explosivo</h2>
<table><thead><tr><th>Explosivo</th><th>Veces trabajado</th><th>Detección</th><th>Valoración</th></tr></thead><tbody>
${deteccion.map((d) => filas([esc(d.explosivo), String(d.veces), `<b class="${d.tipo === 'debilidad' ? 'ref' : d.tipo === 'fortaleza' ? 'apto' : ''}">${d.pct} %</b>`, d.tipo === 'fortaleza' ? 'Fortaleza' : d.tipo === 'debilidad' ? 'Debilidad' : '—'])).join('')}
</tbody></table>` : ''}
<h2>Detalle de fichas</h2>
<table><thead><tr><th>Sem.</th><th>Fecha</th><th>Ficha</th><th>Criterios (pts)</th><th>Total</th><th>Resultado</th></tr></thead><tbody>
${evs.map((e) => {
  const pl = plantillaPorId(e.plantillaId);
  const crit = pl?.criterios.map((c) => {
    const n = e.items.find((i) => i.criterioId === c.id)?.nivel ?? 'no_ejecuta';
    return `${esc(c.nombre)}: ${puntos(c.max, n)}/${c.max}`;
  }).join('<br/>') ?? '';
  return filas([String(e.semana), corta(e.fecha, true), `${esc(pl?.nombre)}<br/><small>${esc(e.evaluador)}</small>`, crit + (e.sustancias?.length ? `<br/><small>${e.sustancias.map((x) => `${esc(x.explosivo)}: ${RESULTADOS_EXP.find((r) => r.id === x.resultado)?.label ?? ''}`).join(' · ')}</small>` : '') + (e.faltaCritica ? `<br/><b class="ref">Falta: ${esc(e.faltaCritica)}</b>` : ''), `<b>${totalDe(e)}</b>`, esApto(e) ? '<span class="apto">APTO</span>' : '<span class="ref">REFUERZO</span>']);
}).join('')}
</tbody></table>` : '<div class="vacio">Sin calificaciones registradas.</div>'}

${perro.especialidad === 'busqueda' ? `<h2>Doble ciego (Anexo B)</h2>
${dobleCiego.length ? `<table><thead><tr><th>Fecha</th><th>Set time</th><th>Sensibilidad</th><th>Falsas alarmas</th><th>Pistas</th><th>Dictamen</th></tr></thead><tbody>
${dobleCiego.map((d) => {
  const r = dictamen(d);
  const pistas = PISTAS.map((p) => `${p.n}. ${esc(p.escenario)}: ${d.pistas[p.n - 1]?.resultado ? RESULTADOS[d.pistas[p.n - 1].resultado!] : '—'}`).join('<br/>');
  return filas([corta(d.fecha, true), `${d.setTimeMin} min`, `${r.sensibilidad} %`, `${r.tasaFA} %`, `<small>${pistas}</small>`, r.certificado ? '<span class="apto">CERTIFICADO</span>' : '<span class="ref">NO APTO</span>']);
}).join('')}</tbody></table>` : '<div class="vacio">Sin registros doble ciego.</div>'}` : ''}

<h2>Bitácora de entrenamiento</h2>
${bitacora.length ? `<table><thead><tr><th>Fecha</th><th>Ejercicios</th>${perro.especialidad === 'busqueda' ? '<th>Olfativo</th>' : ''}<th>Temp.</th><th>Observaciones</th></tr></thead><tbody>
${bitacora.map((b) => filas([corta(b.fecha, true), b.ejercicios.map((x) => `${esc(x.nombre)} · ${nivel(x.nivel)}`).join('<br/>'), ...(perro.especialidad === 'busqueda' ? [`${b.horasOlfativo} h`] : []), `<span class="${b.tempCorporal > 39.5 ? 'ref' : ''}">${b.tempCorporal.toFixed(1)} °C</span>`, esc(b.observaciones) || '—'])).join('')}
</tbody></table>` : '<div class="vacio">Sin registros de bitácora.</div>'}

<h2>Control veterinario</h2>
${vet.length ? `<table><thead><tr><th>Fecha</th><th>Peso</th><th>Temp.</th><th>Vacunas</th><th>Desparasitación</th><th>Observaciones</th><th>Veterinario</th></tr></thead><tbody>
${vet.map((v) => filas([corta(v.fecha, true), esc(v.peso), `<span class="${v.temperatura > 39.5 ? 'ref' : ''}">${v.temperatura.toFixed(1)} °C</span>`, esc(v.vacunas), esc(v.desparasitacion), esc(v.observaciones) || '—', esc(v.veterinario)])).join('')}
</tbody></table>` : '<div class="vacio">Sin controles veterinarios.</div>'}

<div class="firmas"><div>Guía / instructor</div><div>Médico veterinario</div><div>Comandante de unidad</div></div>
<footer>K-9 · Perreros — reporte generado desde la app. Escala de calificación: Excelente 100 % · Bueno 80 % · Regular 60 % · Deficiente 30 % · No ejecuta 0 %.</footer>
</body></html>`;
}
