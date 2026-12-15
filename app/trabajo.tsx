import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { Claw, Paw } from '@/components/icons';
import { RuedaCristal } from '@/components/RuedaCristal';
import { Btn } from '@/components/ui/Btn';
import { useColumna } from '@/components/ui/FormPantalla';
import { Hoja } from '@/components/ui/Hoja';
import { Etiqueta, Panel, Vacio } from '@/components/ui/Panel';
import { C, F } from '@/constants/theme';
import { BLOQUES_TODOS, TAMANOS, enBloques, nombreBloques, sortearGrupos, type OrdenTrabajo, type Tamano } from '@/data/trabajo';
import type { BloqueId, Perro } from '@/data/types';
import { hoyIso, larga } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

// Orden de trabajo del día. El administrador elige uno o varios bloques y el tamaño de grupo en la rueda y sortea;
// el orden queda fijo (solo él puede borrarlo). Los demás roles ven únicamente el orden de hoy.
export default function Trabajo() {
  const { width } = useWindowDimensions();
  const angosto = width < 720;
  const padX = angosto ? 16 : 32;
  const { rol, usuario } = useRol();
  const { perros, perro: buscar, estadoDia, esDiaLaboral, ordenDe, guardarOrden, borrarOrden, recargarOrden, ordenSoloLocal, cargando } = useStore();
  const esAdmin = rol === 'admin';
  const hoy = hoyIso();
  const laboral = esDiaLaboral(hoy);
  const orden = ordenDe(hoy);
  const [bloques, setBloques] = useState<BloqueId[]>(['A']);
  const todos = bloques.length === BLOQUES_TODOS.length;
  // Cada bloque se marca o desmarca; siempre queda al menos uno. «Todos» marca los tres (o vuelve solo a A).
  const alternar = (b: BloqueId) =>
    setBloques((l) => (l.includes(b) ? (l.length > 1 ? l.filter((x) => x !== b) : l) : BLOQUES_TODOS.filter((x) => x === b || l.includes(x))));
  const [tamano, setTamano] = useState<Tamano>(3);
  const [borrar, setBorrar] = useState(false);

  // Al entrar se vuelve a leer el orden de hoy (otro administrador pudo generarlo mientras tanto).
  useEffect(() => {
    recargarOrden();
  }, [recargarOrden]);

  // Disponibles hoy: estado «Disponible» y en el calendario de hoy sin Descanso, Veterinaria, Servicio ni Comisión.
  const disponibles = useMemo(
    () => perros.filter((p) => p.estado === 'disponible' && estadoDia(p, hoy) === 'trabaja' && enBloques(p, bloques)),
    [perros, estadoDia, hoy, bloques]
  );
  const tamanosVista = disponibles.length ? sortearTamanos(disponibles.length, tamano) : [];

  const sortear = () => {
    if (!disponibles.length) return;
    const nuevo: OrdenTrabajo = {
      fecha: hoy,
      bloques,
      tamano,
      grupos: sortearGrupos(disponibles.map((p) => p.id), tamano),
      creadoPor: usuario?.nombre || 'Administrador',
      creadoEn: new Date().toISOString(),
    };
    guardarOrden(nuevo);
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView>
          <View style={{ width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: padX, paddingTop: angosto ? 16 : 24, paddingBottom: 64, gap: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Btn small label="← Volver" onPress={volver} />
              {esAdmin && orden && <Btn small label="Borrar orden del día" onPress={() => setBorrar(true)} />}
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2, color: C.t3 }}>ORDEN DE TRABAJO</Text>
              <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: angosto ? 34 : 44, lineHeight: angosto ? 38 : 48, color: C.t1 }}>Trabajo</Text>
            </View>

            {/* Fecha de hoy, encima de la rueda */}
            <View style={{ alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.45)', backgroundColor: C.accentSoft }}>
              <Text testID="trabajo-fecha" style={{ fontFamily: F.displaySemi, fontSize: angosto ? 18 : 22, color: C.accent }}>{larga(hoy)}</Text>
            </View>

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
            ) : orden ? (
              <Listado orden={orden} buscar={buscar} />
            ) : esAdmin ? (
              <Panel titulo="Armar los grupos de hoy">
                <View style={{ gap: 8 }}>
                  <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>Marca uno o varios bloques</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {BLOQUES_TODOS.map((b) => (
                      <Btn key={b} small active={bloques.includes(b)} label={`${bloques.includes(b) ? '✓ ' : ''}Bloque ${b}`} accessibilityRole="checkbox" accessibilityState={{ checked: bloques.includes(b) }} accessibilityLabel={`Bloque ${b}`} onPress={() => alternar(b)} />
                    ))}
                    <Btn small active={todos} label={`${todos ? '✓ ' : ''}Todos`} accessibilityRole="checkbox" accessibilityState={{ checked: todos }} accessibilityLabel="Todos los bloques" onPress={() => setBloques(todos ? ['A'] : [...BLOQUES_TODOS])} />
                  </View>
                </View>
                <View style={{ flexDirection: angosto ? 'column' : 'row', alignItems: 'center', gap: angosto ? 20 : 40, paddingVertical: 8 }}>
                  <RuedaCristal valores={TAMANOS} valor={tamano} onCambio={(v) => setTamano(v as Tamano)} deshabilitada={!disponibles.length} etiqueta={(v) => (v === 1 ? 'Uno por uno' : `Grupos de ${v}`)} />
                  <View style={{ flex: angosto ? undefined : 1, gap: 12, alignSelf: 'stretch', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: F.display, fontSize: 24, color: C.t1 }}>{tamano === 1 ? 'Uno por uno' : `Grupos de ${tamano}`}</Text>
                    <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
                      {disponibles.length
                        ? `${nombreBloques(bloques)}: ${disponibles.length} canino${disponibles.length > 1 ? 's' : ''} disponible${disponibles.length > 1 ? 's' : ''} hoy → ${tamanosVista.length} grupo${tamanosVista.length > 1 ? 's' : ''} (${tamanosVista.join(' · ')}).`
                        : `No hay caninos disponibles hoy en ${bloques.length > 1 ? 'estos bloques' : 'este bloque'}.`}
                    </Text>
                    <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.t3 }}>
                      El orden se sortea al azar y queda fijo para todo el día. Solo el administrador puede borrarlo.
                    </Text>
                    <Btn variant="primary" label="Sortear" disabled={!disponibles.length} onPress={sortear} style={{ alignSelf: angosto ? 'stretch' : 'flex-start', opacity: disponibles.length ? 1 : 0.45 }} />
                  </View>
                </View>
              </Panel>
            ) : (
              <Panel>
                <Text style={{ fontFamily: F.display, fontSize: 20, color: C.t1 }}>Aún no hay orden de trabajo para hoy</Text>
                <Vacio texto="Cuando el administrador lo genere, aquí verás los grupos y el orden en que se entrena cada canino." />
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

/** Tamaños resultantes sin sortear (para la vista previa): 10 en grupos de 3 → 3 · 3 · 3 · 1. */
function sortearTamanos(n: number, t: number) {
  const out: number[] = [];
  for (let i = 0; i < n; i += t) out.push(Math.min(t, n - i));
  return out;
}

function Listado({ orden, buscar }: { orden: OrdenTrabajo; buscar: (id: string) => Perro | undefined }) {
  const reduce = useReducedMotion();
  const columna = useColumna();
  const hora = new Date(orden.creadoEn).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  // Un canino dado de baja después del sorteo desaparece del listado.
  const grupos = orden.grupos.map((g) => g.map(buscar).filter((p): p is Perro => !!p)).filter((g) => g.length);
  let n = 0;
  return (
    <View style={{ gap: 16 }}>
      <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
        {nombreBloques(orden.bloques)} · {orden.tamano === 1 ? 'uno por uno' : `grupos de ${orden.tamano}`} · {grupos.length} grupo{grupos.length === 1 ? '' : 's'}
        {orden.creadoPor ? ` · sorteado por ${orden.creadoPor}` : ''} a las {hora}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {grupos.map((g, gi) => (
          <Animated.View key={gi} entering={reduce ? undefined : FadeInUp.duration(420).delay(gi * 70)} style={{ width: columna }}>
            <Panel titulo={`Grupo ${gi + 1}`} extra={<Etiqueta texto={`${g.length} canino${g.length > 1 ? 's' : ''}`} />}>
              <View style={{ gap: 12 }}>
                {g.map((p) => {
                  n++;
                  return (
                    <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontFamily: F.displaySemi, fontSize: 13, color: C.t2 }}>{n}</Text>
                      </View>
                      {p.especialidad === 'ataque' ? <Claw size={22} opacity={0.8} /> : <Paw size={22} opacity={0.8} />}
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: F.displaySemi, fontSize: 17, color: C.t1 }}>{p.nombre}</Text>
                        <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
                          Canil {p.canilId}
                          {p.guia ? ` · Guía ${p.guia}` : ''}
                        </Text>
                      </View>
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
