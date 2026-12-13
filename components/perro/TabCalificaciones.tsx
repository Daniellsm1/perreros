import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Barra, Etiqueta, Panel, Vacio } from '@/components/ui/Panel';
import { C, F } from '@/constants/theme';
import { NIVELES, RESULTADOS_EXP, deteccionPorExplosivo, esApto, fortalezasYDebilidades, fortalezasYDebilidadesTotal, plantillaPorId, puntos, totalDe, type Evaluacion } from '@/data/plantillas';
import type { Perro } from '@/data/types';
import { DIAS, corta, hoyIso, lunesDe, rango, sumarDias } from '@/lib/fechas';
import { LineaEvolucion, Radar, SemanaTrabajo } from '@/components/Graficas';
import { ejesRadar } from '@/lib/graficas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

export function TabCalificaciones({ perro, columnas }: { perro: Perro; columnas: number }) {
  const { evaluacionesDe } = useStore();
  const { puedeEditar } = useRol();
  const nueva = puedeEditar ? <Btn variant="primary" small label="+ Nueva calificación" onPress={() => router.push(`/evaluar/${perro.id}`)} /> : null;
  const evs = evaluacionesDe(perro.id);
  const resumen = fortalezasYDebilidades(evs);
  const total = fortalezasYDebilidadesTotal(evs); // criterios + explosivos
  const fortalezas = total.filter((r) => r.tipo === 'fortaleza');
  const debilidades = total.filter((r) => r.tipo === 'debilidad');
  const deteccion = perro.especialidad === 'busqueda' ? deteccionPorExplosivo(evs) : [];
  const ancho = columnas > 1 ? '48.9%' : '100%';
  const radarData = ejesRadar(evs);
  const minimo = plantillaPorId(evs[evs.length - 1]?.plantillaId ?? '')?.minimo ?? 85;

  if (!evs.length)
    return (
      <View style={{ gap: 16 }}>
        <Panel titulo="Calificaciones" extra={nueva}><Vacio texto="Este canino aún no tiene calificaciones." /></Panel>
        <PanelSemana perro={perro} />
      </View>
    );

  return (
    <View style={{ gap: 16 }}>
      {nueva && <View style={{ alignItems: 'flex-start' }}>{nueva}</View>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        <Panel titulo="Fortalezas" style={{ width: ancho }} extra={<Etiqueta texto="≥ 85 %" color={C.accent} />}>
          {fortalezas.length ? fortalezas.map((r) => <FilaCriterio key={r.criterio} nombre={r.criterio} pct={r.pct} color={C.accent} />) : <Vacio texto="Ningún criterio alcanza el 85 % todavía." />}
        </Panel>
        <Panel titulo="Debilidades" style={{ width: ancho }} extra={<Etiqueta texto="< 70 %" color={C.danger} />}>
          {debilidades.length ? debilidades.map((r) => <FilaCriterio key={r.criterio} nombre={r.criterio} pct={r.pct} color={C.danger} />) : <Vacio texto="Sin debilidades: todos los criterios están sobre el 70 %." />}
        </Panel>
      </View>

      <Panel titulo="Promedio por criterio" extra={<Etiqueta texto={`${evs.length} fichas`} />}>
        {resumen.map((r) => (
          <FilaCriterio key={r.criterio} nombre={r.criterio} pct={r.pct} color={r.tipo === 'debilidad' ? C.danger : r.tipo === 'fortaleza' ? C.accent : C.t2} />
        ))}
      </Panel>

      {deteccion.length > 0 && (
        <Panel titulo="Detección por explosivo" extra={<Etiqueta texto="Encontró 100 · parcial 50 · no 0" />}>
          {deteccion.map((d) => (
            <FilaCriterio key={d.explosivo} nombre={`${d.explosivo} · ${d.veces} ${d.veces === 1 ? 'vez' : 'veces'}`} pct={d.pct} color={d.tipo === 'debilidad' ? C.danger : d.tipo === 'fortaleza' ? C.accent : C.t2} />
          ))}
        </Panel>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {radarData && (
          <Panel titulo="Radar por criterio" style={{ width: ancho }} extra={<Etiqueta texto={radarData.plantilla.split(' · ')[0]} />}>
            <Radar ejes={radarData.ejes} />
          </Panel>
        )}
        <Panel titulo="Evolución semanal" style={{ width: radarData ? ancho : '100%' }} extra={<Etiqueta texto={`Apto ≥ ${minimo}`} color={C.accent} />}>
          <LineaEvolucion evs={evs} />
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
            <Text style={{ color: C.accent }}>●</Text> Apto · <Text style={{ color: C.danger }}>●</Text> Refuerzo · escala 40–100 · línea punteada: mínimo apto
          </Text>
        </Panel>
      </View>

      <PanelSemana perro={perro} />

      <Panel titulo="Fichas de calificación">
        <View style={{ gap: 8 }}>
          {[...evs].reverse().map((ev) => <FichaEvaluacion key={ev.id} ev={ev} editable={puedeEditar} />)}
        </View>
      </Panel>
    </View>
  );
}

// Semana de trabajo (lun–jue con su estado, vie–dom descanso) con las horas olfativas de la bitácora.
function PanelSemana({ perro }: { perro: Perro }) {
  const { estadoDia, esDiaLaboral, bitacoraDe } = useStore();
  const [lunes, setLunes] = useState(lunesDe(hoyIso()));
  const registros = new Map(bitacoraDe(perro.id).map((e) => [e.fecha, e]));
  const dias = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i);
    return { fecha, etiqueta: DIAS[i], estado: estadoDia(perro, fecha), laboral: esDiaLaboral(fecha), horas: registros.get(fecha)?.horasOlfativo };
  });
  const trabajados = dias.filter((d) => d.laboral && d.estado === 'trabaja').length;
  const esActual = lunes === lunesDe(hoyIso());
  return (
    <Panel titulo={esActual ? 'Semana actual' : 'Semana de trabajo'} extra={<Etiqueta texto={`${trabajados}/4 días trabajados`} color={trabajados ? C.accent : C.t3} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Btn small variant="icon" label="‹" accessibilityLabel="Semana anterior" onPress={() => setLunes(sumarDias(lunes, -7))} />
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: F.bodySemi, fontSize: 13, color: C.t2 }}>{rango(lunes, sumarDias(lunes, 6))}</Text>
        <Btn small variant="icon" label="›" accessibilityLabel="Semana siguiente" onPress={() => setLunes(sumarDias(lunes, 7))} />
      </View>
      <SemanaTrabajo dias={dias} />
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
        Altura = horas de trabajo olfativo registradas en la bitácora · «s/bit.» = día de trabajo sin bitácora · viernes a domingo descanso fijo
      </Text>
    </Panel>
  );
}

function FilaCriterio({ nombre, pct, color }: { nombre: string; pct: number; color: string }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ flexShrink: 1, fontFamily: F.body, fontSize: 14, color: C.t1 }}>{nombre}</Text>
        <Text style={{ fontFamily: F.bodySemi, fontSize: 14, color }}>{pct} %</Text>
      </View>
      <Barra pct={pct} color={color} />
    </View>
  );
}

function FichaEvaluacion({ ev, editable }: { ev: Evaluacion; editable: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const pl = plantillaPorId(ev.plantillaId);
  const apto = esApto(ev);
  return (
    <View style={{ borderWidth: 1, borderColor: abierta ? 'rgba(245,158,11,0.45)' : C.line, borderRadius: 12, overflow: 'hidden' }}>
      <Pressable
        onPress={() => setAbierta(!abierta)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        style={(s) => {
          const { pressed, hovered } = s as { pressed: boolean; hovered?: boolean };
          return { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 56, backgroundColor: pressed ? C.accentSoft : hovered ? C.card2 : C.card };
        }}
      >
        <Text style={{ fontFamily: F.display, fontSize: 22, color: C.t1, width: 48 }}>{totalDe(ev)}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.bodySemi, fontSize: 14, color: C.t1 }}>Semana {ev.semana}</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>{corta(ev.fecha, true)} · {ev.evaluador}</Text>
        </View>
        <Etiqueta texto={apto ? 'Apto' : 'Refuerzo'} color={apto ? C.accent : C.danger} />
        <Text style={{ fontFamily: F.bodySemi, fontSize: 14, color: C.t3 }}>{abierta ? '▴' : '▾'}</Text>
      </Pressable>
      {abierta && pl && (
        <View style={{ padding: 14, paddingTop: 4, gap: 12, backgroundColor: C.card }}>
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>{pl.nombre} · mínimo {pl.minimo} pts</Text>
          {pl.criterios.map((c) => {
            const nivel = ev.items.find((i) => i.criterioId === c.id)?.nivel ?? 'no_ejecuta';
            return (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13, color: C.t2 }}>{c.nombre}</Text>
                <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.t3 }}>{NIVELES.find((n) => n.id === nivel)?.label}</Text>
                <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: C.t1, width: 56, textAlign: 'right' }}>{puntos(c.max, nivel)}/{c.max}</Text>
              </View>
            );
          })}
          {ev.sustancias?.length ? (
            <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.t3 }}>
              Explosivos: {ev.sustancias.map((x) => `${x.explosivo} (${RESULTADOS_EXP.find((r) => r.id === x.resultado)?.label.toLowerCase()})`).join(' · ')}
            </Text>
          ) : null}
          {ev.falsasAlarmas !== undefined && (
            <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>Falsas alarmas: {ev.falsasAlarmas} · Tiempo de ejecución: {ev.tiempoMin} min</Text>
          )}
          {ev.faltaCritica && <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: C.danger }}>Falta crítica: {ev.faltaCritica}</Text>}
          {ev.ambiente && (ev.ambiente.temperatura || ev.ambiente.humedad || ev.ambiente.viento) ? (
            <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
              Ambiente: {ev.ambiente.temperatura ? `${ev.ambiente.temperatura} °C` : '—'} {ev.ambiente.humedad ? ` · humedad ${ev.ambiente.humedad} %` : ''} · viento {ev.ambiente.viento || '—'}
            </Text>
          ) : null}
          {ev.observaciones ? <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.t2 }}>{ev.observaciones}</Text> : null}
          {editable && (
            <View style={{ alignItems: 'flex-start' }}>
              <Btn small label="Editar" onPress={() => router.push(`/evaluar/${ev.perroId}?ev=${ev.id}`)} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
