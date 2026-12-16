import { Platform } from 'react-native';
import { MODO_DEMO, sb } from '@/lib/supabase';

// Avisos del llamado de grupos (Web Push). Cada dispositivo los activa con un toque (el navegador lo exige);
// la suscripción se guarda en `suscripciones_push` y la función «llamar-grupo» envía a todas.
const VAPID = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY ?? '';

export type EstadoAvisos =
  | 'no-disponible' // modo demo, sin clave VAPID o fuera de la web
  | 'instalar-ios' // iPhone/iPad sin la app instalada en la pantalla de inicio
  | 'no-compatible' // navegador sin notificaciones push
  | 'bloqueado' // el usuario las rechazó: se reactivan en los ajustes del navegador
  | 'inactivo'
  | 'activo';

const esWeb = () => Platform.OS === 'web' && typeof window !== 'undefined' && typeof navigator !== 'undefined';
const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

function deB64u(s: string) {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function estadoAvisos(): Promise<EstadoAvisos> {
  if (!esWeb() || MODO_DEMO || !VAPID) return 'no-disponible';
  if (esIOS() && !instalada()) return 'instalar-ios';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'no-compatible';
  if (Notification.permission === 'denied') return 'bloqueado';
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === 'granted' ? 'activo' : 'inactivo';
}

/** Pide permiso, suscribe el dispositivo y lo guarda en Supabase. Llamar directo desde un toque. */
export async function activarAvisos(): Promise<EstadoAvisos> {
  const permiso = await Notification.requestPermission(); // primero: Safari exige que venga del toque
  if (permiso !== 'granted') return permiso === 'denied' ? 'bloqueado' : 'inactivo';
  if (!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64u(VAPID) }));
  const { keys } = sub.toJSON();
  const c = sb();
  if (!c || !keys?.p256dh || !keys.auth) throw new Error('No se pudo registrar el dispositivo.');
  const { error } = await c.from('suscripciones_push').upsert({ endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth });
  // Si el dispositivo ya estaba registrado con otra cuenta, sigue recibiendo avisos: no es un error para el usuario.
  if (error && !/row-level security|42501/i.test(error.message)) throw new Error(error.message);
  return 'activo';
}

export async function desactivarAvisos(): Promise<EstadoAvisos> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await sb()?.from('suscripciones_push').delete().eq('endpoint', sub.endpoint);
    await sub.unsubscribe();
  }
  return 'inactivo';
}
