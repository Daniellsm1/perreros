// npm run check — exporta la web, la abre en Chrome invisible (Playwright con el Chrome instalado,
// sin descargar navegadores), guarda capturas en checks/ y lista los errores de consola.
// Uso: npm run check            (exporta y revisa)
//      npm run check -- --skip-export   (reutiliza dist/)
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'checks');
mkdirSync(OUT, { recursive: true });

// 1. Exportar la web
if (!process.argv.includes('--skip-export')) {
  console.log('› Exportando web (expo export -p web)…');
  const r = spawnSync('npx expo export -p web --clear', { cwd: ROOT, stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    console.error('✖ Falló la exportación');
    process.exit(1);
  }
}

// 2. Servidor estático con fallback SPA
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  let file = join(DIST, url);
  if (existsSync(file + '.html')) file += '.html';
  if (!file.startsWith(DIST) || !existsSync(file) || statSync(file).isDirectory()) file = join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': TIPOS[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

// 3. Chrome instalado del usuario
const CHROME = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));
const browser = await chromium.launch(CHROME ? { executablePath: CHROME, headless: true } : { channel: 'chrome', headless: true });

const errores = [];
async function revisar(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errores.push(`[${nombre}] console: ${m.text()}`));
  page.on('pageerror', (e) => errores.push(`[${nombre}] pageerror: ${e.message}`));
  page.on('requestfailed', (r) => errores.push(`[${nombre}] request: ${r.url()} — ${r.failure()?.errorText}`));
  page.on('response', (r) => r.status() >= 400 && errores.push(`[${nombre}] HTTP ${r.status()}: ${r.url()}`));

  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200); // scramble del título

  // Recorre la página para disparar las animaciones de aparición
  const alto = await page.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find((d) => d.scrollHeight > d.clientHeight + 50 && getComputedStyle(d).overflowY !== 'visible');
    return el ? el.scrollHeight : document.body.scrollHeight;
  });
  for (let y = 0; y <= alto; y += Math.round(viewport.height * 0.7)) {
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await page.mouse.wheel(0, Math.round(viewport.height * 0.7));
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    document.querySelectorAll('div').forEach((d) => { if (d.scrollTop > 0) d.scrollTop = 0; });
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(400);

  await page.screenshot({ path: join(OUT, `${nombre}-1-inicio.png`) });

  // Gira la primera tarjeta para mostrar el dorso
  const tarjeta = page.getByRole('button', { name: /Canil 01, bloque A/ });
  if (await tarjeta.count()) {
    await tarjeta.first().click();
    await page.waitForTimeout(700);
  } else errores.push(`[${nombre}] no se encontró la tarjeta del Canil 01`);

  // Capturas por pantallas (inicio, bloque A, bloque C) para revisar detalle
  const scrollA = (y) =>
    page.evaluate((y) => {
      const el = [...document.querySelectorAll('div')].find((d) => {
        const s = getComputedStyle(d);
        return d.scrollHeight > d.clientHeight + 50 && (s.overflowY === 'auto' || s.overflowY === 'scroll');
      });
      if (el) el.scrollTop = y;
      else window.scrollTo(0, y);
    }, y);
  const yDe = (texto) =>
    page.evaluate((t) => {
      const n = [...document.querySelectorAll('div')].find((d) => d.textContent === t);
      return n ? n.getBoundingClientRect().top : 0;
    }, texto);
  for (const [i, t] of [['2', 'BLOQUE A'], ['3', 'BLOQUE C']]) {
    const y = await yDe(t);
    await scrollA(Math.max(0, y - 40));
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(OUT, `${nombre}-${i}-${t.replace(' ', '').toLowerCase()}.png`) });
    await scrollA(0);
    await page.waitForTimeout(200);
  }
  if (viewport.width < 600) {
    console.log(`✔ Capturas: ${OUT}\\${nombre}-*.png`);
    await ctx.close();
    return;
  }

  // Captura de página completa: expande el contenedor con scroll
  await page.evaluate(() => {
    document.querySelectorAll('div').forEach((d) => {
      const s = getComputedStyle(d);
      if (d.scrollHeight > d.clientHeight + 50 && (s.overflowY === 'auto' || s.overflowY === 'scroll')) {
        d.style.overflow = 'visible';
        d.style.height = 'auto';
        d.style.flex = 'none';
      }
    });
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';
    const root = document.getElementById('root');
    if (root) root.style.height = 'auto';
  });
  await page.waitForTimeout(300);
  const file = join(OUT, `${nombre}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`✔ Captura: ${file}`);
  await ctx.close();
}

// Ficha del perro: flujo desde el panel (tarjeta → detalles → ficha) y cada pestaña.
async function revisarFicha(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errores.push(`[${nombre}-ficha] console: ${m.text()}`));
  page.on('pageerror', (e) => errores.push(`[${nombre}-ficha] pageerror: ${e.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Canil 03, bloque A/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByTestId('canil-A-03').getByRole('button', { name: 'Ver detalles' }).click();
  await page.waitForTimeout(400);
  const enlace = page.getByRole('button', { name: /Ver ficha completa de/ }).first();
  if (await enlace.count()) {
    await enlace.click();
    await page.waitForURL(/\/perro\//, { timeout: 5000 }).catch(() => errores.push(`[${nombre}-ficha] no navegó a la ficha`));
  } else errores.push(`[${nombre}-ficha] no apareció "Ver ficha completa"`);
  await page.waitForTimeout(800);
  for (const tab of ['Resumen', 'Calendario', 'Calificaciones', 'Bitácora', 'Veterinaria']) {
    const b = page.getByRole('tab', { name: tab });
    if (!(await b.count())) { errores.push(`[${nombre}-ficha] falta la pestaña ${tab}`); continue; }
    await b.first().click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(OUT, `${nombre}-ficha-${tab.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase()}.png`), fullPage: false });
  }
  console.log(`✔ Ficha: ${OUT}\\${nombre}-ficha-*.png`);
  await ctx.close();
}

// Formulario de calificación: como administrador, llena todos los desplegables y guarda.
async function revisarFormulario(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-form] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Cambiar rol de la sesión' }).click();
  await page.getByRole('tab', { name: 'Administrador' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Canil 03, bloque A/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByTestId('canil-A-03').getByRole('button', { name: 'Ver detalles' }).click();
  await page.getByRole('button', { name: /Ver ficha completa de/ }).first().click();
  await page.waitForURL(/\/perro\//);
  await page.getByRole('tab', { name: 'Calificaciones' }).click();
  await page.waitForTimeout(500);
  const antes = await page.getByText(/^Semana \d+$/).count();
  await page.getByRole('button', { name: '+ Nueva calificación' }).click();
  await page.waitForURL(/\/evaluar\//).catch(() => err('no abrió el formulario'));
  await page.waitForTimeout(600);
  if (!(await page.getByText('SUSTANCIAS DEL DÍA').count())) err('falta el panel de sustancias (búsqueda)');
  if (await page.getByLabel('Humedad').count()) err('la ficha de búsqueda aún muestra Humedad');
  await page.screenshot({ path: join(OUT, `${nombre}-form-1-encabezado.png`) });
  // Intento de guardar vacío: debe marcar lo que falta y no salir
  await page.getByRole('button', { name: /Guardar calificación/ }).click();
  await page.waitForTimeout(300);
  if (!/\/evaluar\//.test(page.url())) err('guardó un formulario incompleto');
  await page.getByLabel('Evaluador').fill('Sgto. Prueba');
  await page.getByLabel('Temperatura ambiente').fill('26');
  let vueltas = 0;
  while ((await page.getByRole('button', { name: /sin seleccionar/ }).count()) && vueltas++ < 12) {
    await page.getByRole('button', { name: /sin seleccionar/ }).first().click();
    await page.waitForTimeout(250);
    await page.getByRole('menuitem').nth(1).click(); // 2.ª opción: "Bueno", "Leve", "1"…
    await page.waitForTimeout(250);
  }
  await page.getByText('CRITERIOS', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(OUT, `${nombre}-form-2-criterios.png`) });
  await page.getByRole('button', { name: /Guardar calificación/ }).click();
  await page.waitForURL(/\/perro\//, { timeout: 5000 }).catch(() => err('no volvió a la ficha tras guardar'));
  await page.waitForTimeout(600);
  const despues = await page.getByText(/^Semana \d+$/).count();
  if (despues !== antes + 1) err(`fichas antes ${antes}, después ${despues}`);
  await page.getByText('Fichas de calificación'.toUpperCase()).scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(OUT, `${nombre}-form-3-guardada.png`) });
  console.log(`✔ Formulario: ${OUT}\\${nombre}-form-*.png (fichas ${antes} → ${despues})`);
  await ctx.close();
}

// Ajustes de diciembre: hero sin kicker, 4 estados, etiqueta corta, explosivos y semana de trabajo.
async function revisarCambios(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-cambios] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  if (await page.getByText(/CLÍNICA VETERINARIA/i).count()) err('el hero aún dice «Clínica veterinaria»');
  for (const e of ['Observación', 'Adiestramiento']) if (await page.getByRole('tab', { name: new RegExp(`^${e}`) }).count()) err(`sigue el estado ${e}`);
  for (const e of ['Disponible', 'Servicio', 'Veterinaria', 'Comisión']) if (!(await page.getByRole('tab', { name: new RegExp(`^${e}`) }).count())) err(`falta el chip ${e}`);
  await page.getByRole('tab', { name: /^Comisión/ }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(OUT, `${nombre}-cambios-1-comision.png`) });
  await page.goto(base + 'perro/p003', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  if (!(await page.getByText('CANIL 03 · BLOQUE A', { exact: true }).count())) err('la etiqueta de la ficha no es «CANIL 03 · BLOQUE A»');
  if (!(await page.getByText(/\d+ años?( \d+ mes(es)?)?/).count())) err('no se ve la edad calculada');
  await page.screenshot({ path: join(OUT, `${nombre}-cambios-2-ficha.png`) });
  await page.getByRole('tab', { name: 'Calificaciones' }).click();
  await page.waitForTimeout(600);
  if (!(await page.getByText(/^Detección de /).count())) err('ningún explosivo aparece en fortalezas/debilidades');
  const det = page.getByText('DETECCIÓN POR EXPLOSIVO');
  if (!(await det.count())) err('falta el panel de detección por explosivo');
  else { await det.evaluate((el) => el.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300); await page.screenshot({ path: join(OUT, `${nombre}-cambios-3-explosivos.png`) }); }
  const sem = page.getByText('SEMANA ACTUAL');
  if (!(await sem.count())) err('falta la gráfica de la semana');
  else { await sem.evaluate((el) => el.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300); await page.screenshot({ path: join(OUT, `${nombre}-cambios-4-semana.png`) }); }
  console.log(`✔ Cambios: ${OUT}\\${nombre}-cambios-*.png`);
  await ctx.close();
}

// Etapa 4: bitácora desde el calendario y registro doble ciego, como administrador.
async function elegirTodo(page, opcion) {
  let n = 0;
  while ((await page.getByRole('button', { name: /sin seleccionar/ }).count()) && n++ < 16) {
    await page.getByRole('button', { name: /sin seleccionar/ }).first().click();
    await page.waitForTimeout(200);
    await page.getByRole('menuitem').nth(opcion).click();
    await page.waitForTimeout(200);
  }
  await page.waitForTimeout(400); // deja terminar el desvanecido de la lista antes de capturar
}

async function revisarEtapa4(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-e4] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Cambiar rol de la sesión' }).click();
  await page.getByRole('tab', { name: 'Administrador' }).click();
  await page.getByRole('button', { name: /Canil 03, bloque A/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByTestId('canil-A-03').getByRole('button', { name: 'Ver detalles' }).click();
  await page.getByRole('button', { name: /Ver ficha completa de/ }).first().click();
  await page.waitForURL(/\/perro\//);

  // Bitácora desde el calendario (semana 2: 11 ene 2027)
  await page.getByRole('tab', { name: 'Calendario' }).click();
  await page.getByRole('button', { name: /Ir al inicio/ }).click();
  await page.getByRole('button', { name: 'Semana siguiente' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /^Lun 11 ene/ }).click();
  await page.getByRole('button', { name: 'Registrar bitácora del día' }).click();
  await page.waitForURL(/\/bitacora\//).catch(() => err('no abrió la bitácora'));
  await page.waitForTimeout(500);
  await elegirTodo(page, 1);
  await page.getByLabel('Temperatura corporal').fill('39.8'); // dispara la alerta de enfriamiento
  await page.getByText('CARGA DE TRABAJO Y SALUD').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(OUT, `${nombre}-e4-1-bitacora.png`) });
  if (!(await page.getByText(/protocolo de enfriamiento/).count())) err('no mostró la alerta de temperatura');
  await page.getByRole('button', { name: 'Guardar registro' }).click();
  await page.waitForURL(/\/perro\//, { timeout: 5000 }).catch(() => err('no volvió tras guardar la bitácora'));
  await page.waitForTimeout(500);
  if ((await page.getByText('✓ BITÁCORA').count()) < 1) err('el calendario no marca la bitácora guardada');
  await page.screenshot({ path: join(OUT, `${nombre}-e4-2-calendario.png`) });

  // Doble ciego
  await page.getByRole('tab', { name: 'Doble ciego' }).click();
  await page.getByRole('button', { name: '+ Nuevo registro' }).click();
  await page.waitForURL(/\/doble-ciego\//).catch(() => err('no abrió el doble ciego'));
  await page.waitForTimeout(500);
  await elegirTodo(page, 0); // todas correctas → certificado
  await page.getByLabel('Firma Oficial de pista').fill('Tte. Prueba');
  await page.getByText('PISTAS', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(OUT, `${nombre}-e4-3-dobleciego.png`) });
  if (!(await page.getByText('CERTIFICADO / APTO').count())) err('el dictamen no da certificado con 10/10');
  await page.getByRole('button', { name: 'Guardar registro' }).click();
  await page.waitForURL(/\/perro\//, { timeout: 5000 }).catch(() => err('no volvió tras guardar el doble ciego'));
  await page.waitForTimeout(500);
  const fila = page.getByRole('button', { name: /Sensibilidad 100/ });
  if (await fila.count()) await fila.first().click();
  else err('no aparece el registro doble ciego');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, `${nombre}-e4-4-dobleciego-lista.png`) });
  console.log(`✔ Etapa 4: ${OUT}\\${nombre}-e4-*.png`);
  await ctx.close();
}

// Etapa 5: como veterinario — alta en A-01 (2.º canino), control vet con fiebre, traslado y baja.
async function revisarEtapa5(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-e5] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Cambiar rol de la sesión' }).click();
  await page.getByRole('tab', { name: 'Veterinario' }).click();
  await page.getByRole('button', { name: /Canil 01, bloque A/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByTestId('canil-A-01').getByRole('button', { name: '+ 2.º canino' }).click();
  await page.waitForURL(/perro-editar/).catch(() => err('no abrió el alta'));
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Registrar canino' }).click(); // vacío: no debe guardar
  if (!/perro-editar/.test(page.url())) err('registró un canino sin datos');
  await page.getByLabel('Nombre').fill('Atlas');
  await page.getByLabel('Raza').fill('Pastor Belga Malinois');
  await page.getByLabel('Peso').fill('28');
  await elegirTodo(page, 1);
  await page.screenshot({ path: join(OUT, `${nombre}-e5-1-alta.png`) });
  await page.getByRole('button', { name: 'Registrar canino' }).click();
  await page.waitForURL(/\/perro\/n/, { timeout: 5000 }).catch(() => err('no abrió la ficha del canino nuevo'));
  await page.waitForTimeout(500);
  if (!(await page.getByRole('header', { name: 'Atlas' }).count()) && !(await page.getByText('Atlas', { exact: true }).count())) err('la ficha no muestra a Atlas');

  // Control veterinario con fiebre → estado Veterinaria
  await page.getByRole('tab', { name: 'Veterinaria' }).click();
  await page.getByRole('button', { name: '+ Nuevo control' }).click();
  await page.waitForURL(/control-vet/).catch(() => err('no abrió el control vet'));
  await page.waitForTimeout(400);
  await page.getByLabel('Temperatura').fill('40.1');
  await page.getByLabel('Médico veterinario').fill('Dra. Prueba');
  await page.getByRole('button', { name: /^Estado del canino:/ }).click();
  await page.getByRole('menuitem', { name: 'Veterinaria' }).click();
  await page.waitForTimeout(300);
  if (!(await page.getByText(/^Fiebre/).count())) err('no alertó la fiebre');
  await page.screenshot({ path: join(OUT, `${nombre}-e5-2-control.png`) });
  await page.getByRole('button', { name: 'Guardar control' }).click();
  await page.waitForURL(/\/perro\//, { timeout: 5000 }).catch(() => err('no volvió tras el control'));
  await page.waitForTimeout(500);
  if (!(await page.getByText('VETERINARIA', { exact: true }).count())) err('el estado no pasó a Veterinaria');
  if (!(await page.getByText('40.1 °C').count())) err('no se ve la temperatura del control');
  await page.screenshot({ path: join(OUT, `${nombre}-e5-3-ficha-vet.png`) });

  // Traslado de canil
  const kicker = async () => (await page.getByText(/^CANIL \d\d · BLOQUE/).first().textContent()) ?? '';
  const antes = await kicker();
  await page.getByRole('button', { name: /Editar datos/ }).click();
  await page.waitForURL(/perro-editar/);
  await page.getByRole('button', { name: /^Canil:/ }).click();
  await page.getByRole('menuitem').nth(2).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await page.waitForURL(/\/perro\//, { timeout: 5000 }).catch(() => err('no volvió tras mover'));
  await page.waitForTimeout(400);
  const despues = await kicker();
  if (antes === despues) err(`no cambió de canil (${antes})`);

  // Baja
  await page.getByRole('button', { name: /Editar datos/ }).click();
  await page.waitForURL(/perro-editar/);
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await page.screenshot({ path: join(OUT, `${nombre}-e5-4-baja.png`) });
  await page.getByRole('button', { name: 'Eliminar' }).last().click();
  await page.waitForTimeout(800);
  if (/perro/.test(new URL(page.url()).pathname)) err('no volvió al panel tras la baja');
  console.log(`✔ Etapa 5: ${OUT}\\${nombre}-e5-*.png (${antes.split(' · ').slice(0, 2).join(' ')} → ${despues.split(' · ').slice(0, 2).join(' ')})`);
  await ctx.close();
}

// Etapa 6: gráficas + reporte PDF (como usuario: exportar es solo lectura).
async function revisarEtapa6(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  // window.print() en cualquier frame solo deja una marca (en headless no hay diálogo).
  await ctx.addInitScript(() => { window.print = () => { try { window.top.__impreso = true; } catch {} }; });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-e6] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Canil 03, bloque A/ }).first().click();
  await page.waitForTimeout(600);
  await page.getByTestId('canil-A-03').getByRole('button', { name: 'Ver detalles' }).click();
  await page.getByRole('button', { name: /Ver ficha completa de/ }).first().click();
  await page.waitForURL(/\/perro\//);
  await page.getByRole('tab', { name: 'Calificaciones' }).click();
  await page.waitForTimeout(600);
  const radar = page.getByText('RADAR POR CRITERIO');
  if (!(await radar.count())) err('no hay radar');
  else await radar.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, `${nombre}-e6-1-graficas.png`) });
  await page.getByRole('button', { name: 'Exportar PDF' }).click();
  await page.waitForURL(/reporte/).catch(() => err('no abrió el reporte'));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: join(OUT, `${nombre}-e6-2-vista-previa.png`) });
  const html = await page.locator('iframe').first().getAttribute('srcdoc');
  if (!html || !html.includes('Thor')) err('la vista previa no contiene el reporte');
  if ((html?.match(/<svg/g) ?? []).length < 2) err('el reporte no trae radar y evolución');
  await page.getByRole('button', { name: 'Imprimir / Guardar PDF' }).click();
  await page.waitForTimeout(800);
  if (!(await page.evaluate(() => window.__impreso))) err('el botón no abrió la impresión');
  if (nombre === 'desktop' && html) {
    const pdf = await ctx.newPage();
    await pdf.setContent(html, { waitUntil: 'load' });
    await pdf.pdf({ path: join(OUT, 'reporte-thor.pdf'), format: 'A4', printBackground: true });
    await pdf.setViewportSize({ width: 900, height: 1200 });
    await pdf.screenshot({ path: join(OUT, 'reporte-thor.png'), fullPage: true });
    console.log(`✔ PDF: ${OUT}\\reporte-thor.pdf`);
  }
  console.log(`✔ Etapa 6: ${OUT}\\${nombre}-e6-*.png`);
  await ctx.close();
}

// Orden de trabajo: sin personal avisa; con 10 personas (8 DISPONIBLE) el admin sortea grupos de 4 → 4 · 4;
// el usuario ve el mismo orden con nombres y sin poder borrarlo; el admin lo borra.
async function revisarTrabajo(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-trabajo] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  const comoRol = async (rol) => {
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Cambiar rol de la sesión' }).click();
    await page.getByRole('tab', { name: rol }).click();
    await page.waitForTimeout(300);
  };
  await comoRol('Administrador');
  await page.getByRole('button', { name: /^Trabajo/ }).click();
  await page.waitForURL(/trabajo/).catch(() => err('el botón Trabajo no abrió la pantalla'));
  await page.waitForTimeout(700);
  if (!(await page.getByTestId('trabajo-fecha').count())) err('no se ve la fecha de hoy');
  if (await page.getByText('Día de descanso').count()) {
    await page.screenshot({ path: join(OUT, `${nombre}-e8-descanso.png`) });
    console.log(`✔ Trabajo (hoy es día de descanso): ${OUT}\\${nombre}-e8-descanso.png`);
    return ctx.close();
  }
  if (await page.getByRole('checkbox', { name: /^Bloque/ }).count()) err('todavía aparecen los botones de bloque');
  if (!(await page.getByText('No hay personal disponible', { exact: false }).count())) err('sin personal no avisa');
  await page.getByRole('button', { name: 'Ir a Personal' }).click();
  await page.waitForURL(/personal/).catch(() => err('«Ir a Personal» no abrió Personal'));
  await page.waitForTimeout(500);
  const nombres = ['Sgto. Pérez', 'Cabo Gómez', 'Ana Ruiz', 'Luis Mora', 'Pedro Díaz', 'Marta Gil', 'Juan Vera', 'Rosa León', 'Iván Soto', 'Elena Paz'];
  for (let i = 0; i < nombres.length; i++) await page.getByRole('textbox', { name: `Nombre ${i + 1}`, exact: true }).fill(nombres[i]);
  for (const [n, estado] of [[9, 'VACACIONES'], [10, 'COMISIÓN']]) {
    await page.getByRole('button', { name: new RegExp(`^Estado ${n}:`) }).click();
    await page.getByRole('menuitem', { name: estado }).click();
    await page.waitForTimeout(500);
  }
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.waitForTimeout(300);
  await page.goto(`${base}trabajo`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Número siguiente' }).click();
  await page.waitForTimeout(400);
  if (!(await page.getByText(/^8 personas disponibles hoy/).count())) err('no cuenta 8 personas DISPONIBLE');
  await page.screenshot({ path: join(OUT, `${nombre}-e8-1-rueda.png`) });
  await page.getByRole('button', { name: 'Sortear' }).click();
  await page.waitForTimeout(1000);
  const grupos = await page.getByText(/^GRUPO \d+$/).count();
  if (grupos !== 2) err(`se esperaban 2 grupos de 4 para 8 personas y hay ${grupos}`);
  if (await page.getByRole('button', { name: 'Sortear' }).count()) err('el orden no quedó fijo: sigue el botón Sortear');
  if (await page.getByText('Iván Soto', { exact: true }).count()) err('entró al sorteo una persona en VACACIONES');
  if (!(await page.getByText('Sgto. Pérez', { exact: true }).count())) err('falta una persona DISPONIBLE en el orden');
  await page.screenshot({ path: join(OUT, `${nombre}-e8-2-orden.png`), fullPage: true });
  // Llamado de grupos (en modo demo avanza sin enviar avisos): grupo 1 → en turno; grupo 2 → en turno y el 1 ya pasó.
  if (!(await page.getByText('Ningún grupo llamado todavía.').count())) err('no muestra el estado inicial del llamado');
  await page.getByRole('button', { name: 'Llamar grupo 1' }).click();
  await page.waitForTimeout(400);
  if ((await page.getByText('EN TURNO', { exact: true }).count()) !== 1) err('al llamar el grupo 1 no queda resaltado «En turno»');
  if (!(await page.getByText(/^En turno: Grupo 1 de 2/).count())) err('no indica «En turno: Grupo 1 de 2»');
  await page.getByRole('button', { name: 'Llamar grupo 2' }).click();
  await page.waitForTimeout(400);
  if ((await page.getByText('YA PASÓ', { exact: true }).count()) !== 1) err('el grupo 1 no queda como «Ya pasó»');
  if (!(await page.getByRole('button', { name: 'Todos los grupos llamados' }).count())) err('tras el último grupo el botón no queda en «Todos los grupos llamados»');
  await page.screenshot({ path: join(OUT, `${nombre}-e8-2b-llamado.png`), fullPage: true });
  await comoRol('Usuario');
  await page.goto(`${base}trabajo`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  if ((await page.getByText(/^GRUPO \d+$/).count()) !== grupos) err('el usuario no ve el mismo orden');
  if (!(await page.getByText('Ana Ruiz', { exact: true }).count())) err('el usuario no ve los nombres');
  if (await page.getByRole('button', { name: 'Borrar orden del día' }).count()) err('el usuario puede borrar el orden');
  if (await page.getByRole('button', { name: /^Llamar grupo/ }).count()) err('el usuario puede llamar grupos');
  if (!(await page.getByText(/^En turno: Grupo 2 de 2/).count())) err('el usuario no ve el grupo en turno');
  await page.screenshot({ path: join(OUT, `${nombre}-e8-3-usuario.png`) });
  await comoRol('Administrador');
  await page.goto(`${base}trabajo`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Borrar orden del día' }).click();
  await page.getByRole('button', { name: 'Borrar orden', exact: true }).click();
  await page.waitForTimeout(500);
  if (!(await page.getByRole('button', { name: 'Sortear' }).count())) err('tras borrar no se puede sortear de nuevo');
  await comoRol('Usuario');
  await page.goto(`${base}trabajo`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  if (!(await page.getByText('Aún no hay orden de trabajo para hoy').count())) err('el usuario no ve el aviso sin orden');
  await page.screenshot({ path: join(OUT, `${nombre}-e8-4-sin-orden.png`) });
  console.log(`✔ Trabajo: ${OUT}\\${nombre}-e8-*.png (8 personas DISPONIBLE → ${grupos} grupos de 4, llamados 1 y 2)`);
  await ctx.close();
}

// Personal: solo el admin ve el botón; 12 filas, estados (incluido uno nuevo), «+» hasta 50, guardar y recargar.
async function revisarPersonal(nombre, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const err = (m) => errores.push(`[${nombre}-personal] ${m}`);
  page.on('console', (m) => m.type() === 'error' && err(`console: ${m.text()}`));
  page.on('pageerror', (e) => err(`pageerror: ${e.message}`));
  const comoRol = async (rol) => {
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Cambiar rol de la sesión' }).click();
    await page.getByRole('tab', { name: rol }).click();
    await page.waitForTimeout(300);
  };
  const filas = () => page.getByRole('textbox', { name: /^Nombre \d+$/ }).count();
  await comoRol('Usuario');
  if (await page.getByRole('button', { name: 'Personal de la unidad' }).count()) err('el usuario ve el botón Personal');
  await page.goto(`${base}personal`, { waitUntil: 'networkidle' });
  if (!(await page.getByText('Solo el administrador puede ver el personal').count())) err('el usuario puede abrir /personal');
  await comoRol('Administrador');
  await page.getByRole('button', { name: 'Personal de la unidad' }).click();
  await page.waitForURL(/personal/).catch(() => err('el botón Personal no abrió la pantalla'));
  await page.waitForTimeout(600);
  if ((await filas()) !== 12) err(`se esperaban 12 filas al inicio y hay ${await filas()}`);
  const nombres = ['Sgto. Pérez', 'Cabo Gómez', 'Ana Ruiz'];
  for (let i = 0; i < nombres.length; i++) await page.getByRole('textbox', { name: `Nombre ${i + 1}`, exact: true }).fill(nombres[i]);
  await page.getByRole('button', { name: /^Estado 2:/ }).click();
  await page.getByRole('menuitem', { name: 'VACACIONES' }).click();
  await page.waitForTimeout(500); // la lista anterior se cierra con animación
  await page.getByRole('button', { name: /^Estado 3:/ }).click();
  await page.getByRole('menuitem', { name: '+ Nuevo estado' }).click();
  await page.getByRole('textbox', { name: 'Nombre del nuevo estado' }).fill('capacitación');
  await page.getByRole('button', { name: 'Agregar estado' }).click();
  await page.waitForTimeout(300);
  if (!(await page.getByRole('button', { name: 'Estado 3: CAPACITACIÓN' }).count())) err('el estado nuevo no quedó asignado');
  await page.getByRole('button', { name: 'Agregar persona' }).click();
  await page.waitForTimeout(300);
  if ((await filas()) !== 13) err('el botón «+» no agregó una fila');
  await page.evaluate(() => document.querySelectorAll('div').forEach((d) => { if (d.scrollTop > 0) d.scrollTop = 0; }));
  await page.screenshot({ path: join(OUT, `${nombre}-e9-1-personal.png`) });
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.waitForTimeout(400);
  await page.goto(`${base}personal`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  if ((await page.getByRole('textbox', { name: 'Nombre 1', exact: true }).inputValue()) !== nombres[0]) err('no se guardó el nombre');
  if (!(await page.getByRole('button', { name: 'Estado 2: VACACIONES' }).count())) err('no se guardó el estado');
  if ((await filas()) !== 12) err('tras guardar, deberían verse 3 personas + 9 filas vacías');
  await page.screenshot({ path: join(OUT, `${nombre}-e9-2-guardado.png`) });
  await page.getByRole('textbox', { name: 'Nombre 4', exact: true }).fill('Sin guardar');
  await page.getByRole('button', { name: '← Volver' }).click();
  if (!(await page.getByText('¿Salir sin guardar?').count())) err('no avisa al salir con cambios');
  await page.getByRole('button', { name: 'Seguir editando' }).click();
  for (let i = 0; i < 45 && (await page.getByRole('button', { name: 'Agregar persona' }).count()); i++) await page.getByRole('button', { name: 'Agregar persona' }).click();
  if ((await filas()) !== 50) err(`el máximo debería ser 50 filas y hay ${await filas()}`);
  if (!(await page.getByRole('button', { name: 'Máximo 50 personas' }).count())) err('el «+» no se desactiva en 50');
  await page.screenshot({ path: join(OUT, `${nombre}-e9-3-maximo.png`) });
  console.log(`✔ Personal: ${OUT}\\${nombre}-e9-*.png`);
  await ctx.close();
}

try {
  await revisar('desktop', { width: 1440, height: 900 });
  await revisar('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarFicha('desktop', { width: 1440, height: 900 });
  await revisarFicha('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarFormulario('desktop', { width: 1440, height: 900 });
  await revisarFormulario('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarEtapa4('desktop', { width: 1440, height: 900 });
  await revisarEtapa4('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarEtapa5('desktop', { width: 1440, height: 900 });
  await revisarEtapa5('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarCambios('desktop', { width: 1440, height: 900 });
  await revisarCambios('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarEtapa6('desktop', { width: 1440, height: 900 });
  await revisarEtapa6('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarTrabajo('desktop', { width: 1440, height: 900 });
  await revisarTrabajo('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await revisarPersonal('desktop', { width: 1440, height: 900 });
  await revisarPersonal('mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
} finally {
  await browser.close();
  server.close();
}

const reporte = errores.length ? errores.join('\n') : 'Sin errores de consola.';
writeFileSync(join(OUT, 'reporte.txt'), reporte + '\n');
if (errores.length) {
  console.error(`\n✖ ${errores.length} error(es):\n${reporte}`);
  process.exit(1);
}
console.log('\n✔ Sin errores de consola.');
