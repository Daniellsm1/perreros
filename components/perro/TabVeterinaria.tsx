import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Dato } from '@/components/KennelCard';
import { Panel, Vacio } from '@/components/ui/Panel';
import { C, F } from '@/constants/theme';
import type { Perro } from '@/data/types';
import { corta } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

const TEMP_MAX = 39.5; // °C: por encima se suspende el trabajo

export function TabVeterinaria({ perro, columnas }: { perro: Perro; columnas: number }) {
  const { vetDe } = useStore();
  const { puedeEditar } = useRol();
  const regs = [...vetDe(perro.id)].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const ultimo = regs[0];
  const alerta = ultimo && ultimo.temperatura > TEMP_MAX;
  const ancho = columnas > 1 ? '31.9%' : '100%';

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        <Kpi titulo="Peso" valor={ultimo?.peso ?? '—'} ancho={ancho} />
        <Kpi titulo="Temperatura" valor={ultimo ? `${ultimo.temperatura.toFixed(1)} °C` : '—'} ancho={ancho} alerta={alerta} nota={alerta ? 'Sobre 39.5 °C: suspender trabajo' : 'Rango normal 37.5–39.5 °C'} />
        <Kpi titulo="Último control" valor={ultimo ? corta(ultimo.fecha, true) : '—'} ancho={ancho} nota={ultimo?.veterinario} />
      </View>
      <Panel
        titulo={`Historial clínico · ${regs.length} control${regs.length === 1 ? '' : 'es'}`}
        extra={puedeEditar ? <Btn variant="primary" small label="+ Nuevo control" onPress={() => router.push(`/control-vet?perro=${perro.id}`)} /> : null}
      >
        {regs.length === 0 ? (
          <Vacio texto="Sin controles veterinarios registrados." />
        ) : (
          regs.map((r, i) => (
            <View key={r.id} style={{ gap: 12, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Text style={{ fontFamily: F.displaySemi, fontSize: 16, color: C.t1 }}>{corta(r.fecha, true)}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>{r.veterinario}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
                <View style={{ width: '50%', paddingRight: 12 }}><Dato k="Peso" v={r.peso} /></View>
                <View style={{ width: '50%' }}><Dato k="Temperatura" v={`${r.temperatura.toFixed(1)} °C`} /></View>
                <View style={{ width: '50%', paddingRight: 12 }}><Dato k="Vacunas" v={r.vacunas} /></View>
                <View style={{ width: '50%' }}><Dato k="Desparasitación" v={r.desparasitacion} /></View>
              </View>
              <Dato k="Observaciones" v={r.observaciones || '—'} />
              {puedeEditar && (
                <View style={{ alignItems: 'flex-start' }}>
                  <Btn small label="Editar" onPress={() => router.push(`/control-vet?perro=${perro.id}&registro=${r.id}`)} />
                </View>
              )}
            </View>
          ))
        )}
      </Panel>
    </View>
  );
}

function Kpi({ titulo, valor, nota, alerta, ancho }: { titulo: string; valor: string; nota?: string; alerta?: boolean; ancho: string }) {
  return (
    <Panel titulo={titulo} style={{ width: ancho as `${number}%`, borderColor: alerta ? C.danger : C.line, gap: 8 }}>
      <Text style={{ fontFamily: F.display, fontSize: 28, color: alerta ? C.danger : C.t1 }}>{valor}</Text>
      {nota ? <Text style={{ fontFamily: F.body, fontSize: 12, color: alerta ? C.danger : C.t3 }}>{nota}</Text> : null}
    </Panel>
  );
}
