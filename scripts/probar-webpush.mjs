// node scripts/probar-webpush.mjs — prueba el cifrado Web Push de supabase/functions/llamar-grupo/index.ts
// sin enviar nada a internet:
//   1. vector de prueba oficial del RFC 8291 (apéndice A): el resultado debe ser idéntico byte a byte;
//   2. ida y vuelta: cifra para un «dispositivo» simulado y lo descifra como lo haría el navegador;
//   3. firma VAPID (JWT ES256) verificable con la clave pública.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
const fuente = readFileSync(join(ROOT, 'supabase/functions/llamar-grupo/index.ts'), 'utf8');
const ini = fuente.indexOf('// ── webpush:inicio');
const fin = fuente.indexOf('// ── webpush:fin');
if (ini < 0 || fin < 0) throw new Error('No se encontraron las marcas webpush:inicio / webpush:fin');
const dir = join(ROOT, 'checks', 'tmp');
mkdirSync(dir, { recursive: true });
const archivo = join(dir, 'webpush.mts');
writeFileSync(archivo, fuente.slice(ini, fin));
const W = await import(pathToFileURL(archivo).href);

let fallos = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? '✔' : '✖'} ${msg}`);
  if (!cond) fallos++;
};
const te = new TextEncoder();
const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));
const unir = (...p) => {
  const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of p) (o.set(x, i), (i += x.length));
  return o;
};

// 1. RFC 8291, apéndice A
const V = {
  texto: 'When I grow up, I want to be a watermelon',
  asPriv: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  asPub: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  uaPub: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  sal: 'DGv6ra1nlYgDCS1FRnbzlw',
  esperado:
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
};
const asPubRaw = W.deB64u(V.asPub);
const asPrivKey = await W.claveEc(asPubRaw, V.asPriv, 'ECDH');
const cuerpoRfc = await W.cifrar({ p256dh: V.uaPub, auth: V.auth }, V.texto, W.deB64u(V.sal), { privada: asPrivKey, publica: asPubRaw });
ok(W.aB64u(cuerpoRfc) === V.esperado, 'RFC 8291 apéndice A: cifrado idéntico al vector oficial');

// 2. Ida y vuelta con un dispositivo simulado (el descifrado sigue el RFC desde el lado del navegador)
const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const uaRaw = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey));
const secreto = crypto.getRandomValues(new Uint8Array(16));
const mensaje = JSON.stringify({ title: 'Grupo 2: es su turno', body: 'Luis Mora · Rosa León · Pedro Díaz · Marta Gil' });
const cuerpo = await W.cifrar({ p256dh: W.aB64u(uaRaw), auth: W.aB64u(secreto) }, mensaje);
const salt = cuerpo.slice(0, 16);
const idlen = cuerpo[20];
const asPub = cuerpo.slice(21, 21 + idlen);
const datos = cuerpo.slice(21 + idlen);
const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
const ikm = await hmac(await hmac(secreto, ecdh), unir(te.encode('WebPush: info\0'), uaRaw, asPub, new Uint8Array([1])));
const prk = await hmac(salt, ikm);
const cek = (await hmac(prk, unir(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
const nonce = (await hmac(prk, unir(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), datos));
ok(claro[claro.length - 1] === 2, 'el registro termina con el delimitador 0x02');
ok(new TextDecoder().decode(claro.slice(0, -1)) === mensaje, 'ida y vuelta: el «dispositivo» descifra el mismo aviso (con tildes)');

// 3. Firma VAPID
const vapid = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pubV = W.aB64u(new Uint8Array(await crypto.subtle.exportKey('raw', vapid.publicKey)));
const privV = (await crypto.subtle.exportKey('jwk', vapid.privateKey)).d;
const jwt = await W.jwtVapid('https://fcm.googleapis.com/fcm/send/abc', 'mailto:k9@perreros.app', pubV, privV);
const [c, p, f] = jwt.split('.');
const valido = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, vapid.publicKey, W.deB64u(f), te.encode(`${c}.${p}`));
const carga = JSON.parse(new TextDecoder().decode(W.deB64u(p)));
ok(valido, 'JWT VAPID firmado con ES256 y verificable con la clave pública');
ok(carga.aud === 'https://fcm.googleapis.com' && carga.exp > Date.now() / 1000, 'JWT VAPID con audiencia = origen del servicio y vencimiento futuro');

if (fallos) {
  console.error(`\n✖ ${fallos} prueba(s) fallaron`);
  process.exit(1);
}
console.log('\n✔ Cifrado Web Push correcto.');
