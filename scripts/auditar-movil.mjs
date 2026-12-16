// Auditoría responsive: recorre todas las pantallas a ancho de celular (como admin) y lista lo que desborda
// o queda escondido en una fila con scroll horizontal. Uso: node scripts/auditar-movil.mjs [ancho]  (requiere dist/)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'checks', 'movil');
const ANCHO = Number(process.argv[2] ?? 390);
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const srv = createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  for (const f of [p, p + '.html', '/index.html']) {
    try { const b = await readFile(join(DIST, f)); res.writeHead(200, { 'content-type': tipos[extname(f)] ?? 'application/octet-stream' }); return res.end(b); } catch {}
  }
  res.writeHead(404); res.end();
}).listen(0);
const base = `http://localhost:${srv.address().port}/`;

const PANTALLAS = [
  ['inicio', ''],
  ['ficha-busqueda', 'perro/p003', ['Resumen', 'Calendario', 'Calificaciones', 'Bitácora', 'Doble ciego', 'Veterinaria']],
  ['ficha-ataque', 'perro/p050', ['Resumen', 'Calendario', 'Calificaciones', 'Bitácora', 'Veterinaria']],
  ['evaluar-busqueda', 'evaluar/p003'],
  ['evaluar-ataque', 'evaluar/p050'],
  ['bitacora', 'bitacora/p003'],
  ['doble-ciego', 'doble-ciego/p003'],
  ['editar', 'perro-editar?id=p003'],
  ['alta', 'perro-editar?canil=A-02'],
  ['control-vet', 'control-vet?perro=p003'],
  ['reporte', 'reporte?perro=p003'],
  ['trabajo', 'trabajo'],
  ['personal', 'personal'],
];

// En la página: desbordes de documento, filas con scroll horizontal y textos que salen de la pantalla.
const medir = () => {
  const W = window.innerWidth;
  const out = [];
  if (document.documentElement.scrollWidth > W + 1) out.push(`la página entera mide ${document.documentElement.scrollWidth}px (> ${W})`);
  const recortado = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(hidden|clip)/.test(cs.overflowX) && p.getBoundingClientRect().right <= W + 1) return true;
      if (/(auto|scroll)/.test(cs.overflowX)) return false;
    }
    return false;
  };
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && el !== document.documentElement && el !== document.body) {
      const ocultos = [...el.querySelectorAll('[role=tab],[role=button],div[dir=auto]')].filter((h) => { const r = h.getBoundingClientRect(); return r.width && (r.right > el.getBoundingClientRect().right + 1); }).map((h) => (h.innerText || h.getAttribute('aria-label') || '').trim()).filter(Boolean);
      out.push(`fila con scroll horizontal (${el.scrollWidth}px en ${el.clientWidth}px)${ocultos.length ? ': no se ve ' + [...new Set(ocultos)].slice(0, 6).join(', ') : ''}`);
    }
  }
  for (const el of document.querySelectorAll('div[dir=auto], input, textarea, [role=button], [role=tab]')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.right <= W + 1 || r.left >= W) continue;
    // Recortado por un contenedor con overflow oculto: también es un problema si es un botón o texto (no la imagen del hero)
    if (recortado(el) && !el.closest('[role=tab],[role=button],div[dir=auto]')?.matches('[role=tab],[role=button]')) continue;
    let enScroll = false;
    for (let p = el.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX) && p !== document.documentElement && p !== document.body) { enScroll = true; break; }
    if (enScroll) continue;
    out.push(`se sale por la derecha (${Math.round(r.right)}px): «${(el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 50)}»`);
  }
  return [...new Set(out)];
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: ANCHO, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await ctx.addInitScript(() => localStorage.setItem('perreros:rol:v1', 'admin'));
await mkdir(OUT, { recursive: true });
let total = 0;
for (const [nombre, ruta, tabs] of PANTALLAS) {
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(base + ruta, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1800);
  const vistas = tabs ? tabs : [null];
  for (const t of vistas) {
    if (t) {
      const b = page.getByRole('tab', { name: t, exact: true });
      if (!(await b.count())) { console.log(`✖ ${nombre}: no existe la pestaña ${t}`); total++; continue; }
      await b.first().click({ force: true });
      await page.waitForTimeout(700);
    }
    const id = t ? `${nombre}-${t.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase()}` : nombre;
    const hallazgos = await page.evaluate(medir);
    await page.screenshot({ path: join(OUT, `${id}.png`), fullPage: true });
    if (hallazgos.length || errores.length) {
      total += hallazgos.length + errores.length;
      console.log(`✖ ${id}`);
      [...hallazgos, ...errores.map((e) => 'error: ' + e)].forEach((h) => console.log('   · ' + h));
    } else console.log(`✔ ${id}`);
  }
  await page.close();
}
await browser.close();
srv.close();
console.log(total ? `\n${total} hallazgo(s). Capturas en checks/movil/` : '\nSin desbordes. Capturas en checks/movil/');
process.exit(total ? 1 : 0);
