import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn } from '@/components/ui/Btn';
import { Entrada } from '@/components/ui/Entrada';
import { SinPermiso } from '@/components/ui/FormPantalla';
import { Hoja } from '@/components/ui/Hoja';
import { Panel, Vacio } from '@/components/ui/Panel';
import { Select, type Opcion } from '@/components/ui/Select';
import { C, F } from '@/constants/theme';
import { ESTADOS_BASE, ESTADO_INICIAL, FILAS_INICIALES, MAX_PERSONAS, esEstadoBase, estadoLegible, normalizarEstado, type Persona } from '@/data/personal';
import { useRol } from '@/lib/roles';
import { nuevoId, useStore } from '@/lib/store';

// Personal de la unidad: el administrador escribe nombres (12 filas al inicio, «+» agrega hasta 50) y elige
// el estado de cada persona. Nada se guarda hasta oprimir «Guardar»; las filas sin nombre se descartan.
const NUEVO = '__nuevo__'; // opción «+ Nuevo estado» del desplegable
const MAX_W = 880;

const filaVacia = (): Persona => ({ id: nuevoId('per'), nombre: '', estado: ESTADO_INICIAL });
const conRelleno = (lista: Persona[]) => (lista.length >= FILAS_INICIALES ? lista : [...lista, ...Array.from({ length: FILAS_INICIALES - lista.length }, filaVacia)]);
// Lo que se guardaría: solo las filas con nombre, sin espacios sobrantes.
const limpiar = (filas: Persona[]) => filas.filter((f) => f.nombre.trim()).map((f) => ({ ...f, nombre: f.nombre.trim().replace(/\s+/g, ' ') }));

export default function PersonalPantalla() {
  const { width } = useWindowDimensions();
  const angosto = width < 720;
  const padX = angosto ? 16 : 32;
  const { rol, cargando: cargandoRol } = useRol();
  const { personal, estadosPersonal, guardarPersonal, recargarPersonal, personalSoloLocal, cargando } = useStore();
  const [filas, setFilas] = useState<Persona[]>(() => conRelleno(personal));
  const [estados, setEstados] = useState<string[]>(estadosPersonal);
  const [aviso, setAviso] = useState('');
  const [salir, setSalir] = useState(false);
  // Ventana de estados: abierta desde el botón «Estados» (fila null) o desde «+ Nuevo estado» de una fila.
  const [hojaEstados, setHojaEstados] = useState<{ fila: string | null } | null>(null);
  const [nuevoEstado, setNuevoEstado] = useState('');
  const scroll = useRef<ScrollView>(null);
  const tocado = useRef(false);

  useEffect(() => {
    recargarPersonal();
  }, [recargarPersonal]);

  // Cuando llega la lista guardada (y el admin aún no escribió nada) se muestra en pantalla.
  useEffect(() => {
    if (tocado.current) return;
    setFilas(conRelleno(personal));
    setEstados(estadosPersonal);
  }, [personal, estadosPersonal]);

  const guardadoJson = JSON.stringify({ l: personal, e: estadosPersonal });
  const cambios = JSON.stringify({ l: limpiar(filas), e: estados }) !== guardadoJson;

  // En web, avisar antes de cerrar o recargar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (Platform.OS !== 'web' || !cambios || typeof window === 'undefined') return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [cambios]);

  const todosEstados = useMemo(() => [...ESTADOS_BASE, ...estados], [estados]);
  const opciones: Opcion<string>[] = useMemo(
    () => [...todosEstados.map((e) => ({ valor: e, label: e })), { valor: NUEVO, label: '+ Nuevo estado' }],
    [todosEstados]
  );
  const conNombre = limpiar(filas);
  const resumen = todosEstados
    .map((e) => [e, conNombre.filter((f) => f.estado === e).length] as const)
    .filter(([, n]) => n > 0)
    .map(([e, n]) => `${estadoLegible(e)} ${n}`);

  const cambiar = (id: string, cambio: Partial<Persona>) => {
    tocado.current = true;
    setAviso('');
    setFilas((l) => l.map((f) => (f.id === id ? { ...f, ...cambio } : f)));
  };
  const quitar = (id: string) => {
    tocado.current = true;
    setAviso('');
    setFilas((l) => (l.length > 1 ? l.filter((f) => f.id !== id) : [filaVacia()]));
  };
  const agregar = () => {
    if (filas.length >= MAX_PERSONAS) return;
    tocado.current = true;
    setFilas((l) => [...l, filaVacia()]);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  };
  const crearEstado = () => {
    const e = normalizarEstado(nuevoEstado);
    if (!e) return;
    tocado.current = true;
    if (!todosEstados.includes(e)) setEstados((l) => [...l, e]);
    if (hojaEstados?.fila) cambiar(hojaEstados.fila, { estado: e });
    setNuevoEstado('');
    if (hojaEstados?.fila) setHojaEstados(null);
  };
  const borrarEstado = (e: string) => {
    tocado.current = true;
    setEstados((l) => l.filter((x) => x !== e));
  };
  const guardar = () => {
    const lista = limpiar(filas);
    guardarPersonal(lista, estados);
    tocado.current = false;
    setFilas(conRelleno(lista));
    setAviso(`Guardado ✓ · ${lista.length} persona${lista.length === 1 ? '' : 's'}`);
  };
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const intentarVolver = () => (cambios ? setSalir(true) : volver());

  if (cargandoRol) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (rol !== 'admin') return <SinPermiso texto="Solo el administrador puede ver el personal" onVolver={volver} />;

  const lleno = filas.length >= MAX_PERSONAS;
  const enUso = (e: string) => filas.some((f) => f.estado === e);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: padX, paddingTop: angosto ? 16 : 24, paddingBottom: 200, gap: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Btn small label="← Volver" onPress={intentarVolver} />
              <Btn small label="Estados" accessibilityLabel="Administrar estados" onPress={() => setHojaEstados({ fila: null })} />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2, color: C.t3 }}>UNIDAD K-9</Text>
              <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: angosto ? 34 : 44, lineHeight: angosto ? 38 : 48, color: C.t1 }}>Personal</Text>
              <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
                Escribe el nombre de cada persona y elige su estado. El estado se mantiene hasta que lo cambies.
              </Text>
            </View>

            {personalSoloLocal && (
              <Panel>
                <Vacio texto="Falta aplicar la migración «personal» en Supabase: por ahora la lista se guarda solo en este dispositivo." />
              </Panel>
            )}

            {cargando ? (
              <Vacio texto="Cargando…" />
            ) : (
              <View style={{ gap: angosto ? 12 : 8 }}>
                {filas.map((f, i) => (
                  <Fila
                    key={f.id}
                    n={i + 1}
                    persona={f}
                    angosto={angosto}
                    opciones={opciones}
                    onNombre={(nombre) => cambiar(f.id, { nombre })}
                    onEstado={(estado) => (estado === NUEVO ? setHojaEstados({ fila: f.id }) : cambiar(f.id, { estado }))}
                    onQuitar={() => quitar(f.id)}
                  />
                ))}
                <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3, marginTop: 4 }}>
                  {filas.length} de {MAX_PERSONAS} filas{lleno ? ' · Máximo 50 personas' : ' · usa «+» para agregar más'}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Botón flotante «+» para agregar filas */}
        <View style={{ position: 'absolute', right: angosto ? 16 : 32, bottom: 96 }}>
          <Btn
            variant="primary"
            accessibilityLabel={lleno ? 'Máximo 50 personas' : 'Agregar persona'}
            disabled={lleno}
            onPress={agregar}
            style={{ width: 60, height: 60, minHeight: 60, paddingHorizontal: 0, borderRadius: 30, opacity: lleno ? 0.4 : 1 }}
          >
            <Text style={{ fontFamily: F.display, fontSize: 30, lineHeight: 32, color: C.bg }}>+</Text>
          </Btn>
        </View>

        {/* Barra fija: resumen + Guardar */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}>
          <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: padX, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.displaySemi, fontSize: 15, color: C.t1 }}>
                {conNombre.length} persona{conNombre.length === 1 ? '' : 's'}
              </Text>
              <Text numberOfLines={2} style={{ fontFamily: F.body, fontSize: 12, color: aviso ? C.accent : C.t3 }}>
                {aviso || (resumen.length ? resumen.join(' · ') : 'Sin nombres todavía')}
              </Text>
            </View>
            <Btn variant="primary" label="Guardar" disabled={!cambios} onPress={guardar} style={{ opacity: cambios ? 1 : 0.45 }} />
          </View>
        </View>
      </SafeAreaView>

      <Hoja visible={!!hojaEstados} onClose={() => setHojaEstados(null)} titulo={hojaEstados?.fila ? 'Nuevo estado' : 'Estados del personal'}>
        {!hojaEstados?.fila && (
          <View style={{ gap: 6, marginBottom: 16 }}>
            {todosEstados.map((e) => (
              <View key={e} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 }}>
                <Text style={{ flex: 1, fontFamily: F.bodyMed, fontSize: 14, color: C.t1 }}>{e}</Text>
                {esEstadoBase(e) ? (
                  <Text style={{ fontFamily: F.body, fontSize: 11, color: C.t3 }}>de fábrica</Text>
                ) : enUso(e) ? (
                  <Text style={{ fontFamily: F.body, fontSize: 11, color: C.t3 }}>en uso</Text>
                ) : (
                  <Btn variant="icon" small label="✕" accessibilityLabel={`Borrar estado ${e}`} onPress={() => borrarEstado(e)} />
                )}
              </View>
            ))}
          </View>
        )}
        <View style={{ gap: 8 }}>
          <Entrada value={nuevoEstado} onChangeText={setNuevoEstado} placeholder="Ej.: CAPACITACIÓN" accessibilityLabel="Nombre del nuevo estado" autoCapitalize="characters" onSubmitEditing={crearEstado} autoFocus={!!hojaEstados?.fila} />
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Btn small label={hojaEstados?.fila ? 'Cancelar' : 'Cerrar'} onPress={() => setHojaEstados(null)} />
            <Btn small variant="primary" label="Agregar estado" disabled={!normalizarEstado(nuevoEstado)} onPress={crearEstado} />
          </View>
          <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.t3 }}>Los estados nuevos se guardan en mayúsculas al oprimir «Guardar».</Text>
        </View>
      </Hoja>

      <Hoja visible={salir} onClose={() => setSalir(false)} titulo="¿Salir sin guardar?">
        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2, marginBottom: 16 }}>Hay cambios en el personal que no se han guardado. Si sales, se pierden.</Text>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          <Btn small label="Seguir editando" onPress={() => setSalir(false)} />
          <Btn small variant="primary" label="Salir sin guardar" onPress={() => { setSalir(false); volver(); }} />
        </View>
      </Hoja>
    </View>
  );
}

interface FilaProps {
  n: number;
  persona: Persona;
  angosto: boolean;
  opciones: Opcion<string>[];
  onNombre: (s: string) => void;
  onEstado: (s: string) => void;
  onQuitar: () => void;
}

// Celular: número + nombre + ✕ arriba y el estado abajo. Escritorio: todo en una línea.
function Fila({ n, persona, angosto, opciones, onNombre, onEstado, onQuitar }: FilaProps) {
  const numero = (
    <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.displaySemi, fontSize: 13, color: C.t2 }}>{n}</Text>
    </View>
  );
  const nombre = <Entrada value={persona.nombre} onChangeText={onNombre} placeholder={`Persona ${n}`} accessibilityLabel={`Nombre ${n}`} style={{ flex: 1 }} />;
  const estado = <Select etiqueta={`Estado ${n}`} valor={persona.estado} opciones={opciones} onChange={onEstado} />;
  const quitar = <Btn variant="icon" label="✕" accessibilityLabel={`Quitar fila ${n}`} onPress={onQuitar} />;
  if (angosto)
    return (
      <View style={{ gap: 8, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {numero}
          {nombre}
          {quitar}
        </View>
        {estado}
      </View>
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {numero}
      {nombre}
      <View style={{ width: 220 }}>{estado}</View>
      {quitar}
    </View>
  );
}
