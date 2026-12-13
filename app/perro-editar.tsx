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
import type { EstadoPerro, Perro } from '@/data/types';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';
import { edadDe, hoyIso } from '@/lib/fechas';

// Alta (?canil=A-01) o edición (?id=p001) de un canino. Una sola página para que el export estático cubra perros nuevos.
const ANIO = new Date().getFullYear();
const ANIOS_NAC = Array.from({ length: 21 }, (_, i) => ANIO - i); // del más reciente a 20 años atrás

export default function PerroEditar() {
  const { id, canil: canilParam } = useLocalSearchParams<{ id?: string; canil?: string }>();
  const { perro: buscar, caniles, perrosDe, cupoLibre, agregarPerro, actualizarPerro, eliminarPerro } = useStore();
  const { puedeEditar } = useRol();
  const col = useColumna();
  const previo = id ? buscar(id) : undefined;
  const canilInicial = previo?.canilId ?? canilParam ?? '';
  const especialidad = previo?.especialidad ?? (canilInicial.startsWith('C') ? 'ataque' : 'busqueda');

  const [nombre, setNombre] = useState(previo?.nombre ?? '');
  const [raza, setRaza] = useState(previo?.raza ?? '');
  const [sexo, setSexo] = useState<Perro['sexo'] | null>(previo?.sexo ?? null);
  const [fechaNac, setFechaNac] = useState(previo?.fechaNac ?? '');
  const [peso, setPeso] = useState(previo ? previo.peso.replace(/\s*kg$/, '') : '');
  const [microchip, setMicrochip] = useState(previo?.microchip ?? '');
  const [guia, setGuia] = useState(previo?.guia ?? '');
  const [estado, setEstado] = useState<EstadoPerro>(previo?.estado ?? 'disponible');
  const [canilId, setCanilId] = useState(canilInicial);
  const [motivo, setMotivo] = useState(previo?.motivo ?? '');
  const [cuidados, setCuidados] = useState(previo?.cuidados ?? '');
  const [intento, setIntento] = useState(false);
  const [error, setError] = useState('');

  const volver = () => (router.canGoBack() ? router.back() : router.replace(previo ? `/perro/${previo.id}` : '/'));
  if (!puedeEditar) return <SinPermiso texto="Solo administradores y veterinarios gestionan caninos" onVolver={volver} />;
  if (id && !previo) return <SinPermiso texto="Canino no encontrado" onVolver={volver} />;
  if (!id && !caniles.some((c) => c.id === canilParam)) return <SinPermiso texto="Canil no válido" onVolver={volver} />;

  // Caniles de la misma especialidad con cupo (más el actual).
  const opcionesCanil = caniles
    .filter((c) => (especialidad === 'ataque' ? c.bloque === 'C' : c.bloque !== 'C'))
    .filter((c) => c.id === previo?.canilId || cupoLibre(c.id, previo?.id))
    .map((c) => {
      const ocupantes = perrosDe(c.id).filter((p) => p.id !== previo?.id);
      return {
        valor: c.id,
        label: `Canil ${String(c.numero).padStart(2, '0')} · Bloque ${c.bloque}${c.ubicacion ? ` · ${c.ubicacion}` : ''}`,
        nota: c.id === previo?.canilId ? 'Actual' : ocupantes.length ? `con ${ocupantes[0].nombre}` : 'Vacío',
      };
    });

  const pesoNum = Number(peso.replace(',', '.'));
  const nacOk = !!fechaNac && fechaNac <= hoyIso();
  const faltan = [nombre.trim(), raza.trim(), sexo, nacOk ? 'ok' : '', peso.trim() && pesoNum > 0 ? 'ok' : '', canilId].filter((x) => !x).length;

  const guardar = () => {
    setIntento(true);
    setError('');
    if (faltan) return;
    const datos = {
      nombre: nombre.trim(),
      raza: raza.trim(),
      sexo: sexo!,
      fechaNac,
      peso: `${String(pesoNum).replace('.', ',')} kg`,
      microchip: microchip.trim() || undefined,
      guia: guia.trim() || undefined,
      especialidad,
      estado,
      canilId,
      motivo: motivo.trim() || ESTADOS[estado].label,
      cuidados: cuidados.trim() || 'Sin alergias',
      ultimaRevision: previo?.ultimaRevision ?? '—',
    };
    if (previo) {
      if (!actualizarPerro({ ...previo, ...datos })) return setError('El canil elegido ya está completo.');
      volver();
    } else {
      const nuevo = agregarPerro(datos);
      if (!nuevo) return setError('El canil ya está completo.');
      router.replace(`/perro/${nuevo}`);
    }
  };

  const rojo = (v: unknown) => (intento && !v ? { borderColor: C.danger } : undefined);

  return (
    <FormPantalla
      kicker={previo ? `Editar canino · ${previo.canilId}` : `Nuevo canino · canil ${canilParam}`}
      titulo={previo ? previo.nombre : 'Registrar canino'}
      subtitulo={especialidad === 'busqueda' ? 'Búsqueda y detección (bloques A y B)' : 'Ataque · defensa y protección (bloque C)'}
      onCancelar={volver}
      onEliminar={previo ? () => { eliminarPerro(previo.id); router.replace('/'); } : undefined}
      textoEliminar={previo ? `Se dará de baja a ${previo.nombre} y se borrarán sus calificaciones, bitácora, doble ciego y controles veterinarios. No se puede deshacer.` : undefined}
      pie={
        <>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: error || (intento && faltan) ? C.danger : faltan ? C.t3 : C.accent }}>
              {error || (faltan ? `Faltan ${faltan} dato${faltan > 1 ? 's' : ''} obligatorio${faltan > 1 ? 's' : ''}` : 'Listo para guardar')}
            </Text>
          </View>
          <Btn variant="primary" label={previo ? 'Guardar cambios' : 'Registrar canino'} onPress={guardar} />
        </>
      }
    >
      <Panel titulo="Identificación">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          <View style={{ width: col }}><Campo label="Nombre *"><Entrada value={nombre} onChangeText={setNombre} placeholder="Ej.: Atlas" accessibilityLabel="Nombre" style={rojo(nombre.trim())} /></Campo></View>
          <View style={{ width: col }}><Campo label="Raza *"><Entrada value={raza} onChangeText={setRaza} placeholder="Ej.: Pastor Belga Malinois" accessibilityLabel="Raza" style={rojo(raza.trim())} /></Campo></View>
          <View style={{ width: col }}><Campo label="Sexo *"><Select etiqueta="Sexo" valor={sexo} error={intento && !sexo} onChange={setSexo} opciones={[{ valor: 'Macho', label: 'Macho' }, { valor: 'Hembra', label: 'Hembra' }]} /></Campo></View>
          <View style={{ width: col }}>
            <Campo label="Fecha de nacimiento *" ayuda={fechaNac ? (nacOk ? `Edad: ${edadDe(fechaNac)}` : 'La fecha no puede ser futura.') : 'La edad se calcula sola.'}>
              <SelectFecha etiqueta="Nacimiento" valor={fechaNac} onChange={setFechaNac} anios={ANIOS_NAC} error={intento && !nacOk} />
            </Campo>
          </View>
          <View style={{ width: col }}><Campo label="Peso (kg) *"><Entrada value={peso} onChangeText={setPeso} placeholder="30" keyboardType="decimal-pad" accessibilityLabel="Peso" style={rojo(peso.trim() && pesoNum > 0)} /></Campo></View>
          <View style={{ width: col }}><Campo label="Microchip"><Entrada value={microchip} onChangeText={setMicrochip} placeholder="15 dígitos" accessibilityLabel="Microchip" /></Campo></View>
          <View style={{ width: col }}><Campo label="Guía asignado"><Entrada value={guia} onChangeText={setGuia} placeholder="Ej.: Cabo Méndez" accessibilityLabel="Guía" /></Campo></View>
        </View>
      </Panel>

      <Panel titulo="Ubicación y estado">
        <Campo label={previo ? 'Canil (mover a otro canil)' : 'Canil *'} ayuda="Solo se listan caniles de la misma especialidad con cupo: A y B admiten 2 caninos, C admite 1.">
          <Select etiqueta="Canil" valor={canilId || null} error={intento && !canilId} onChange={setCanilId} opciones={opcionesCanil} />
        </Campo>
        <Campo label="Estado">
          <Select etiqueta="Estado" valor={estado} onChange={setEstado} opciones={(Object.keys(ESTADOS) as EstadoPerro[]).map((e) => ({ valor: e, label: ESTADOS[e].label }))} />
        </Campo>
        <Campo label="Motivo / situación"><Entrada value={motivo} onChangeText={setMotivo} placeholder="Ej.: Entrenamiento olfativo" accessibilityLabel="Motivo" /></Campo>
        <Campo label="Alergias / cuidados especiales"><Entrada value={cuidados} onChangeText={setCuidados} multiline placeholder="Sin alergias" accessibilityLabel="Cuidados" /></Campo>
      </Panel>
    </FormPantalla>
  );
}
