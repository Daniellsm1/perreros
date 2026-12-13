import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Entrada } from '@/components/ui/Entrada';
import { FormPantalla, SinPermiso, useColumna } from '@/components/ui/FormPantalla';
import { Etiqueta, Panel } from '@/components/ui/Panel';
import { Campo, Select } from '@/components/ui/Select';
import { C, F } from '@/constants/theme';
import { PERROS } from '@/data/mock';
import { PLAN, semanaDelPlan } from '@/data/plan';
import { NIVELES, type NivelId } from '@/data/plantillas';
import { DIAS, corta, rango, sumarDias } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

export function generateStaticParams() {
  return PERROS.map((p) => ({ id: p.id }));
}

const TEMP_MIN = 37.5;
const TEMP_MAX = 39.5;
const HORAS = Array.from({ length: 9 }, (_, i) => i / 2); // 0 a 4 h

export default function BitacoraForm() {
  const { id, entrada: entradaId, fecha: fechaParam } = useLocalSearchParams<{ id: string; entrada?: string; fecha?: string }>();
  const { perro: buscar, entradaBitacora, bitacoraDe, guardarBitacora, eliminarBitacora } = useStore();
  const { puedeEditar } = useRol();
  const col = useColumna();
  const perro = buscar(id);
  const previa = entradaId ? entradaBitacora(entradaId) : undefined;
  const esp = perro?.especialidad ?? 'busqueda';
  const plan = PLAN[esp];
  const busqueda = esp === 'busqueda';

  const sugerida = previa?.fecha ?? fechaParam ?? (() => {
    const s = semanaDelPlan(esp) ?? plan.find((x) => x.semana === 1) ?? plan[0];
    const hechos = new Set(perro ? bitacoraDe(perro.id).map((e) => e.fecha) : []);
    return [0, 1, 2, 3].map((d) => sumarDias(s.inicio, d)).find((f) => !hechos.has(f)) ?? s.inicio;
  })();
  const fechaInicial = previa || semanaDelPlan(esp, sugerida) ? sugerida : plan[0].inicio; // fuera del plan → inicio
  const semInicial = semanaDelPlan(esp, fechaInicial) ?? plan[0];

  const [semana, setSemana] = useState(semInicial.semana);
  const sem = plan.find((s) => s.semana === semana) ?? plan[0];
  const [fecha, setFecha] = useState(fechaInicial);
  const [niveles, setNiveles] = useState<Record<string, NivelId | null>>(() =>
    Object.fromEntries(sem.ejercicios.map((e) => [e, previa?.ejercicios.find((x) => x.nombre === e)?.nivel ?? null]))
  );
  const [horas, setHoras] = useState<number | null>(previa ? previa.horasOlfativo : null);
  const [ciclos, setCiclos] = useState<number | null>(previa?.ciclos ?? null);
  const [temp, setTemp] = useState(previa ? String(previa.tempCorporal) : '');
  const [obs, setObs] = useState(previa?.observaciones ?? '');
  const [intento, setIntento] = useState(false);

  const existente = useMemo(
    () => (perro ? bitacoraDe(perro.id).find((e) => e.fecha === fecha && e.id !== previa?.id) : undefined),
    [perro, bitacoraDe, fecha, previa]
  );

  const volver = () => (router.canGoBack() ? router.back() : router.replace(`/perro/${id}?tab=bitacora`));
  if (!perro) return <SinPermiso texto="Canino no encontrado" onVolver={volver} />;
  if (!puedeEditar) return <SinPermiso texto="Solo administradores y veterinarios registran la bitácora" onVolver={volver} />;
  if (entradaId && !previa) return <SinPermiso texto="Registro no encontrado" onVolver={volver} />;

  const cambiarSemana = (n: number) => {
    const s = plan.find((x) => x.semana === n)!;
    setSemana(n);
    setFecha(s.inicio);
    setNiveles(Object.fromEntries(s.ejercicios.map((e) => [e, null])));
  };

  const t = Number(temp.replace(',', '.'));
  const tempValida = temp.trim() !== '' && !Number.isNaN(t) && t > 30 && t < 45;
  const faltan = sem.ejercicios.filter((e) => !niveles[e]).length + (busqueda && horas === null ? 1 : 0) + (tempValida ? 0 : 1);
  const alerta = tempValida && t > TEMP_MAX;
  const baja = tempValida && t < TEMP_MIN;

  const guardar = () => {
    setIntento(true);
    if (faltan) return;
    guardarBitacora({
      id: previa?.id,
      perroId: perro.id,
      fecha,
      ejercicios: sem.ejercicios.map((e) => ({ nombre: e, nivel: niveles[e]! })),
      horasOlfativo: busqueda ? horas ?? 0 : 0,
      ciclos: ciclos ?? undefined,
      tempCorporal: t,
      observaciones: obs.trim(),
    });
    volver();
  };

  return (
    <FormPantalla
      kicker={`${previa ? 'Editar' : 'Nuevo'} registro de bitácora · ${perro.canilId}`}
      titulo={perro.nombre}
      subtitulo={busqueda ? 'Bitácora diaria de entrenamiento (Anexo C)' : 'Bitácora diaria · Defensa y protección'}
      onCancelar={volver}
      onEliminar={previa ? () => { eliminarBitacora(previa.id); volver(); } : undefined}
      textoEliminar={`Se borrará el registro del ${corta(fecha, true)} de ${perro.nombre}. No se puede deshacer.`}
      pie={
        <>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: F.displaySemi, fontSize: 18, color: alerta ? C.danger : C.t1 }}>{corta(fecha, true)}</Text>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: faltan ? (intento ? C.danger : C.t3) : alerta ? C.danger : C.accent }}>
              {faltan ? `Faltan ${faltan} campo${faltan > 1 ? 's' : ''}` : alerta ? 'Listo · temperatura alta' : 'Listo para guardar'}
            </Text>
          </View>
          <Btn variant="primary" label={previa ? 'Guardar cambios' : 'Guardar registro'} onPress={guardar} />
        </>
      }
    >
      <Panel titulo="Día de trabajo">
        <Campo label="Semana del plan">
          <Select
            etiqueta="Semana del plan"
            valor={semana}
            onChange={cambiarSemana}
            opciones={plan.map((s) => ({ valor: s.semana, label: `${s.semana === 0 ? 'Preparatoria' : `Semana ${s.semana}`} · ${s.escenario}`, nota: s.examen ? 'Examen' : undefined }))}
          />
        </Campo>
        <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3, marginTop: -8 }}>{sem.etapa} · {rango(sem.inicio, sem.fin)}</Text>
        <Campo label="Día (lunes a jueves)">
          <Select
            etiqueta="Día"
            valor={fecha}
            onChange={setFecha}
            opciones={[0, 1, 2, 3].map((d) => {
              const f = sumarDias(sem.inicio, d);
              const hecho = bitacoraDe(perro.id).some((e) => e.fecha === f && e.id !== previa?.id);
              return { valor: f, label: `${DIAS[d]} ${corta(f, true)}`, nota: hecho ? 'Registrado' : undefined };
            })}
          />
        </Campo>
        {existente && <Text style={{ fontFamily: F.body, fontSize: 12, color: C.danger }}>Ya hay un registro para este día: al guardar se reemplaza.</Text>}
        {sem.protocolo ? <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.t2 }}><Text style={{ fontFamily: F.bodySemi, color: C.t1 }}>Protocolo: </Text>{sem.protocolo}</Text> : null}
      </Panel>

      <Panel titulo="Ejercicios del día" extra={<Etiqueta texto={sem.escenario} />}>
        {sem.ejercicios.map((e, i) => (
          <View key={e} style={{ gap: 8, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 14, lineHeight: 20, color: C.t1 }}>{i + 1}. {e}</Text>
            <Select
              etiqueta={e}
              valor={niveles[e]}
              error={intento && !niveles[e]}
              onChange={(v) => setNiveles({ ...niveles, [e]: v })}
              opciones={NIVELES.map((n) => ({ valor: n.id, label: n.label }))}
            />
          </View>
        ))}
      </Panel>

      <Panel titulo="Carga de trabajo y salud">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {busqueda && (
            <View style={{ width: col }}>
              <Campo label="Horas de trabajo olfativo" ayuda="Mínimo 4 h por semana de mantenimiento olfativo.">
                <Select etiqueta="Horas de trabajo olfativo" valor={horas} error={intento && horas === null} onChange={setHoras} opciones={HORAS.map((h) => ({ valor: h, label: `${String(h).replace('.', ',')} h` }))} />
              </Campo>
            </View>
          )}
          <View style={{ width: col }}>
            <Campo label={busqueda ? 'Ciclos de trabajo (CDC)' : 'Bloques de trabajo'} ayuda={busqueda ? 'CDC de 15–20 min con descanso (CSA) de 15–20 min; con > 30 °C, 10–15 / 20–30.' : 'Bloques cortos de 5 a 10 minutos.'}>
              <Select etiqueta={busqueda ? 'Ciclos de trabajo' : 'Bloques de trabajo'} valor={ciclos} onChange={setCiclos} opciones={Array.from({ length: 9 }, (_, i) => ({ valor: i, label: String(i) }))} />
            </Campo>
          </View>
          <View style={{ width: col }}>
            <Campo label="Temperatura corporal °C" ayuda="Normal 37.5–39.5 °C.">
              <Entrada value={temp} onChangeText={setTemp} placeholder="38.6" keyboardType="decimal-pad" accessibilityLabel="Temperatura corporal" style={(intento && !tempValida) || alerta ? { borderColor: C.danger } : undefined} />
            </Campo>
          </View>
        </View>
        {alerta && (
          <View style={{ padding: 14, borderRadius: 12, borderWidth: 1, borderColor: C.danger, backgroundColor: 'rgba(242,106,106,0.1)' }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 13, lineHeight: 19, color: C.danger }}>
              Más de 39.5 °C: suspender el trabajo y aplicar el protocolo de enfriamiento.
            </Text>
          </View>
        )}
        {baja && <Text style={{ fontFamily: F.body, fontSize: 12, color: C.danger }}>Temperatura bajo 37.5 °C: avisar al veterinario.</Text>}
        <Campo label="Observaciones">
          <Entrada value={obs} onChangeText={setObs} multiline placeholder="Conducta, lenguaje corporal, incidentes…" accessibilityLabel="Observaciones" />
        </Campo>
      </Panel>
    </FormPantalla>
  );
}
