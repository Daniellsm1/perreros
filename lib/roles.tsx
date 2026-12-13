import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import type { Rol } from '@/data/types';
import { MODO_DEMO, sb } from '@/lib/supabase';

// Sesión: con Supabase el rol viene de la tabla `perfiles` (lo asigna un admin);
// en modo demo se elige un rol simulado desde la barra superior.
interface RolCtx {
  modo: 'demo' | 'supabase';
  rol: Rol;
  setRol: (r: Rol) => void; // solo modo demo
  puedeEditar: boolean; // admin y veterinario agregan, modifican y eliminan
  cargando: boolean;
  usuario: { id: string; email: string; nombre: string } | null;
  cerrarSesion: () => Promise<void>;
}

const Ctx = createContext<RolCtx | null>(null);
const KEY = 'perreros:rol:v1';

export const ROLES: { id: Rol; label: string }[] = [
  { id: 'usuario', label: 'Usuario' },
  { id: 'veterinario', label: 'Veterinario' },
  { id: 'admin', label: 'Administrador' },
];

export function RolProvider({ children }: PropsWithChildren) {
  const [rol, setRolState] = useState<Rol>('usuario');
  const [usuario, setUsuario] = useState<RolCtx['usuario']>(null);
  const [cargando, setCargando] = useState(!MODO_DEMO);

  useEffect(() => {
    if (MODO_DEMO) {
      AsyncStorage.getItem(KEY)
        .then((r) => r && ROLES.some((x) => x.id === r) && setRolState(r as Rol))
        .catch(() => {});
      return;
    }
    const cliente = sb();
    if (!cliente) return;
    const cargarPerfil = async (id: string | undefined, email = '') => {
      if (!id) {
        setUsuario(null);
        setRolState('usuario');
        setCargando(false);
        return;
      }
      const { data, error } = await cliente.from('perfiles').select('nombre, rol').eq('id', id).maybeSingle();
      // Sin perfil legible el rol cae a Usuario: dejar rastro para no confundirlo con un rol bien asignado.
      if (error) console.error('No se pudo leer el perfil (¿faltan permisos de tabla?):', error.message);
      else if (!data) console.warn('La cuenta no tiene fila en perfiles; se usa el rol Usuario.');
      setUsuario({ id, email, nombre: data?.nombre || email.split('@')[0] });
      setRolState((data?.rol as Rol) ?? 'usuario');
      setCargando(false);
    };
    cliente.auth.getSession().then(({ data }) => cargarPerfil(data.session?.user.id, data.session?.user.email));
    const { data: sub } = cliente.auth.onAuthStateChange((_e, sesion) => {
      // Diferido: no llamar a Supabase dentro del callback (evita bloqueos del cliente).
      setTimeout(() => cargarPerfil(sesion?.user.id, sesion?.user.email), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<RolCtx>(
    () => ({
      modo: MODO_DEMO ? 'demo' : 'supabase',
      rol,
      setRol: (r) => {
        if (!MODO_DEMO) return;
        setRolState(r);
        AsyncStorage.setItem(KEY, r).catch(() => {});
      },
      puedeEditar: rol !== 'usuario',
      cargando,
      usuario,
      cerrarSesion: async () => {
        await sb()?.auth.signOut();
      },
    }),
    [rol, cargando, usuario]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRol() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRol fuera de RolProvider');
  return v;
}
