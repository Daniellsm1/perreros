import { useMemo, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn } from '@/components/ui/Btn';
import { Entrada } from '@/components/ui/Entrada';
import { Hoja } from '@/components/ui/Hoja';
import { Etiqueta, Panel } from '@/components/ui/Panel';
import { Campo, Select, type Opcion } from '@/components/ui/Select';
import { C, F } from '@/constants/theme';
import { PERROS } from '@/data/mock';
import { PLAN, semanaDelPlan } from '@/data/plan';
import { EXPLOSIVOS, NIVELES, RESULTADOS_EXP, esApto, explosivosDePlan, plantillaPara, puntos, totalDe, type Evaluacion, type NivelId, type ResultadoExp } from '@/data/plantillas';
import { DIAS, corta, rango, sumarDias } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

export function generateStaticParams() {
  return PERROS.map((p) => ({ id: p.id }));
}

const VIENTOS = ['Calmo', 'Leve', 'Moderado', 'Fuerte', 'Ráfagas'];
const NINGUNA = 'ninguna';

export default function Evaluar() {
  const { id, ev: evId } = useLocalSearchParams<{ id: string; ev?: string }>();
  const { perro: buscar, evaluacionesDe, evaluacion, guardarEvaluacion, eliminarEvaluacion } = useStore();
  const { puedeEditar } = useRol();
  const { width } = useWindowDimensions();
  const angosto = width < 720;
  const perro = buscar(id);
  const previa = evId ? evaluacion(evId) : undefined;
  const esp = perro?.especialidad ?? 'busqueda';

  const semanas = useMemo(() => PLAN[esp].filter((s) => s.semana >= 1 && plantillaPara(esp, s.semana)), [esp]);
  const semanaInicial = () => {
    if (previa) return previa.semana;
    const actual = semanaDelPlan(esp);
    if (actual && actual.semana >= 1) return actual.semana;
    const hechas = perro ? evaluacionesDe(perro.id).map((e) => e.semana) : [];
    return Math.min(semanas[semanas.length - 1].semana, (hechas.length ? Math.max(...hechas) : 0) + 1);
  };

  const [semana, setSemana] = useState<number>(semanaInicial);
  const sem = semanas.find((s) => s.semana === semana) ?? semanas[0];
  const plantilla = plantillaPara(esp, semana)!;
  const [fecha, setFecha] = useState<string>(previa?.fecha ?? sumarDias(sem.inicio, 3));
  const [evaluador, setEvaluador] = useState(previa?.evaluador ?? '');
  const [temp, setTemp] = useState(previa?.ambiente?.temperatura ?? '');
  const [humedad, setHumedad] = useState(previa?.ambiente?.humedad ?? '');
  const [viento, setViento] = useState<string | null>(previa?.ambiente?.viento ?? null);
  type FilaExp = { explosivo: string; resultado: ResultadoExp | null };
  const delPlan = (texto?: string): FilaExp[] => explosivosDePlan(texto).map((explosivo) => ({ explosivo, resultado: null }));
  const [sustancias, setSustancias] = useState<FilaExp[]>(() => previa?.sustancias ?? delPlan(sem.sustancias));
  const [niveles, setNiveles] = useState<Record<string, NivelId | null>>(() =>
    Object.fromEntries(plantilla.criterios.map((c) => [c.id, previa?.items.find((i) => i.criterioId === c.id)?.nivel ?? null]))
  );
  const [falta, setFalta] = useState<string>(previa?.faltaCritica ?? NINGUNA);
  const [falsas, setFalsas] = useState<number | null>(previa?.falsasAlarmas ?? null);
  const [tiempo, setTiempo] = useState(previa?.tiempoMin != null ? String(previa.tiempoMin) : '');
  const [obs, setObs] = useState(previa?.observaciones ?? '');
  const [intento, setIntento] = useState(false);
  const [borrar, setBorrar] = useState(false);

  const volver = () => (router.canGoBack() ? router.back() : router.replace(`/perro/${id}?tab=calificaciones`));

  if (!perro || !puedeEditar || (evId && !previa)) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text style={{ fontFamily: F.display, fontSize: 24, color: C.t1, textAlign: 'center' }}>
          {!perro ? 'Canino no encontrado' : !puedeEditar ? 'Solo administradores y veterinarios pueden calificar' : 'Calificación no encontrada'}
        </Text>
        <Btn variant="primary" label="Volver" onPress={volver} />
      </View>
    );
  }

  const cambiarSemana = (n: number) => {
    const nueva = plantillaPara(esp, n)!;
    const s = semanas.find((x) => x.semana === n)!;
    setSemana(n);
    setFecha(sumarDias(s.inicio, 3));
    if (esp === 'busqueda') setSustancias(delPlan(s.sustancias));
    if (nueva.id !== plantilla.id) setNiveles(Object.fromEntries(nueva.criterios.map((c) => [c.id, null])));
  };

  const borrador: Omit<Evaluacion, 'id'> = {
    perroId: perro.id,
    plantillaId: plantilla.id,
    semana,
    fecha,
    evaluador: evaluador.trim(),
    items: plantilla.criterios.map((c) => ({ criterioId: c.id, nivel: niveles[c.id] ?? 'no_ejecuta' })),
    faltaCritica: falta === NINGUNA ? null : falta,
    ambiente: esp === 'busqueda' ? { temperatura: temp.trim(), viento: viento ?? '' } : { temperatura: temp.trim(), humedad: humedad.trim(), viento: viento ?? '' },
    sustancias: esp === 'busqueda' ? sustancias.filter((x) => x.resultado).map((x) => ({ explosivo: x.explosivo, resultado: x.resultado! })) : undefined,
    falsasAlarmas: esp === 'busqueda' ? falsas ?? 0 : undefined,
    tiempoMin: esp === 'busqueda' && tiempo.trim() ? Number(tiempo.replace(',', '.')) || 0 : undefined,
    observaciones: obs.trim(),
  };
  const faltan = plantilla.criterios.filter((c) => !niveles[c.id]).length;
  const total = totalDe({ ...borrador, id: '' });
  const apto = esApto({ ...borrador, id: '' });
  const expPendientes = esp === 'busqueda' ? (sustancias.length ? sustancias.filter((x) => !x.resultado).length : 1) : 0;
  const valido = faltan === 0 && !!borrador.evaluador && expPendientes === 0;

  const guardar = () => {
    setIntento(true);
    if (!valido) return;
    guardarEvaluacion({ ...borrador, id: previa?.id });
    volver();
  };

  const diasSemana: Opcion<string>[] = [0, 1, 2, 3].map((d) => {
    const f = sumarDias(sem.inicio, d);
    return { valor: f, label: `${DIAS[d]} ${corta(f, true)}` };
  });
  if (!diasSemana.some((d) => d.valor === fecha)) diasSemana.push({ valor: fecha, label: corta(fecha, true) });
  const dos = angosto ? '100%' : '48.6%';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center', paddingHorizontal: angosto ? 16 : 32, paddingTop: angosto ? 16 : 24, paddingBottom: 140, gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Btn small label="← Cancelar" onPress={volver} />
              {previa && <Btn small label="Eliminar" onPress={() => setBorrar(true)} />}
            </View>

            <View style={{ gap: 6, paddingVertical: 8 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2, color: C.t3 }}>
                {previa ? 'EDITAR CALIFICACIÓN' : 'NUEVA CALIFICACIÓN'} · {perro.canilId}
              </Text>
              <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: angosto ? 34 : 44, lineHeight: angosto ? 38 : 48, color: C.t1 }}>{perro.nombre}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t2 }}>{plantilla.nombre}</Text>
            </View>

            <Panel titulo="Encabezado">
              <Campo label="Semana del plan">
                <Select
                  etiqueta="Semana del plan"
                  valor={semana}
                  onChange={cambiarSemana}
                  opciones={semanas.map((s) => ({ valor: s.semana, label: `Semana ${s.semana} · ${s.escenario}`, nota: s.examen ? 'Examen' : undefined }))}
                />
              </Campo>
              <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3, marginTop: -8 }}>{sem.etapa} · {rango(sem.inicio, sem.fin)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
                <View style={{ width: dos }}>
                  <Campo label="Fecha (lunes a jueves)">
                    <Select etiqueta="Fecha" valor={fecha} onChange={setFecha} opciones={diasSemana} />
                  </Campo>
                </View>
                <View style={{ width: dos }}>
                  <Campo label="Evaluador / instructor">
                    <Entrada value={evaluador} onChangeText={setEvaluador} placeholder="Ej.: Sgto. Rojas" accessibilityLabel="Evaluador" style={intento && !evaluador.trim() ? { borderColor: C.danger } : undefined} />
                  </Campo>
                </View>
                <View style={{ width: esp === 'busqueda' ? dos : angosto ? '47%' : '31.5%' }}>
                  <Campo label="Temperatura °C">
                    <Entrada value={temp} onChangeText={setTemp} placeholder="24" keyboardType="decimal-pad" accessibilityLabel="Temperatura ambiente" />
                  </Campo>
                </View>
                {esp === 'ataque' && (
                  <View style={{ width: angosto ? '47%' : '31.5%' }}>
                    <Campo label="Humedad %">
                      <Entrada value={humedad} onChangeText={setHumedad} placeholder="60" keyboardType="decimal-pad" accessibilityLabel="Humedad" />
                    </Campo>
                  </View>
                )}
                <View style={{ width: esp === 'busqueda' ? dos : angosto ? '100%' : '31.5%' }}>
                  <Campo label="Viento">
                    <Select etiqueta="Viento" valor={viento} onChange={setViento} opciones={VIENTOS.map((v) => ({ valor: v, label: v }))} />
                  </Campo>
                </View>
              </View>
            </Panel>

            {esp === 'busqueda' && (
              <Panel titulo="Sustancias del día" extra={<Etiqueta texto={`${sustancias.length} explosivo${sustancias.length === 1 ? '' : 's'}`} />}>
                <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.t3 }}>
                  Precargadas del plan: {sem.sustancias ?? '—'}. Marca si el canino encontró cada explosivo; su promedio se refleja en fortalezas (≥ 85 %) o debilidades (&lt; 70 %).
                </Text>
                {sustancias.map((x, i) => (
                  <View key={x.explosivo} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, borderTopWidth: 1, borderColor: C.line }}>
                    <Text style={{ width: angosto ? 84 : 120, fontFamily: F.display, fontSize: 17, color: C.t1 }}>{x.explosivo}</Text>
                    <View style={{ flex: 1 }}>
                      <Select
                        etiqueta={`Resultado ${x.explosivo}`}
                        valor={x.resultado}
                        error={intento && !x.resultado}
                        onChange={(v) => setSustancias(sustancias.map((y, k) => (k === i ? { ...y, resultado: v } : y)))}
                        opciones={RESULTADOS_EXP.map((r) => ({ valor: r.id, label: r.label, nota: `${r.pct} %` }))}
                      />
                    </View>
                    <Btn variant="icon" label="✕" accessibilityLabel={`Quitar ${x.explosivo}`} onPress={() => setSustancias(sustancias.filter((_, k) => k !== i))} />
                  </View>
                ))}
                {sustancias.length < EXPLOSIVOS.length && (
                  <Campo label="Agregar explosivo">
                    <Select
                      etiqueta="Agregar explosivo"
                      valor={null}
                      placeholder="+ Agregar explosivo"
                      vacio="elegir para agregar"
                      error={intento && !sustancias.length}
                      onChange={(v: string) => setSustancias([...sustancias, { explosivo: v, resultado: null }])}
                      opciones={EXPLOSIVOS.filter((e) => !sustancias.some((x) => x.explosivo === e)).map((e) => ({ valor: e, label: e }))}
                    />
                  </Campo>
                )}
              </Panel>
            )}

            <Panel titulo="Criterios" extra={<Etiqueta texto={`Apto ≥ ${plantilla.minimo}`} color={C.accent} />}>
              {plantilla.criterios.map((c, i) => {
                const n = niveles[c.id];
                return (
                  <View key={c.id} style={{ gap: 10, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                      <Text style={{ flex: 1, fontFamily: F.bodySemi, fontSize: 15, color: C.t1 }}>{i + 1}. {c.nombre}</Text>
                      <Text style={{ fontFamily: F.display, fontSize: 18, color: n ? C.accent : C.t3 }}>{n ? puntos(c.max, n) : '–'}<Text style={{ fontSize: 13, color: C.t3 }}>/{c.max}</Text></Text>
                    </View>
                    <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.t3 }}>{c.detalle}</Text>
                    <Select
                      etiqueta={c.nombre}
                      valor={n}
                      error={intento && !n}
                      onChange={(v) => setNiveles({ ...niveles, [c.id]: v })}
                      opciones={NIVELES.map((x) => ({ valor: x.id, label: x.label, nota: `${puntos(c.max, x.id)} pts` }))}
                    />
                    {plantilla.debeSerExcelente === c.id && <Text style={{ fontFamily: F.body, fontSize: 12, color: C.accent }}>Debe calificarse Excelente para ser apto.</Text>}
                  </View>
                );
              })}
            </Panel>

            <Panel titulo="Resultado de la sesión">
              <Campo label="Falta crítica" ayuda="Cualquier falta crítica deja la nota en 0/100 y suspende al binomio.">
                <Select
                  etiqueta="Falta crítica"
                  valor={falta}
                  error={falta !== NINGUNA}
                  onChange={setFalta}
                  opciones={[{ valor: NINGUNA, label: 'Ninguna' }, ...plantilla.faltas.map((f) => ({ valor: f, label: f }))]}
                />
              </Campo>
              {esp === 'busqueda' && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
                  <View style={{ width: dos }}>
                    <Campo label="Falsas alarmas">
                      <Select etiqueta="Falsas alarmas" valor={falsas} onChange={setFalsas} opciones={Array.from({ length: 11 }, (_, k) => ({ valor: k, label: k === 10 ? '10 o más' : String(k) }))} />
                    </Campo>
                  </View>
                  <View style={{ width: dos }}>
                    <Campo label="Tiempo de ejecución (min)">
                      <Entrada value={tiempo} onChangeText={setTiempo} placeholder="12" keyboardType="decimal-pad" accessibilityLabel="Tiempo de ejecución" />
                    </Campo>
                  </View>
                </View>
              )}
              <Campo label="Observaciones del instructor">
                <Entrada value={obs} onChangeText={setObs} multiline placeholder="Conducta, ajustes para la próxima sesión…" accessibilityLabel="Observaciones" />
              </Campo>
            </Panel>
          </View>
        </ScrollView>

        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, borderColor: C.line, backgroundColor: 'rgba(10,10,12,0.94)' }}>
          <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center', paddingHorizontal: angosto ? 16 : 32, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.display, fontSize: 28, lineHeight: 30, color: faltan ? C.t2 : apto ? C.accent : C.danger }}>
                {total}<Text style={{ fontSize: 14, color: C.t3 }}> /100</Text>
              </Text>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: faltan ? C.t3 : apto ? C.accent : C.danger }}>
                {faltan ? `Faltan ${faltan} criterio${faltan > 1 ? 's' : ''}` : apto ? 'APTO' : 'REFUERZO'}
                {intento && !borrador.evaluador ? ' · falta el evaluador' : ''}
                {intento && expPendientes ? ' · faltan explosivos' : ''}
              </Text>
            </View>
            <Btn variant="primary" label={previa ? 'Guardar cambios' : 'Guardar calificación'} onPress={guardar} />
          </View>
        </View>
      </SafeAreaView>

      <Hoja visible={borrar} onClose={() => setBorrar(false)} titulo="¿Eliminar calificación?">
        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2, marginBottom: 16 }}>
          Se borrará la calificación de la semana {previa?.semana} de {perro.nombre}. No se puede deshacer.
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          <Btn small label="Cancelar" onPress={() => setBorrar(false)} />
          <Btn
            small
            variant="primary"
            label="Eliminar"
            onPress={() => {
              if (previa) eliminarEvaluacion(previa.id);
              setBorrar(false);
              volver();
            }}
          />
        </View>
      </Hoja>
    </View>
  );
}
