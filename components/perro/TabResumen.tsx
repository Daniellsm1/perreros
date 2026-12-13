import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Panel, Etiqueta, Vacio } from '@/components/ui/Panel';
import { Btn } from '@/components/ui/Btn';
import { Dato } from '@/components/KennelCard';
import { C, ESTADOS, F, colorEstado } from '@/constants/theme';
import { PLAN, semanaDelPlan } from '@/data/plan';
import { esApto, plantillaPorId, totalDe } from '@/data/plantillas';
import type { Perro } from '@/data/types';
import { corta, edadDe, hoyIso, rango } from '@/lib/fechas';
import { useStore } from '@/lib/store';

export function TabResumen({ perro, columnas }: { perro: Perro; columnas: number }) {
  const { perrosDe, evaluacionesDe } = useStore();
  const companero = perrosDe(perro.canilId).find((p) => p.id !== perro.id);
  const actual = semanaDelPlan(perro.especialidad);
  const proxima = actual ?? PLAN[perro.especialidad].find((s) => s.inicio > hoyIso());
  const evs = evaluacionesDe(perro.id);
  const ultima = evs[evs.length - 1];
  const ancho = columnas > 1 ? '48.9%' : '100%';

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
      <Panel titulo="Datos del canino" style={{ width: ancho }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
          {[
            ['Raza', perro.raza],
            ['Sexo', perro.sexo],
            ['Edad', edadDe(perro.fechaNac)],
            ['Nacimiento', corta(perro.fechaNac, true)],
            ['Peso', perro.peso],
            ['Especialidad', perro.especialidad === 'busqueda' ? 'Búsqueda (detección)' : 'Ataque (defensa y protección)'],
            ['Última revisión', perro.ultimaRevision],
          ].map(([k, v]) => (
            <View key={k} style={{ width: '50%', paddingRight: 12 }}>
              <Dato k={k} v={v} />
            </View>
          ))}
        </View>
        <Dato k="Motivo / situación" v={perro.motivo} />
        <Dato k="Alergias / cuidados especiales" v={perro.cuidados} />
      </Panel>

      <View style={{ width: ancho, gap: 16 }}>
        <Panel titulo={actual ? 'Semana actual del plan' : 'Próxima semana del plan'} extra={proxima?.examen ? <Etiqueta texto="Examen" color={C.accent} /> : null}>
          {proxima ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 1, color: C.accent }}>
                {proxima.semana === 0 ? 'SEMANA PREPARATORIA' : `SEMANA ${proxima.semana}`} · {rango(proxima.inicio, proxima.fin).toUpperCase()}
              </Text>
              <Text style={{ fontFamily: F.displaySemi, fontSize: 20, color: C.t1 }}>{proxima.escenario}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>{proxima.etapa}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>{proxima.objetivo}</Text>
              {!actual && <Vacio texto={`El plan 2027 inicia el ${corta(PLAN[perro.especialidad][0].inicio, true)}.`} />}
            </View>
          ) : (
            <Vacio texto="El plan de entrenamiento 2027 ya terminó." />
          )}
        </Panel>

        <Panel titulo="Última calificación">
          {ultima ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ gap: 4, flexShrink: 1 }}>
                <Text style={{ fontFamily: F.display, fontSize: 44, lineHeight: 46, color: C.t1 }}>
                  {totalDe(ultima)}
                  <Text style={{ fontSize: 18, color: C.t3 }}> /100</Text>
                </Text>
                <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>
                  Semana {ultima.semana} · {plantillaPorId(ultima.plantillaId)?.nombre}
                </Text>
              </View>
              <Etiqueta texto={esApto(ultima) ? 'Apto' : 'Refuerzo'} color={esApto(ultima) ? C.accent : C.danger} />
            </View>
          ) : (
            <Vacio texto="Sin calificaciones registradas." />
          )}
        </Panel>

        {companero && (
          <Panel titulo="Comparte canil con">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flexShrink: 1 }}>
                <Text style={{ fontFamily: F.displaySemi, fontSize: 18, color: C.t1 }}>{companero.nombre}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 13, color: colorEstado(companero.estado) }}>{ESTADOS[companero.estado].label}</Text>
              </View>
              <Btn small label="Ver ficha" onPress={() => router.replace(`/perro/${companero.id}`)} />
            </View>
          </Panel>
        )}
      </View>
    </View>
  );
}
