// node scripts/vapid.mjs — genera el par de claves VAPID para los avisos (Web Push).
// · Escribe las dos en .env.vapid.local (ignorado por git): de ahí se copian a Supabase → Edge Functions → Secrets.
// · Agrega la pública a .env como EXPO_PUBLIC_VAPID_PUBLIC_KEY (la app la necesita para suscribir dispositivos).
// No regenerar si ya hay dispositivos suscritos: con claves nuevas habría que volver a activar los avisos en cada uno.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const destino = join(ROOT, '.env.vapid.local');
if (existsSync(destino) && !process.argv.includes('--forzar')) {
  console.log('Ya existe .env.vapid.local (usa --forzar para generar claves nuevas).');
  process.exit(0);
}
const b64u = (b) => Buffer.from(b).toString('base64url');
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const publica = b64u(new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)));
const privada = (await crypto.subtle.exportKey('jwk', par.privateKey)).d;

writeFileSync(
  destino,
  `# Claves VAPID de los avisos. NO subir a git. Copiar las 3 líneas a Supabase → Edge Functions → Secrets.\nVAPID_PUBLIC_KEY=${publica}\nVAPID_PRIVATE_KEY=${privada}\nVAPID_SUBJECT=mailto:k9@perreros.app\n`
);
const env = join(ROOT, '.env');
if (existsSync(env) && !readFileSync(env, 'utf8').includes('EXPO_PUBLIC_VAPID_PUBLIC_KEY')) appendFileSync(env, `\nEXPO_PUBLIC_VAPID_PUBLIC_KEY=${publica}\n`);
console.log('✔ Claves en .env.vapid.local');
console.log(`  Pública (también en .env y en Vercel como EXPO_PUBLIC_VAPID_PUBLIC_KEY): ${publica}`);
