// Genera todos los íconos de la app a partir de assets/icono-fuente.jpg (cabeza de perro sobre cuadro redondeado).
// Usa el Chrome instalado (canvas) para recortar y escalar: `node scripts/iconos.mjs`.
//  - public/icon-192.png, icon-512.png  → «any»: el cuadro redondeado con esquinas transparentes
//  - public/icon-maskable-512.png      → fondo completo, perro dentro de la zona segura (Android recorta en círculo)
//  - public/apple-touch-icon.png (180) → fondo completo (iOS redondea solo)
//  - assets/icon.png, adaptive-icon.png, splash-icon.png, favicon.png → app nativa y favicon web
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const fuente = fs.readFileSync(path.join(raiz, 'assets/icono-fuente.jpg')).toString('base64');

const salidas = [
  { archivo: 'public/icon-512.png', tam: 512, modo: 'any' },
  { archivo: 'public/icon-192.png', tam: 192, modo: 'any' },
  { archivo: 'assets/favicon.png', tam: 64, modo: 'any' },
  { archivo: 'assets/splash-icon.png', tam: 1024, modo: 'any' },
  // escala = tamaño del cuadro interior respecto del ícono (el perro ocupa ~88 % del cuadro)
  { archivo: 'public/icon-maskable-512.png', tam: 512, modo: 'lleno', escala: 0.86 },
  { archivo: 'public/apple-touch-icon.png', tam: 180, modo: 'lleno', escala: 0.98 },
  { archivo: 'assets/icon.png', tam: 1024, modo: 'lleno', escala: 0.98 },
  { archivo: 'assets/adaptive-icon.png', tam: 1024, modo: 'lleno', escala: 0.72 },
];

const b = await chromium.launch({ channel: 'chrome' });
const pg = await b.newPage();
const res = await pg.evaluate(
  async ({ fuente, salidas }) => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + fuente;
    await img.decode();
    const W = img.width, H = img.height;
    const c0 = document.createElement('canvas');
    c0.width = W; c0.height = H;
    const x0 = c0.getContext('2d');
    x0.drawImage(img, 0, 0);
    const px = x0.getImageData(0, 0, W, H).data;
    const luz = (x, y) => { const i = (y * W + x) * 4; return (px[i] + px[i + 1] + px[i + 2]) / 3; };

    // 1) Bordes del cuadro redondeado: primera fila/columna no blanca por la línea central.
    const m = W >> 1;
    let izq = 0; while (luz(izq, m) > 200) izq++;
    let der = W - 1; while (luz(der, m) > 200) der--;
    let arr = 0; while (luz(m, arr) > 200) arr++;
    let aba = H - 1; while (luz(m, aba) > 200) aba--;
    const lado = Math.min(der - izq, aba - arr);
    // Radio de la esquina: en la diagonal, distancia hasta el primer píxel oscuro.
    let d = 0; while (luz(izq + d, arr + d) > 200) d++;
    const radio = d / (1 - Math.SQRT1_2);

    // 2) Caja del perro: píxeles dorados (R alto, B bajo) dentro del cuadro.
    let px0 = W, py0 = H, px1 = 0, py1 = 0;
    for (let y = arr; y < aba; y += 2) for (let x = izq; x < der; x += 2) {
      const i = (y * W + x) * 4;
      if (px[i] > 120 && px[i] - px[i + 2] > 50) { px0 = Math.min(px0, x); px1 = Math.max(px1, x); py0 = Math.min(py0, y); py1 = Math.max(py1, y); }
    }
    const margen = 0.03 * lado;
    px0 -= margen; py0 -= margen; px1 += margen; py1 += margen;
    // Color de fondo: promedio cerca del centro horizontal, a la altura del hocico, fuera del perro.
    const muestra = (x, y) => { const i = (Math.round(y) * W + Math.round(x)) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    const fA = muestra(izq + lado * 0.12, arr + lado * 0.5), fB = muestra(izq + lado * 0.1, arr + lado * 0.5);
    const fondoCentro = `rgb(${fA.join(',')})`, fondoBorde = `rgb(${fB.join(',')})`;

    const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    const out = {};
    for (const s of salidas) {
      const c = document.createElement('canvas');
      c.width = c.height = s.tam;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      if (s.modo === 'any') {
        // Cuadro redondeado tal cual; fuera del borde, transparente.
        const ins = lado * 0.012; // quita el filo blanco del antialias
        const k = s.tam / (lado - 2 * ins);
        rr(ctx, 0, 0, s.tam, s.tam, (radio - ins) * k);
        ctx.clip();
        ctx.drawImage(img, izq + ins, arr + ins, lado - 2 * ins, lado - 2 * ins, 0, 0, s.tam, s.tam);
      } else {
        // Fondo completo: el interior del cuadro (sin el filo del marco) centrado sobre su mismo color de borde,
        // así no se nota dónde termina. Android/iOS recortan la forma por su cuenta.
        const ins = lado * 0.045;
        ctx.fillStyle = fondoBorde;
        ctx.fillRect(0, 0, s.tam, s.tam);
        const D = s.tam * s.escala, o = (s.tam - D) / 2, k = D / (lado - 2 * ins);
        // Capa con el interior y una máscara de borde difuminado (sin corte visible contra el fondo).
        const t = document.createElement('canvas');
        t.width = t.height = Math.ceil(D);
        const tc = t.getContext('2d');
        tc.imageSmoothingQuality = 'high';
        tc.drawImage(img, izq + ins, arr + ins, lado - 2 * ins, lado - 2 * ins, 0, 0, D, D);
        tc.globalCompositeOperation = 'destination-in';
        const blur = D * 0.06;
        tc.filter = `blur(${blur}px)`;
        rr(tc, blur * 1.5, blur * 1.5, D - blur * 3, D - blur * 3, (radio - ins) * k);
        tc.fillStyle = '#000';
        tc.fill();
        ctx.drawImage(t, o, o);
      }
      out[s.archivo] = c.toDataURL('image/png').split(',')[1];
    }
    return { out, info: { izq, der, arr, aba, lado, radio: Math.round(radio), perro: [px0, py0, px1, py1].map(Math.round), fondoCentro, fondoBorde } };
  },
  { fuente, salidas }
);
await b.close();
for (const [f, data] of Object.entries(res.out)) fs.writeFileSync(path.join(raiz, f), Buffer.from(data, 'base64'));
console.log(res.info);
console.log('Íconos generados:', Object.keys(res.out).join(', '));
