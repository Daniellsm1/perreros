import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Entrada } from '@/components/ui/Entrada';
import { FormPantalla, SinPermiso, useColumna } from '@/components/ui/FormPantalla';
import { Etiqueta, Panel } from '@/components/ui/Panel';
import { Campo, Select } from '@/components/ui/Select';
import { C, F } from '@/constants/theme';
import { PERROS } from '@/data/mock';
import { PLAN } from '@/data/plan';
import { PISTAS, RESULTADOS, SET_TIME_MIN, dictamen, type DobleCiego, type Pista, type ResultadoPista } from '@/data/dobleCiego';
import { DIAS, corta, sumarDias } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

export function generateStaticParams() {
  return PERROS.filter((p) => p.especialidad === 'busqueda').map((p) => ({ id: p.id }));
}

const SEMANAS_DC = [18, 19, 20];
const FIRMAS: { k: keyof DobleCiego['firmas']; label: string }[] = [
  { k: 'oficial', label: 'Oficial de pista' },
  { k: 'instructor', label: 'Instructor' },
  { k: 'veterinario', label: 'Médico veterinario' },
  { k: 'comandante', label: 'Comandante' },
];

export default function DobleCiegoForm() {
  const { id, registro } = useLocalSearchParams<{ id: string; registro?: string }>();
  const { perro: buscar, dobleCiego, guardarDobleCiego, eliminarDobleCiego } = useStore();
  const { puedeEditar } = useRol();
  const col = useColumna();
  const perro = buscar(id);
  const previo = registro ? dobleCiego(registro) : undefined;

  const dias = PLAN.busqueda
    .filter((s) => SEMANAS_DC.includes(s.semana))
    .flatMap((s) => [0, 1, 2, 3].map((d) => ({ valor: sumarDias(s.inicio, d), label: `${DIAS[d]} ${corta(sumarDias(s.inicio, d), true)}`, nota: `Sem. ${s.semana}` })));

  const [fecha, setFecha] = useState(previo?.fecha ?? dias[0].valor);
  const [setTime, setSetTime] = useState<number>(previo?.setTimeMin ?? 30);
  const [pistas, setPistas] = useState<Pista[]>(previo?.pistas ?? PISTAS.map(() => ({ resultado: null, sustancia: '', tiempo: '', falsasAlarmas: 0 })));
  const [firmas, setFirmas] = useState(previo?.firmas ?? { oficial: '', instructor: '', veterinario: '', comandante: '' });
  const [obs, setObs] = useState(previo?.observaciones ?? '');
  const [intento, setIntento] = useState(false);

  const volver = () => (router.canGoBack() ? router.back() : router.replace(`/perro/${id}?tab=dobleciego`));
  if (!perro || perro.especialidad !== 'busqueda') return <SinPermiso texto="El doble ciego aplica solo a perros de búsqueda" onVolver={volver} />;
  if (!puedeEditar) return <SinPermiso texto="Solo administradores y veterinarios registran el doble ciego" onVolver={volver} />;
  if (registro && !previo) return <SinPermiso texto="Registro no encontrado" onVolver={volver} />;

  const cambiar = (i: number, p: Partial<Pista>) => setPistas(pistas.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const faltan = pistas.filter((p) => !p.resultado).length;
  const d = dictamen({ pistas, setTimeMin: setTime });

  const guardar = () => {
    setIntento(true);
    if (faltan) return;
    guardarDobleCiego({ id: previo?.id, perroId: perro.id, fecha, setTimeMin: setTime, pistas, firmas, observaciones: obs.trim() });
    volver();
  };

  return (
    <FormPantalla
      kicker={`${previo ? 'Editar' : 'Nuevo'} registro doble ciego · ${perro.canilId}`}
      titulo={perro.nombre}
      subtitulo="Evaluación doble ciego (Anexo B): el guía y el evaluador desconocen ubicación y cantidad de cargas."
      onCancelar={volver}
      onEliminar={previo ? () => { eliminarDobleCiego(previo.id); volver(); } : undefined}
      textoEliminar={`Se borrará el registro doble ciego del ${corta(fecha, true)}. No se puede deshacer.`}
      pie={
        <>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: F.displaySemi, fontSize: 16, color: C.t1 }}>
              Sens. {d.sensibilidad} % · FA {d.tasaFA} %
            </Text>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: faltan ? (intento ? C.danger : C.t3) : d.certificado ? C.accent : C.danger }}>
              {faltan ? `Faltan ${faltan} pista${faltan > 1 ? 's' : ''}` : d.certificado ? 'CERTIFICADO / APTO' : 'NO APTO / REFUERZO'}
            </Text>
          </View>
          <Btn variant="primary" label={previo ? 'Guardar cambios' : 'Guardar registro'} onPress={guardar} />
        </>
      }
    >
      <Panel titulo="Sesión">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          <View style={{ width: col }}>
            <Campo label="Fecha (semanas 18–20)">
              <Select etiqueta="Fecha" valor={fecha} onChange={setFecha} opciones={dias.some((x) => x.valor === fecha) ? dias : [...dias, { valor: fecha, label: corta(fecha, true), nota: '' }]} />
            </Campo>
          </View>
          <View style={{ width: col }}>
            <Campo label="Set time de las cargas" ayuda={`Mínimo ${SET_TIME_MIN} min antes de iniciar la búsqueda.`}>
              <Select etiqueta="Set time" valor={setTime} error={setTime < SET_TIME_MIN} onChange={setSetTime} opciones={[15, 20, 30, 45, 60].map((m) => ({ valor: m, label: `${m} min`, nota: m < SET_TIME_MIN ? 'Insuficiente' : undefined }))} />
            </Campo>
          </View>
        </View>
      </Panel>

      <Panel titulo="Pistas" extra={<Etiqueta texto={`${10 - faltan}/10`} color={faltan ? C.t3 : C.accent} />}>
        {PISTAS.map((p, i) => {
          const x = pistas[i];
          const opciones: ResultadoPista[] = p.blanco ? ['blanco_ok', 'blanco_marco'] : ['detecto', 'no_detecto'];
          return (
            <View key={p.n} style={{ gap: 10, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Text style={{ fontFamily: F.display, fontSize: 18, color: C.accent }}>{String(p.n).padStart(2, '0')}</Text>
                <Text style={{ flex: 1, fontFamily: F.bodySemi, fontSize: 14, color: C.t1 }}>{p.escenario}</Text>
                {p.blanco && <Etiqueta texto="Blanco" />}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                <View style={{ width: col }}>
                  <Select etiqueta={`Pista ${p.n} · ${p.escenario}`} valor={x.resultado} error={intento && !x.resultado} onChange={(v) => cambiar(i, { resultado: v })} opciones={opciones.map((o) => ({ valor: o, label: RESULTADOS[o] }))} />
                </View>
                <View style={{ width: col }}>
                  <Select etiqueta={`Falsas alarmas pista ${p.n}`} valor={x.falsasAlarmas} onChange={(v) => cambiar(i, { falsasAlarmas: v })} opciones={[0, 1, 2, 3, 4, 5].map((n) => ({ valor: n, label: n === 0 ? 'Sin falsas alarmas' : `${n} falsa${n > 1 ? 's' : ''} alarma${n > 1 ? 's' : ''}` }))} />
                </View>
                <View style={{ width: col }}>
                  <Entrada value={x.tiempo} onChangeText={(t) => cambiar(i, { tiempo: t })} placeholder="Tiempo (mm:ss)" accessibilityLabel={`Tiempo pista ${p.n}`} />
                </View>
                {!p.blanco && (
                  <View style={{ width: col }}>
                    <Entrada value={x.sustancia} onChangeText={(t) => cambiar(i, { sustancia: t })} placeholder="Sustancia / masa (campo sellado)" accessibilityLabel={`Sustancia pista ${p.n}`} />
                  </View>
                )}
              </View>
            </View>
          );
        })}
        <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.t3 }}>
          La sustancia y la masa las completa el oficial de pista al cerrar la evaluación. Certifica con sensibilidad ≥ 95 % (las 7 cargas), falsas alarmas ≤ 10 % y set time ≥ {SET_TIME_MIN} min.
        </Text>
      </Panel>

      <Panel titulo="Firmas y observaciones">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {FIRMAS.map((f) => (
            <View key={f.k} style={{ width: col }}>
              <Campo label={f.label}>
                <Entrada value={firmas[f.k]} onChangeText={(t) => setFirmas({ ...firmas, [f.k]: t })} placeholder="Nombre y grado" accessibilityLabel={`Firma ${f.label}`} />
              </Campo>
            </View>
          ))}
        </View>
        <Campo label="Observaciones">
          <Entrada value={obs} onChangeText={setObs} multiline placeholder="Lenguaje corporal pre-marcación, incidencias…" accessibilityLabel="Observaciones" />
        </Campo>
      </Panel>
    </FormPantalla>
  );
}
