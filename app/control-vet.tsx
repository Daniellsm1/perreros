import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Entrada } from '@/components/ui/Entrada';
import { FormPantalla, SinPermiso, useColumna } from '@/components/ui/FormPantalla';
import { Panel } from '@/components/ui/Panel';
import { Campo, Select } from '@/components/ui/Select';
import { SelectFecha } from '@/components/ui/SelectFecha';
import { C, ESTADOS, F } from '@/constants/theme';
import type { EstadoPerro } from '@/data/types';
import { corta, edadDe, hoyIso } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

// Control veterinario (?perro=p001 para nuevo, &registro=ID para editar).
const VACUNAS = ['—', 'Rabia', 'Polivalente (DHPPi+L)', 'Rabia y polivalente', 'Tos de las perreras', 'Refuerzo anual completo'];
const DESPARASITACION = ['—', 'Interna', 'Externa', 'Interna y externa'];
const TEMP_MIN = 37.5;
const TEMP_MAX = 39.5;

export default function ControlVet() {
  const { perro: perroId, registro } = useLocalSearchParams<{ perro: string; registro?: string }>();
  const { perro: buscar, registroVet, vetDe, guardarVet, eliminarVet, actualizarPerro } = useStore();
  const { puedeEditar } = useRol();
  const col = useColumna();
  const perro = buscar(perroId);
  const previo = registro ? registroVet(registro) : undefined;

  const [fecha, setFecha] = useState(previo?.fecha ?? hoyIso());
  const [peso, setPeso] = useState((previo?.peso ?? perro?.peso ?? '').replace(/\s*kg$/, ''));
  const [temp, setTemp] = useState(previo ? String(previo.temperatura) : '');
  const [vacunas, setVacunas] = useState(previo?.vacunas ?? '—');
  const [desp, setDesp] = useState(previo?.desparasitacion ?? '—');
  const [estado, setEstado] = useState<EstadoPerro>(perro?.estado ?? 'disponible');
  const [obs, setObs] = useState(previo?.observaciones ?? '');
  const [vet, setVet] = useState(previo?.veterinario ?? '');
  const [intento, setIntento] = useState(false);

  const volver = () => (router.canGoBack() ? router.back() : router.replace(`/perro/${perroId}?tab=veterinaria`));
  if (!perro) return <SinPermiso texto="Canino no encontrado" onVolver={volver} />;
  if (!puedeEditar) return <SinPermiso texto="Solo administradores y veterinarios registran controles" onVolver={volver} />;
  if (registro && !previo) return <SinPermiso texto="Control no encontrado" onVolver={volver} />;

  const t = Number(temp.replace(',', '.'));
  const tempOk = temp.trim() !== '' && t > 30 && t < 45;
  const p = Number(peso.replace(',', '.'));
  const pesoOk = peso.trim() !== '' && p > 0;
  const faltan = [tempOk, pesoOk, vet.trim()].filter((x) => !x).length;
  const alta = tempOk && t > TEMP_MAX;
  const baja = tempOk && t < TEMP_MIN;
  // El control más reciente actualiza la ficha (peso, última revisión, estado).
  const esUltimo = !vetDe(perro.id).some((r) => r.id !== previo?.id && r.fecha > fecha);

  const guardar = () => {
    setIntento(true);
    if (faltan) return;
    const pesoTxt = `${String(p).replace('.', ',')} kg`;
    guardarVet({ id: previo?.id, perroId: perro.id, fecha, peso: pesoTxt, temperatura: t, vacunas, desparasitacion: desp, observaciones: obs.trim(), veterinario: vet.trim() });
    if (esUltimo) {
      const cambiaEstado = estado !== perro.estado;
      actualizarPerro({ ...perro, peso: pesoTxt, ultimaRevision: corta(fecha, true), estado, motivo: cambiaEstado ? obs.trim() || ESTADOS[estado].label : perro.motivo });
    }
    volver();
  };

  return (
    <FormPantalla
      kicker={`${previo ? 'Editar' : 'Nuevo'} control veterinario · ${perro.canilId}`}
      titulo={perro.nombre}
      subtitulo={`${perro.raza} · ${perro.sexo} · ${edadDe(perro.fechaNac)}`}
      onCancelar={volver}
      onEliminar={previo ? () => { eliminarVet(previo.id); volver(); } : undefined}
      textoEliminar={`Se borrará el control del ${corta(fecha, true)}. No se puede deshacer.`}
      pie={
        <>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: intento && faltan ? C.danger : alta ? C.danger : faltan ? C.t3 : C.accent }}>
              {faltan ? `Faltan ${faltan} dato${faltan > 1 ? 's' : ''}` : alta ? 'Listo · fiebre' : 'Listo para guardar'}
            </Text>
          </View>
          <Btn variant="primary" label={previo ? 'Guardar cambios' : 'Guardar control'} onPress={guardar} />
        </>
      }
    >
      <Panel titulo="Examen">
        <Campo label="Fecha del control"><SelectFecha valor={fecha} onChange={setFecha} /></Campo>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          <View style={{ width: col }}>
            <Campo label="Peso (kg) *"><Entrada value={peso} onChangeText={setPeso} keyboardType="decimal-pad" placeholder="30" accessibilityLabel="Peso" style={intento && !pesoOk ? { borderColor: C.danger } : undefined} /></Campo>
          </View>
          <View style={{ width: col }}>
            <Campo label="Temperatura °C *" ayuda="Normal 37.5–39.5 °C.">
              <Entrada value={temp} onChangeText={setTemp} keyboardType="decimal-pad" placeholder="38.5" accessibilityLabel="Temperatura" style={(intento && !tempOk) || alta ? { borderColor: C.danger } : undefined} />
            </Campo>
          </View>
        </View>
        {alta && (
          <View style={{ padding: 14, borderRadius: 12, borderWidth: 1, borderColor: C.danger, backgroundColor: 'rgba(242,106,106,0.1)' }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 13, lineHeight: 19, color: C.danger }}>Fiebre (&gt; 39.5 °C): suspender el entrenamiento y pasar el canino a Veterinaria.</Text>
          </View>
        )}
        {baja && <Text style={{ fontFamily: F.body, fontSize: 12, color: C.danger }}>Temperatura bajo 37.5 °C.</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          <View style={{ width: col }}><Campo label="Vacunas aplicadas"><Select etiqueta="Vacunas" valor={vacunas} onChange={setVacunas} opciones={VACUNAS.map((v) => ({ valor: v, label: v === '—' ? 'Ninguna en este control' : v }))} /></Campo></View>
          <View style={{ width: col }}><Campo label="Desparasitación"><Select etiqueta="Desparasitación" valor={desp} onChange={setDesp} opciones={DESPARASITACION.map((v) => ({ valor: v, label: v === '—' ? 'No aplica' : v }))} /></Campo></View>
        </View>
      </Panel>

      <Panel titulo="Dictamen">
        <Campo label="Estado del canino tras el control" ayuda={esUltimo ? 'Al guardar se actualizan el estado, el peso y la última revisión de la ficha.' : 'Este control no es el más reciente: no cambia la ficha.'}>
          <Select etiqueta="Estado del canino" valor={estado} onChange={setEstado} disabled={!esUltimo} opciones={(Object.keys(ESTADOS) as EstadoPerro[]).map((e) => ({ valor: e, label: ESTADOS[e].label }))} />
        </Campo>
        <Campo label="Observaciones"><Entrada value={obs} onChangeText={setObs} multiline placeholder="Hallazgos, tratamiento, indicaciones…" accessibilityLabel="Observaciones" /></Campo>
        <Campo label="Médico veterinario *"><Entrada value={vet} onChangeText={setVet} placeholder="Ej.: Dra. Salazar" accessibilityLabel="Médico veterinario" style={intento && !vet.trim() ? { borderColor: C.danger } : undefined} /></Campo>
      </Panel>
    </FormPantalla>
  );
}
