import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CANILES, PERROS } from '@/data/mock';
import { bitacoraDemo, evaluacionesDemo, vetDemo } from '@/data/demo';
import type { DobleCiego } from '@/data/dobleCiego';
import type { Persona } from '@/data/personal';
import type { Evaluacion } from '@/data/plantillas';
import type { OrdenTrabajo } from '@/data/trabajo';
import type { Canil, EntradaBitacora, EstadoDia, Perro, RegistroVet } from '@/data/types';
import { deIso, hoyIso, iso } from '@/lib/fechas';
import * as M from '@/lib/mapeo';
import { MODO_DEMO, sb } from '@/lib/supabase';

// Datos de la unidad. Dos modos:
// · Supabase: carga todas las tablas al iniciar sesión; cada cambio se aplica al instante en pantalla y se
//   envía a la base. Si la base lo rechaza (RLS, cupo del canil…) se muestra el aviso y se recarga.
// · Demo (sin .env): datos de ejemplo guardados en el dispositivo con AsyncStorage.
// Los caniles son fijos y vienen de data/mock.ts (la tabla `caniles` tiene la misma estructura).

const K = {
  perros: 'perreros:perros:v1',
  asistencia: 'perreros:asistencia:v1',
  evaluaciones: 'perreros:evaluaciones:v1',
  bitacora: 'perreros:bitacora:v1',
  dobles: 'perreros:dobleciego:v1',
  vets: 'perreros:vet:v1',
  ordenes: 'perreros:ordenes:v1',
  personal: 'perreros:personal:v1',
};

// Asistencia: perroId → fecha → estado (solo lunes a jueves; vie–dom es descanso fijo).
type Asistencia = Record<string, Record<string, EstadoDia>>;
type Op = (c: SupabaseClient) => PromiseLike<{ error: { message: string } | null }>;
// Orden de trabajo: fecha → orden (uno por día).
type Ordenes = Record<string, OrdenTrabajo>;

interface StoreCtx {
  cargando: boolean;
  error: string | null;
  limpiarError: () => void;
  recargar: () => Promise<void>;
  caniles: Canil[];
  perros: Perro[];
  perro: (id: string) => Perro | undefined;
  canil: (id: string) => Canil | undefined;
  perrosDe: (canilId: string) => Perro[];
  /** Devuelve el id nuevo, o null si el canil no tiene cupo. */
  agregarPerro: (p: Omit<Perro, 'id'>) => string | null;
  /** Actualiza datos; si cambia de canil valida el cupo. Devuelve false si no hay cupo. */
  actualizarPerro: (p: Perro) => boolean;
  /** Elimina el perro y todos sus registros. */
  eliminarPerro: (id: string) => void;
  cupoLibre: (canilId: string, excepto?: string) => boolean;
  estadoDia: (perro: Perro, fecha: string) => EstadoDia;
  esDiaLaboral: (fecha: string) => boolean;
  setEstadoDia: (perroId: string, fecha: string, e: EstadoDia) => void;
  evaluacionesDe: (perroId: string) => Evaluacion[];
  evaluacion: (id: string) => Evaluacion | undefined;
  guardarEvaluacion: (ev: Omit<Evaluacion, 'id'> & { id?: string }) => void;
  eliminarEvaluacion: (id: string) => void;
  bitacoraDe: (perroId: string) => EntradaBitacora[];
  entradaBitacora: (id: string) => EntradaBitacora | undefined;
  guardarBitacora: (e: Omit<EntradaBitacora, 'id'> & { id?: string }) => void;
  eliminarBitacora: (id: string) => void;
  dobleCiegoDe: (perroId: string) => DobleCiego[];
  dobleCiego: (id: string) => DobleCiego | undefined;
  guardarDobleCiego: (d: Omit<DobleCiego, 'id'> & { id?: string }) => void;
  eliminarDobleCiego: (id: string) => void;
  vetDe: (perroId: string) => RegistroVet[];
  registroVet: (id: string) => RegistroVet | undefined;
  guardarVet: (r: Omit<RegistroVet, 'id'> & { id?: string }) => void;
  eliminarVet: (id: string) => void;
  /** Orden de trabajo de una fecha (en Supabase solo se carga el de hoy). */
  ordenDe: (fecha: string) => OrdenTrabajo | undefined;
  /** Guarda el orden del día; devuelve false si ya había uno (queda fijo). */
  guardarOrden: (o: OrdenTrabajo) => boolean;
  borrarOrden: (fecha: string) => void;
  recargarOrden: () => Promise<void>;
  /** Llama al siguiente grupo del orden de esa fecha: con Supabase lo hace la función «llamar-grupo» (envía los avisos). */
  llamarGrupo: (fecha: string) => Promise<{ ok: boolean; mensaje: string }>;
  /** Con Supabase pero sin la tabla `orden_trabajo` (migración sin aplicar): el orden se guarda solo en el dispositivo. */
  ordenSoloLocal: boolean;
  /** Personal de la unidad, en orden (en Supabase solo lo lee el admin). */
  personal: Persona[];
  /** Estados de personal creados por el admin (además de los 5 de fábrica). */
  estadosPersonal: string[];
  /** Reemplaza toda la lista de personal y los estados extra. */
  guardarPersonal: (lista: Persona[], estados: string[]) => void;
  recargarPersonal: () => Promise<void>;
  personalSoloLocal: boolean;
}

const Ctx = createContext<StoreCtx | null>(null);

const esDiaLaboral = (fecha: string) => {
  const d = deIso(fecha).getDay(); // 0 domingo
  return d >= 1 && d <= 4; // lunes a jueves
};

// Ids de texto generados en el cliente (p. ej. «n…» para caninos nuevos): únicos y legibles en la URL.
export const nuevoId = (prefijo: string) => `${prefijo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function porPerro<T extends { perroId: string }>(lista: T[], orden: (a: T, b: T) => number) {
  const m = new Map<string, T[]>();
  lista.forEach((x) => m.set(x.perroId, [...(m.get(x.perroId) ?? []), x]));
  m.forEach((l) => l.sort(orden));
  return m;
}

// Perros guardados en el dispositivo con el formato anterior: edad en texto y estados retirados.
function normalizar(p: Perro): Perro {
  const viejo = p as unknown as { edad?: string; estado: string };
  const estado = viejo.estado === 'observacion' ? 'veterinaria' : viejo.estado === 'adiestramiento' ? 'disponible' : p.estado;
  let fechaNac = p.fechaNac;
  if (!fechaNac) {
    const anios = parseInt(viejo.edad ?? '', 10) || 0;
    const d = new Date();
    d.setFullYear(d.getFullYear() - anios, d.getMonth() - 1);
    fechaNac = iso(d);
  }
  return { ...p, estado, fechaNac };
}

// Tabla nueva sin crear en Supabase (migración sin aplicar): la función se guarda solo en el dispositivo.
const tablaFaltante = (e: { code?: string; message: string }) => /PGRST205|42P01|Could not find the table|does not exist/i.test(`${e.code ?? ''} ${e.message}`);

function traducir(msg: string) {
  if (/row-level security|permission denied/i.test(msg)) return 'No tienes permiso para hacer este cambio.';
  if (/schema cache/i.test(msg)) return 'La base de datos no está al día: falta aplicar en Supabase la última versión de la migración «orden_trabajo».';
  if (/duplicate key|orden_trabajo_pkey/i.test(msg)) return 'Ya hay un orden de trabajo para hoy: se cargó el existente.';
  if (/Failed to fetch|Network|fetch/i.test(msg)) return 'Sin conexión con el servidor: el cambio no se guardó.';
  return msg; // los mensajes de la base (cupo, especialidad) ya están en español
}

export function StoreProvider({ children }: PropsWithChildren) {
  const [perros, setPerros] = useState<Perro[]>(MODO_DEMO ? PERROS : []);
  const [asistencia, setAsistencia] = useState<Asistencia>({});
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>(() => (MODO_DEMO ? evaluacionesDemo(PERROS) : []));
  const [bitacora, setBitacora] = useState<EntradaBitacora[]>(() => (MODO_DEMO ? bitacoraDemo(PERROS) : []));
  const [dobles, setDobles] = useState<DobleCiego[]>([]);
  const [vets, setVets] = useState<RegistroVet[]>(() => (MODO_DEMO ? vetDemo(PERROS) : []));
  const [ordenes, setOrdenes] = useState<Ordenes>({});
  const [ordenSoloLocal, setOrdenSoloLocal] = useState(false);
  const [personal, setPersonal] = useState<Persona[]>([]);
  const [estadosPersonal, setEstadosPersonal] = useState<string[]>([]);
  const [personalSoloLocal, setPersonalSoloLocal] = useState(false);
  const [cargando, setCargando] = useState(!MODO_DEMO);
  const [error, setError] = useState<string | null>(null);

  // Se carga aparte para que una base sin la tabla nueva no rompa el resto de la app.
  const recargarOrden = useCallback(async () => {
    const local = async () => {
      const x = await AsyncStorage.getItem(K.ordenes).catch(() => null);
      setOrdenes(x ? JSON.parse(x) : {});
    };
    const c = sb();
    if (MODO_DEMO || !c) return local();
    const { data, error: e } = await c.from('orden_trabajo').select('*').eq('fecha', hoyIso());
    if (e) {
      if (tablaFaltante(e)) {
        setOrdenSoloLocal(true);
        return local();
      }
      setError(traducir(e.message));
      return;
    }
    setOrdenSoloLocal(false);
    setOrdenes(Object.fromEntries((data ?? []).map((f) => [f.fecha as string, M.ordenDe(f)])));
  }, []);

  const recargarPersonal = useCallback(async () => {
    const local = async () => {
      const x = await AsyncStorage.getItem(K.personal).catch(() => null);
      const v = x ? (JSON.parse(x) as { lista: Persona[]; estados: string[] }) : { lista: [], estados: [] };
      setPersonal(v.lista ?? []);
      setEstadosPersonal(v.estados ?? []);
    };
    const c = sb();
    if (MODO_DEMO || !c) return local();
    const [p, e] = await Promise.all([c.from('personal').select('*').order('orden'), c.from('estados_personal').select('nombre').order('nombre')]);
    const fallo = p.error ?? e.error;
    if (fallo) {
      if (tablaFaltante(fallo)) {
        setPersonalSoloLocal(true);
        return local();
      }
      setError(traducir(fallo.message));
      return;
    }
    setPersonalSoloLocal(false);
    setPersonal((p.data ?? []).map(M.personaDe));
    setEstadosPersonal((e.data ?? []).map((f) => f.nombre as string));
  }, []);

  const recargar = useCallback(async () => {
    recargarOrden();
    recargarPersonal();
    const c = sb();
    if (MODO_DEMO) {
      const filas = await AsyncStorage.multiGet(Object.values(K)).catch(() => []);
      const v = Object.fromEntries(filas.map(([k, x]) => [k, x ? JSON.parse(x) : null]));
      if (v[K.perros]) setPerros((v[K.perros] as Perro[]).map(normalizar));
      if (v[K.asistencia]) setAsistencia(v[K.asistencia]);
      if (v[K.evaluaciones]) setEvaluaciones(v[K.evaluaciones]);
      if (v[K.bitacora]) setBitacora(v[K.bitacora]);
      if (v[K.dobles]) setDobles(v[K.dobles]);
      if (v[K.vets]) setVets(v[K.vets]);
      return;
    }
    if (!c) return;
    const [p, a, e, b, d, v] = await Promise.all([
      c.from('perros').select('*').order('id'),
      c.from('asistencia').select('*'),
      c.from('evaluaciones').select('*'),
      c.from('bitacora').select('*'),
      c.from('doble_ciego').select('*'),
      c.from('control_vet').select('*'),
    ]);
    const fallo = [p, a, e, b, d, v].find((r) => r.error);
    if (fallo?.error) setError(traducir(fallo.error.message));
    if (p.data) setPerros(p.data.map(M.perroDe));
    if (a.data) setAsistencia(M.asistenciaDe(a.data));
    if (e.data) setEvaluaciones(e.data.map(M.evaluacionDe));
    if (b.data) setBitacora(b.data.map(M.bitacoraDe));
    if (d.data) setDobles(d.data.map(M.dobleCiegoDe));
    if (v.data) setVets(v.data.map(M.vetDe));
    setCargando(false);
  }, [recargarOrden, recargarPersonal]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  /** Aplica el cambio en pantalla y lo persiste (AsyncStorage en demo; Supabase con reversión si falla). */
  const persistir = useCallback(
    (clave: string, valor: unknown, ops: Op[]) => {
      if (MODO_DEMO) {
        AsyncStorage.setItem(clave, JSON.stringify(valor)).catch(() => {});
        return;
      }
      const c = sb();
      if (!c) return;
      (async () => {
        for (const op of ops) {
          const { error: e } = await op(c);
          if (e) {
            setError(traducir(e.message));
            await recargar();
            return;
          }
        }
      })();
    },
    [recargar]
  );

  const value = useMemo<StoreCtx>(() => {
    const porCanil = new Map<string, Perro[]>();
    perros.forEach((p) => porCanil.set(p.canilId, [...(porCanil.get(p.canilId) ?? []), p]));
    const cupoLibre = (canilId: string, excepto?: string) => {
      const canil = CANILES.find((c) => c.id === canilId);
      return !!canil && (porCanil.get(canilId) ?? []).filter((x) => x.id !== excepto).length < canil.capacidad;
    };
    const evPorPerro = porPerro(evaluaciones, (a, b) => a.semana - b.semana || (a.fecha < b.fecha ? -1 : 1));
    const bitPorPerro = porPerro(bitacora, (a, b) => (a.fecha < b.fecha ? -1 : 1));
    const vetPorPerro = porPerro(vets, (a, b) => (a.fecha < b.fecha ? 1 : -1));

    const setP = (next: Perro[], ops: Op[]) => (setPerros(next), persistir(K.perros, next, ops));
    const setE = (next: Evaluacion[], ops: Op[]) => (setEvaluaciones(next), persistir(K.evaluaciones, next, ops));
    const setB = (next: EntradaBitacora[], ops: Op[]) => (setBitacora(next), persistir(K.bitacora, next, ops));
    const setD = (next: DobleCiego[], ops: Op[]) => (setDobles(next), persistir(K.dobles, next, ops));
    const setV = (next: RegistroVet[], ops: Op[]) => (setVets(next), persistir(K.vets, next, ops));
    const setO = (next: Ordenes, ops: Op[]) => {
      setOrdenes(next);
      if (ordenSoloLocal) AsyncStorage.setItem(K.ordenes, JSON.stringify(next)).catch(() => {});
      else persistir(K.ordenes, next, ops);
    };

    return {
      cargando,
      error,
      limpiarError: () => setError(null),
      recargar,
      caniles: CANILES,
      perros,
      perro: (id) => perros.find((p) => p.id === id),
      canil: (id) => CANILES.find((c) => c.id === id),
      perrosDe: (id) => porCanil.get(id) ?? [],
      cupoLibre,
      agregarPerro: (p) => {
        if (!cupoLibre(p.canilId)) return null;
        const nuevo = { ...p, id: nuevoId('n') };
        setP([...perros, nuevo], [(c) => c.from('perros').insert(M.filaPerro(nuevo))]);
        return nuevo.id;
      },
      actualizarPerro: (p) => {
        const antes = perros.find((x) => x.id === p.id);
        if (!antes || (antes.canilId !== p.canilId && !cupoLibre(p.canilId, p.id))) return false;
        setP(perros.map((x) => (x.id === p.id ? p : x)), [(c) => c.from('perros').update(M.filaPerro(p)).eq('id', p.id)]);
        return true;
      },
      eliminarPerro: (id) => {
        // En Supabase los registros se borran en cascada; localmente se limpian a mano.
        setP(perros.filter((x) => x.id !== id), [(c) => c.from('perros').delete().eq('id', id)]);
        setE(evaluaciones.filter((x) => x.perroId !== id), []);
        setB(bitacora.filter((x) => x.perroId !== id), []);
        setD(dobles.filter((x) => x.perroId !== id), []);
        setV(vets.filter((x) => x.perroId !== id), []);
      },
      esDiaLaboral,
      estadoDia: (perro, fecha) => {
        if (!esDiaLaboral(fecha)) return 'descanso';
        const guardado = asistencia[perro.id]?.[fecha];
        if (guardado) return guardado;
        if (perro.estado === 'veterinaria') return 'veterinaria';
        if (perro.estado === 'servicio') return 'servicio';
        if (perro.estado === 'comision') return 'comision';
        return 'trabaja';
      },
      setEstadoDia: (perroId, fecha, estado) => {
        if (!esDiaLaboral(fecha)) return;
        const next = { ...asistencia, [perroId]: { ...asistencia[perroId], [fecha]: estado } };
        setAsistencia(next);
        persistir(K.asistencia, next, [(c) => c.from('asistencia').upsert({ perro_id: perroId, fecha, estado })]);
      },
      evaluacionesDe: (id) => evPorPerro.get(id) ?? [],
      evaluacion: (id) => evaluaciones.find((e) => e.id === id),
      guardarEvaluacion: (ev) => {
        const fila = { ...ev, id: ev.id ?? nuevoId('ev') } as Evaluacion;
        const existe = evaluaciones.some((e) => e.id === fila.id);
        setE(existe ? evaluaciones.map((e) => (e.id === fila.id ? fila : e)) : [...evaluaciones, fila], [(c) => c.from('evaluaciones').upsert(M.filaEvaluacion(fila))]);
      },
      eliminarEvaluacion: (id) => setE(evaluaciones.filter((e) => e.id !== id), [(c) => c.from('evaluaciones').delete().eq('id', id)]),
      bitacoraDe: (id) => bitPorPerro.get(id) ?? [],
      entradaBitacora: (id) => bitacora.find((e) => e.id === id),
      guardarBitacora: (e) => {
        // Un registro por perro y día: si ya hay otro en esa fecha, se reemplaza.
        const fila = { ...e, id: e.id ?? nuevoId('bit') } as EntradaBitacora;
        const resto = bitacora.filter((x) => x.id !== fila.id && !(x.perroId === fila.perroId && x.fecha === fila.fecha));
        setB([...resto, fila], [
          (c) => c.from('bitacora').delete().eq('perro_id', fila.perroId).eq('fecha', fila.fecha).neq('id', fila.id),
          (c) => c.from('bitacora').upsert(M.filaBitacora(fila)),
        ]);
      },
      eliminarBitacora: (id) => setB(bitacora.filter((x) => x.id !== id), [(c) => c.from('bitacora').delete().eq('id', id)]),
      dobleCiegoDe: (id) => dobles.filter((d) => d.perroId === id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)),
      dobleCiego: (id) => dobles.find((d) => d.id === id),
      guardarDobleCiego: (d) => {
        const fila = { ...d, id: d.id ?? nuevoId('dc') } as DobleCiego;
        const existe = dobles.some((x) => x.id === fila.id);
        setD(existe ? dobles.map((x) => (x.id === fila.id ? fila : x)) : [...dobles, fila], [(c) => c.from('doble_ciego').upsert(M.filaDobleCiego(fila))]);
      },
      eliminarDobleCiego: (id) => setD(dobles.filter((x) => x.id !== id), [(c) => c.from('doble_ciego').delete().eq('id', id)]),
      vetDe: (id) => vetPorPerro.get(id) ?? [],
      registroVet: (id) => vets.find((x) => x.id === id),
      guardarVet: (r) => {
        const fila = { ...r, id: r.id ?? nuevoId('vet') } as RegistroVet;
        const existe = vets.some((x) => x.id === fila.id);
        setV(existe ? vets.map((x) => (x.id === fila.id ? fila : x)) : [...vets, fila], [(c) => c.from('control_vet').upsert(M.filaVet(fila))]);
      },
      eliminarVet: (id) => setV(vets.filter((x) => x.id !== id), [(c) => c.from('control_vet').delete().eq('id', id)]),
      ordenDe: (fecha) => ordenes[fecha],
      guardarOrden: (o) => {
        if (ordenes[o.fecha]) return false;
        setO({ ...ordenes, [o.fecha]: o }, [(c) => c.from('orden_trabajo').insert(M.filaOrden(o))]);
        return true;
      },
      borrarOrden: (fecha) => {
        const { [fecha]: _, ...resto } = ordenes;
        setO(resto, [(c) => c.from('orden_trabajo').delete().eq('fecha', fecha)]);
      },
      recargarOrden,
      llamarGrupo: async (fecha) => {
        const o = ordenes[fecha];
        if (!o) return { ok: false, mensaje: 'No hay orden de trabajo para hoy.' };
        const total = o.grupos.filter((g) => g.length).length;
        const n = (o.grupoLlamado ?? 0) + 1;
        if (n > total) return { ok: false, mensaje: 'Ya se llamaron todos los grupos de hoy.' };
        const c = sb();
        if (MODO_DEMO || ordenSoloLocal || !c) {
          setO({ ...ordenes, [fecha]: { ...o, grupoLlamado: n, llamadoEn: new Date().toISOString() } }, []);
          return { ok: true, mensaje: `Grupo ${n} en turno (sin avisos: ${MODO_DEMO ? 'modo demo' : 'falta la migración en Supabase'}).` };
        }
        const { data, error: e } = await c.functions.invoke('llamar-grupo', { body: { fecha } });
        if (e) {
          const ctx = (e as { context?: Response }).context;
          const cuerpo = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
          await recargarOrden();
          const falta = !ctx || ctx.status === 404;
          return { ok: false, mensaje: cuerpo?.error ?? (falta ? 'Falta publicar la función «llamar-grupo» en Supabase.' : traducir(e.message)) };
        }
        const r = data as { grupo: number; enviados: number; dispositivos: number };
        setOrdenes((x) => (x[fecha] ? { ...x, [fecha]: { ...x[fecha], grupoLlamado: r.grupo, llamadoEn: new Date().toISOString() } } : x));
        return { ok: true, mensaje: `Grupo ${r.grupo} llamado · aviso enviado a ${r.enviados} de ${r.dispositivos} dispositivo${r.dispositivos === 1 ? '' : 's'}.` };
      },
      ordenSoloLocal,
      personal,
      estadosPersonal,
      guardarPersonal: (lista, estados) => {
        setPersonal(lista);
        setEstadosPersonal(estados);
        const valor = { lista, estados };
        if (personalSoloLocal) {
          AsyncStorage.setItem(K.personal, JSON.stringify(valor)).catch(() => {});
          return;
        }
        const idsQuitados = personal.map((x) => x.id).filter((id) => !lista.some((x) => x.id === id));
        const estadosQuitados = estadosPersonal.filter((e) => !estados.includes(e));
        const ops: Op[] = [];
        if (estadosQuitados.length) ops.push((c) => c.from('estados_personal').delete().in('nombre', estadosQuitados));
        if (estados.length) ops.push((c) => c.from('estados_personal').upsert(estados.map((nombre) => ({ nombre }))));
        if (idsQuitados.length) ops.push((c) => c.from('personal').delete().in('id', idsQuitados));
        if (lista.length) ops.push((c) => c.from('personal').upsert(lista.map(M.filaPersona)));
        persistir(K.personal, valor, ops);
      },
      recargarPersonal,
      personalSoloLocal,
    };
  }, [perros, asistencia, evaluaciones, bitacora, dobles, vets, ordenes, ordenSoloLocal, personal, estadosPersonal, personalSoloLocal, cargando, error, persistir, recargar, recargarOrden, recargarPersonal]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore fuera de StoreProvider');
  return v;
}
