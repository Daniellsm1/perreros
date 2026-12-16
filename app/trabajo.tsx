import { useEffect, useState } from 'react';
import { Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { RuedaCristal } from '@/components/RuedaCristal';
import { Btn } from '@/components/ui/Btn';
import { useColumna } from '@/components/ui/FormPantalla';
import { Hoja } from '@/components/ui/Hoja';
import { Etiqueta, Panel, Vacio } from '@/components/ui/Panel';
import { C, F } from '@/constants/theme';
import { ESTADO_SORTEO, TAMANOS, esOrdenAnterior, sortearGrupos, tamanosDe, type OrdenTrabajo, type Tamano } from '@/data/trabajo';
import { activarAvisos, desactivarAvisos, estadoAvisos, type EstadoAvisos } from '@/lib/avisos';
import { hoyIso, larga } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';
import { sb } from '@/lib/supabase';

// Orden de trabajo del día. El administrador elige el tamaño de grupo en la rueda y sortea al personal
// DISPONIBLE; el orden queda fijo (solo él puede borrarlo). Luego llama a los grupos uno a uno («Llamar grupo N»):
// cada llamado envía un aviso a los dispositivos y todos ven resaltado el grupo en turno.
// Los demás roles ven únicamente el orden de hoy.
export default function Trabajo() {
  const { width } = useWindowDimensions();
  const angosto = width < 720;
  const padX = angosto ? 16 : 32;
  const { rol, usuario } = useRol();
  const { personal, recargarPersonal, perro, esDiaLaboral, ordenDe, guardarOrden, borrarOrden, recargarOrden, llamarGrupo, ordenSoloLocal, cargando } = useStore();
  const esAdmin = rol === 'admin';
  const hoy = hoyIso();
  const laboral = esDiaLaboral(hoy);
  const guardado = ordenDe(hoy);
  // Un orden de la versión anterior (con caninos) no se muestra: el admin lo borra y sortea de nuevo.
  const anterior = !!guardado && esOrdenAnterior(guardado, (id) => !!perro(id));
  const orden = anterior ? undefined : guardado;
  const [tamano, setTamano] = useState<Tamano>(3);
  const [borrar, setBorrar] = useState(false);
  const [llamando, setLlamando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje: string } | null>(null);

  // Al entrar se vuelve a leer el orden de hoy (otro administrador pudo generarlo) y, para el admin, el personal.
  useEffect(() => {
    recargarOrden();
    if (esAdmin) recargarPersonal();
  }, [recargarOrden, recargarPersonal, esAdmin]);

  // El grupo en turno se actualiza solo: cambios en la base (Realtime), aviso recibido y al volver a la app.
  useEffect(() => {
    const c = sb();
    const canal = c?.channel('orden-trabajo').on('postgres_changes', { event: '*', schema: 'public', table: 'orden_trabajo' }, () => recargarOrden()).subscribe();
    if (Platform.OS !== 'web' || typeof document === 'undefined') return () => void (canal && c?.removeChannel(canal));
    const alVolver = () => document.visibilityState === 'visible' && recargarOrden();
    const alAviso = () => recargarOrden();
    document.addEventListener('visibilitychange', alVolver);
    navigator.serviceWorker?.addEventListener('message', alAviso);
    return () => {
      if (canal) c?.removeChannel(canal);
      document.removeEventListener('visibilitychange', alVolver);
      navigator.serviceWorker?.removeEventListener('message', alAviso);
    };
  }, [recargarOrden]);

  const disponibles = personal.filter((p) => p.estado === ESTADO_SORTEO);
  const vista = tamanosDe(disponibles.length, tamano);

  const sortear = () => {
    if (!disponibles.length) return;
    const nuevo: OrdenTrabajo = {
      fecha: hoy,
      tamano,
      grupos: sortearGrupos(disponibles.map((p) => p.nombre), tamano),
      creadoPor: usuario?.nombre || 'Administrador',
      creadoEn: new Date().toISOString(),
    };
    guardarOrden(nuevo);
  };

  const llamar = async () => {
    setLlamando(true);
    setResultado(null);
    setResultado(await llamarGrupo(hoy));
    setLlamando(false);
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const plural = (n: number, s: string, p = `${s}s`) => `${n} ${n === 1 ? s : p}`;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView>
          <View style={{ width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: padX, paddingTop: angosto ? 16 : 24, paddingBottom: 64, gap: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Btn small label="← Volver" onPress={volver} />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2, color: C.t3 }}>ORDEN DE TRABAJO</Text>
              <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: angosto ? 34 : 44, lineHeight: angosto ? 38 : 48, color: C.t1 }}>Trabajo</Text>
            </View>

            {/* Fecha de hoy, encima de la rueda */}
            <View style={{ alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.45)', backgroundColor: C.accentSoft }}>
              <Text testID="trabajo-fecha" style={{ fontFamily: F.displaySemi, fontSize: angosto ? 18 : 22, color: C.accent }}>{larga(hoy)}</Text>
            </View>

            <Avisos />

            {esAdmin && ordenSoloLocal && (
              <Panel>
                <Vacio texto="Falta aplicar la migración «orden_trabajo» en Supabase: por ahora el orden se guarda solo en este dispositivo y los demás usuarios no lo ven." />
              </Panel>
            )}

            {cargando ? (
              <Vacio texto="Cargando…" />
            ) : !laboral ? (
              <Panel titulo="Día de descanso">
                <Vacio texto="La semana de trabajo es de lunes a jueves. Hoy no hay orden de trabajo." />
              </Panel>
            ) : anterior && esAdmin ? (
              <Panel titulo="Orden de la versión anterior">
                <Vacio texto="El orden de hoy se sorteó con caninos. Bórralo para sortear con el personal." />
                <Btn small label="Borrar orden del día" onPress={() => setBorrar(true)} style={{ alignSelf: 'flex-start' }} />
              </Panel>
            ) : orden ? (
              <>
                <Llamado orden={orden} esAdmin={esAdmin} llamando={llamando} resultado={resultado} onLlamar={llamar} onBorrar={() => setBorrar(true)} />
                <Listado orden={orden} />
              </>
            ) : esAdmin ? (
              <Panel titulo="Armar los grupos de hoy">
                <View style={{ flexDirection: angosto ? 'column' : 'row', alignItems: 'center', gap: angosto ? 20 : 40, paddingVertical: 8 }}>
                  <RuedaCristal valores={TAMANOS} valor={tamano} onCambio={(v) => setTamano(v as Tamano)} deshabilitada={!disponibles.length} etiqueta={(v) => (v === 1 ? 'Uno por uno' : `Grupos de ${v}`)} />
                  <View style={{ flex: angosto ? undefined : 1, gap: 12, alignSelf: 'stretch', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: F.display, fontSize: 24, color: C.t1 }}>{tamano === 1 ? 'Uno por uno' : `Grupos de ${tamano}`}</Text>
                    {disponibles.length ? (
                      <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
                        {plural(disponibles.length, 'persona disponible', 'personas disponibles')} hoy → {plural(vista.length, 'grupo')} ({vista.join(' · ')}).
                      </Text>
                    ) : (
                      <View style={{ gap: 10, alignItems: 'flex-start' }}>
                        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>No hay personal disponible. Marca personas como DISPONIBLE en «Personal».</Text>
                        <Btn small label="Ir a Personal" onPress={() => router.push('/personal')} />
                      </View>
                    )}
                    <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.t3 }}>
                      Entra el personal con estado DISPONIBLE. El orden se sortea al azar y queda fijo para todo el día; solo el administrador puede borrarlo.
                    </Text>
                    <Btn variant="primary" label="Sortear" disabled={!disponibles.length} onPress={sortear} style={{ alignSelf: angosto ? 'stretch' : 'flex-start', opacity: disponibles.length ? 1 : 0.45 }} />
                  </View>
                </View>
              </Panel>
            ) : (
              <Panel>
                <Text style={{ fontFamily: F.display, fontSize: 20, color: C.t1 }}>Aún no hay orden de trabajo para hoy</Text>
                <Vacio texto="Cuando el administrador lo genere, aquí verás los grupos y el turno de cada persona." />
              </Panel>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
      <Hoja visible={borrar} onClose={() => setBorrar(false)} titulo="¿Borrar el orden del día?">
        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2, marginBottom: 16 }}>Se borrará el orden de trabajo de hoy para todos. Después podrás sortear uno nuevo.</Text>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          <Btn small label="Cancelar" onPress={() => setBorrar(false)} />
          <Btn small variant="primary" label="Borrar orden" onPress={() => { setBorrar(false); borrarOrden(hoy); }} />
        </View>
      </Hoja>
    </View>
  );
}

function Listado({ orden }: { orden: OrdenTrabajo }) {
  const reduce = useReducedMotion();
  const columna = useColumna();
  const hora = new Date(orden.creadoEn).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  const grupos = orden.grupos.filter((g) => g.length);
  const llamado = orden.grupoLlamado ?? 0;
  let turno = 0; // turno general, seguido entre grupos
  return (
    <View style={{ gap: 16 }}>
      <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
        {orden.tamano === 1 ? 'Uno por uno' : `Grupos de ${orden.tamano}`} · {grupos.length} grupo{grupos.length === 1 ? '' : 's'}
        {orden.creadoPor ? ` · sorteado por ${orden.creadoPor}` : ''} a las {hora}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {grupos.map((g, gi) => (
          <Animated.View key={gi} entering={reduce ? undefined : FadeInUp.duration(420).delay(gi * 70)} style={{ width: columna }}>
            <Panel
              titulo={`Grupo ${gi + 1}`}
              extra={
                gi + 1 === llamado ? (
                  <Etiqueta texto="En turno" color={C.accent} />
                ) : gi + 1 < llamado ? (
                  <Etiqueta texto="Ya pasó" />
                ) : (
                  <Etiqueta texto={`${g.length} persona${g.length > 1 ? 's' : ''}`} />
                )
              }
              style={gi + 1 === llamado ? { borderColor: C.accent, backgroundColor: C.card2 } : gi + 1 < llamado ? { opacity: 0.55 } : undefined}
            >
              <View style={{ gap: 12 }}>
                {g.map((nombre, i) => {
                  turno++;
                  return (
                    <View key={`${nombre}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontFamily: F.displaySemi, fontSize: 13, color: C.t2 }}>{turno}</Text>
                      </View>
                      <Text style={{ flex: 1, fontFamily: F.displaySemi, fontSize: 17, color: C.t1 }}>{nombre}</Text>
                    </View>
                  );
                })}
              </View>
            </Panel>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/** Estado del llamado de grupos; el admin llama al siguiente (envía el aviso) o borra el orden. */
function Llamado({ orden, esAdmin, llamando, resultado, onLlamar, onBorrar }: { orden: OrdenTrabajo; esAdmin: boolean; llamando: boolean; resultado: { ok: boolean; mensaje: string } | null; onLlamar: () => void; onBorrar: () => void }) {
  const total = orden.grupos.filter((g) => g.length).length;
  const llamado = orden.grupoLlamado ?? 0;
  const hora = orden.llamadoEn ? new Date(orden.llamadoEn).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : '';
  const fin = llamado >= total;
  const estado = llamado === 0 ? 'Ningún grupo llamado todavía.' : `En turno: Grupo ${llamado} de ${total}${hora ? ` · llamado a las ${hora}` : ''}${fin ? ' · último grupo' : ''}.`;
  return (
    <Panel titulo="Llamado de grupos">
      <Text style={{ fontFamily: F.displaySemi, fontSize: 18, color: llamado ? C.accent : C.t1 }}>{estado}</Text>
      {esAdmin && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Btn
            variant="primary"
            label={fin ? 'Todos los grupos llamados' : llamando ? 'Enviando aviso…' : `Llamar grupo ${llamado + 1}`}
            disabled={fin || llamando}
            onPress={onLlamar}
            style={{ opacity: fin || llamando ? 0.45 : 1 }}
          />
          <Btn label="Borrar orden del día" onPress={onBorrar} />
        </View>
      )}
      {esAdmin && resultado ? <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: resultado.ok ? C.t2 : C.danger }}>{resultado.mensaje}</Text> : null}
      {esAdmin && !resultado && !fin ? <Vacio texto="Cada llamado envía «Grupo N: es su turno» con los nombres a todos los dispositivos que activaron los avisos." /> : null}
    </Panel>
  );
}

/** Activar / desactivar los avisos en este dispositivo (todos los roles). */
function Avisos() {
  const [estado, setEstado] = useState<EstadoAvisos | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    estadoAvisos().then(setEstado).catch(() => setEstado('no-compatible'));
  }, []);
  if (!estado || estado === 'no-disponible') return null;
  const cambiar = async (activar: boolean) => {
    setOcupado(true);
    setError('');
    try {
      setEstado(await (activar ? activarAvisos() : desactivarAvisos()));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron activar los avisos.');
    }
    setOcupado(false);
  };
  const texto: Record<Exclude<EstadoAvisos, 'no-disponible'>, string> = {
    activo: 'Avisos activados en este dispositivo: te llegará «Grupo N: es su turno».',
    inactivo: 'Activa los avisos para recibir «Grupo N: es su turno» aunque la app esté cerrada.',
    bloqueado: 'Los avisos están bloqueados. Permite las notificaciones de esta app en los ajustes del navegador o del teléfono.',
    'instalar-ios': 'En iPhone los avisos solo llegan con la app instalada: en Safari toca Compartir → «Agregar a inicio» y ábrela desde el ícono K-9.',
    'no-compatible': 'Este navegador no admite avisos. Usa Chrome, Edge, Firefox o la app instalada.',
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: estado === 'activo' ? 'rgba(245,158,11,0.45)' : C.line, backgroundColor: C.card }}>
      <Text style={{ flex: 1, minWidth: 220, fontFamily: F.body, fontSize: 13, lineHeight: 19, color: estado === 'activo' ? C.t1 : C.t2 }}>{error || texto[estado]}</Text>
      {estado === 'inactivo' && <Btn small variant="primary" label={ocupado ? 'Activando…' : 'Activar avisos'} disabled={ocupado} onPress={() => cambiar(true)} />}
      {estado === 'activo' && <Btn small label={ocupado ? 'Desactivando…' : 'Desactivar'} disabled={ocupado} onPress={() => cambiar(false)} />}
    </View>
  );
}
