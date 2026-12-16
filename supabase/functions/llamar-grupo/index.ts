// perreros · K-9 — Función de Supabase «llamar-grupo» (Deno).
// El administrador llama al siguiente grupo del orden de trabajo del día: avanza `grupo_llamado` y envía
// la notificación «Grupo N: es su turno» (con los nombres) a todos los dispositivos de `suscripciones_push`.
//
// Cómo publicarla (panel de Supabase): Edge Functions → Deploy a new function → Via Editor → nombre
// «llamar-grupo» → pegar este archivo completo → Deploy. Secretos (Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (los genera `node scripts/vapid.mjs`) y VAPID_SUBJECT (mailto:…).
// Deja activo «Verify JWT»: la app llama con la sesión del usuario y aquí además se comprueba que sea admin.
import { createClient } from 'npm:@supabase/supabase-js@2';

// ── webpush:inicio ── (Web Push estándar con WebCrypto: RFC 8291 aes128gcm + VAPID RFC 8292;
// sin dependencias, así corre igual en Supabase y en Node: lo prueba `node scripts/probar-webpush.mjs`)
const te = new TextEncoder();

export function aB64u(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deB64u(s: string): Uint8Array {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function unir(...partes: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

async function hmac(clave: Uint8Array, datos: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', clave as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, datos as BufferSource));
}

export interface Suscripcion {
  endpoint: string;
  p256dh: string; // clave pública del dispositivo (base64url, 65 bytes)
  auth: string; // secreto de autenticación (base64url, 16 bytes)
}

/** Clave ECDH a partir de una pública «raw» (65 bytes) y, si se da, su privada (d en base64url). */
export async function claveEc(publica: Uint8Array, privadaD: string | null, uso: 'ECDH' | 'ECDSA') {
  const jwk: JsonWebKey = { kty: 'EC', crv: 'P-256', x: aB64u(publica.slice(1, 33)), y: aB64u(publica.slice(33, 65)), ext: true };
  if (privadaD) jwk.d = privadaD;
  const alg = { name: uso, namedCurve: 'P-256' };
  const usos: KeyUsage[] = privadaD ? (uso === 'ECDH' ? ['deriveBits'] : ['sign']) : uso === 'ECDH' ? [] : ['verify'];
  return crypto.subtle.importKey('jwk', jwk, alg, false, usos);
}

/**
 * Cifra el mensaje para un dispositivo (RFC 8291). `sal` y `local` solo se pasan en las pruebas
 * (vector del RFC); en uso normal son aleatorios en cada envío.
 */
export async function cifrar(sub: Pick<Suscripcion, 'p256dh' | 'auth'>, texto: string, sal?: Uint8Array, local?: { privada: CryptoKey; publica: Uint8Array }) {
  const uaPub = deB64u(sub.p256dh);
  const secreto = deB64u(sub.auth);
  let asPriv: CryptoKey;
  let asPub: Uint8Array;
  if (local) {
    asPriv = local.privada;
    asPub = local.publica;
  } else {
    const par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
    asPriv = par.privateKey;
    asPub = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  }
  const uaKey = await claveEc(uaPub, null, 'ECDH');
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asPriv, 256));
  const prkClave = await hmac(secreto, ecdh);
  const ikm = await hmac(prkClave, unir(te.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const salt = sal ?? crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, unir(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, unir(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek as BufferSource, 'AES-GCM', false, ['encrypt']);
  const claro = unir(te.encode(texto), new Uint8Array([2])); // 0x02 = último (y único) registro
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, k, claro as BufferSource));
  const rs = new Uint8Array([0, 0, 0x10, 0]); // tamaño de registro 4096
  return unir(salt, rs, new Uint8Array([asPub.length]), asPub, cifrado);
}

/** JWT de VAPID (ES256) para el servicio de notificaciones del dispositivo. */
export async function jwtVapid(endpoint: string, sujeto: string, publica: string, privada: string) {
  const clave = await claveEc(deB64u(publica), privada, 'ECDSA');
  const cab = aB64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const cuerpo = aB64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: sujeto })));
  const firma = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clave, te.encode(`${cab}.${cuerpo}`)));
  return `${cab}.${cuerpo}.${aB64u(firma)}`;
}

export interface Vapid {
  publica: string;
  privada: string;
  sujeto: string;
}

/** Envía un aviso a un dispositivo. Devuelve el estado HTTP (201 = aceptado; 404/410 = ya no existe). */
export async function enviarPush(sub: Suscripcion, texto: string, vapid: Vapid): Promise<number> {
  const cuerpo = await cifrar(sub, texto);
  const jwt = await jwtVapid(sub.endpoint, vapid.sujeto, vapid.publica, vapid.privada);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '3600',
      Urgency: 'high',
      Authorization: `vapid t=${jwt}, k=${vapid.publica}`,
    },
    body: cuerpo as BodyInit,
  });
  await r.body?.cancel();
  return r.status;
}
// ── webpush:fin ──

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const respuesta = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Clave secreta del proyecto (nueva «sb_secret_…» o, si no existe, la service_role heredada).
function claveSecreta() {
  try {
    const nuevas = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    if (nuevas.default) return nuevas.default as string;
  } catch {
    // sin claves nuevas
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const vapid: Vapid = {
      publica: Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
      privada: Deno.env.get('VAPID_PRIVATE_KEY') ?? '',
      sujeto: Deno.env.get('VAPID_SUBJECT') ?? 'mailto:k9@perreros.app',
    };
    if (!vapid.publica || !vapid.privada) return respuesta({ error: 'Faltan los secretos VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY en la función.' }, 500);

    const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', claveSecreta(), { auth: { persistSession: false, autoRefreshToken: false } });

    // Solo el administrador puede llamar grupos.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: sesion, error: eSesion } = await db.auth.getUser(token);
    if (eSesion || !sesion.user) return respuesta({ error: 'Sesión no válida: vuelve a iniciar sesión.' }, 401);
    const { data: perfil } = await db.from('perfiles').select('rol').eq('id', sesion.user.id).maybeSingle();
    if (perfil?.rol !== 'admin') return respuesta({ error: 'Solo el administrador puede llamar grupos.' }, 403);

    const { fecha } = (await req.json().catch(() => ({}))) as { fecha?: string };
    if (!fecha) return respuesta({ error: 'Falta la fecha del orden de trabajo.' }, 400);
    const { data: orden, error: eOrden } = await db.from('orden_trabajo').select('grupos, grupo_llamado').eq('fecha', fecha).maybeSingle();
    if (eOrden) return respuesta({ error: eOrden.message }, 500);
    if (!orden) return respuesta({ error: 'No hay orden de trabajo para hoy.' }, 404);

    const grupos = ((orden.grupos as string[][]) ?? []).filter((g) => g.length);
    const anterior = Number(orden.grupo_llamado ?? 0);
    const n = anterior + 1;
    if (n > grupos.length) return respuesta({ error: 'Ya se llamaron todos los grupos de hoy.' }, 409);

    // Avanza solo si nadie más avanzó entre la lectura y ahora (dos administradores a la vez).
    const { data: avanzado, error: eAvance } = await db
      .from('orden_trabajo')
      .update({ grupo_llamado: n, llamado_en: new Date().toISOString() })
      .eq('fecha', fecha)
      .eq('grupo_llamado', anterior)
      .select('fecha')
      .maybeSingle();
    if (eAvance) return respuesta({ error: eAvance.message }, 500);
    if (!avanzado) return respuesta({ error: 'Otro administrador acaba de llamar a un grupo: recarga la pantalla.' }, 409);

    const aviso = JSON.stringify({ title: `Grupo ${n}: es su turno`, body: grupos[n - 1].join(' · '), url: '/trabajo', tag: `llamado-${fecha}` });
    const { data: subs } = await db.from('suscripciones_push').select('endpoint, p256dh, auth');
    const lista = (subs ?? []) as Suscripcion[];
    const vencidas: string[] = [];
    let enviados = 0;
    await Promise.all(
      lista.map(async (s) => {
        try {
          const status = await enviarPush(s, aviso, vapid);
          if (status === 404 || status === 410) vencidas.push(s.endpoint);
          else if (status >= 200 && status < 300) enviados++;
        } catch {
          // un dispositivo con datos dañados no detiene a los demás
        }
      })
    );
    if (vencidas.length) await db.from('suscripciones_push').delete().in('endpoint', vencidas);
    return respuesta({ grupo: n, total: grupos.length, enviados, dispositivos: lista.length });
  } catch (e) {
    return respuesta({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
