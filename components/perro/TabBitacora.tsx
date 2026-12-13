import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Barra, Etiqueta, Panel, Vacio } from '@/components/ui/Panel';
import { C, F } from '@/constants/theme';
import { PLAN, semanaDelPlan } from '@/data/plan';
import { NIVELES } from '@/data/plantillas';
import type { Perro } from '@/data/types';
import { corta, rango, sumarDias } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

const META_HORAS = 4; // Anexo C: mínimo 4 h semanales de mantenimiento olfativo

export function TabBitacora({ perro }: { perro: Perro }) {
  const { bitacoraDe } = useStore();
  const { puedeEditar } = useRol();
  const plan = PLAN[perro.especialidad];
  const [num, setNum] = useState((semanaDelPlan(perro.especialidad) ?? plan.find((s) => s.semana === 1) ?? plan[0]).semana);
  const sem = plan.find((s) => s.semana === num) ?? plan[0];
  const angosto = useWindowDimensions().width < 720; // celular: grilla de 5 semanas por fila
  const entradas = bitacoraDe(perro.id).filter((e) => e.fecha >= sem.inicio && e.fecha <= sumarDias(sem.fin, 2));
  const horas = entradas.reduce((s, e) => s + e.horasOlfativo, 0);
  const libre = [0, 1, 2, 3].map((d) => sumarDias(sem.inicio, d)).find((f) => !entradas.some((e) => e.fecha === f));

  return (
    <View style={{ gap: 16 }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {plan.map((s) => (
          <View key={s.semana} style={{ width: angosto ? '17.6%' : 64 }}>
            <Btn variant="tab" small active={s.semana === num} label={s.semana === 0 ? 'Prep.' : `S${s.semana}`} onPress={() => setNum(s.semana)} accessibilityLabel={`Semana ${s.semana}`} />
          </View>
        ))}
      </View>

      <Panel titulo={`${sem.semana === 0 ? 'Semana preparatoria' : `Semana ${sem.semana}`} · ${rango(sem.inicio, sem.fin)}`} extra={sem.examen ? <Etiqueta texto="Examen" color={C.accent} /> : null}>
        <Text style={{ fontFamily: F.displaySemi, fontSize: 20, color: C.t1 }}>{sem.escenario}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>{sem.etapa}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>{sem.objetivo}</Text>
        {sem.protocolo && <Linea k="Protocolo de seguridad" v={sem.protocolo} />}
        {sem.sustancias && <Linea k="Sustancias / cargas" v={sem.sustancias} />}
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.2, color: C.t3 }}>EJERCICIOS DE LA SEMANA</Text>
          {sem.ejercicios.map((e) => (
            <View key={e} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={{ color: C.accent, fontFamily: F.bodySemi }}>•</Text>
              <Text style={{ flex: 1, fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.t1 }}>{e}</Text>
            </View>
          ))}
        </View>
      </Panel>

      {perro.especialidad === 'busqueda' && (
        <Panel titulo="Mantenimiento olfativo" extra={<Etiqueta texto={horas >= META_HORAS ? 'Cumple' : 'Pendiente'} color={horas >= META_HORAS ? C.accent : C.danger} />}>
          <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t2 }}>
            <Text style={{ fontFamily: F.display, fontSize: 24, color: C.t1 }}>{horas} h</Text> de {META_HORAS} h mínimas esta semana
          </Text>
          <Barra pct={(horas / META_HORAS) * 100} color={horas >= META_HORAS ? C.accent : C.danger} />
        </Panel>
      )}

      <Panel
        titulo={`Registro diario · ${entradas.length}/4 días`}
        extra={puedeEditar && libre ? <Btn variant="primary" small label="+ Registrar día" onPress={() => router.push(`/bitacora/${perro.id}?fecha=${libre}`)} /> : null}
      >
        {entradas.length === 0 ? (
          <Vacio texto="Aún no hay registros de bitácora para esta semana." />
        ) : (
          entradas.map((e, i) => (
            <View key={e.id} style={{ gap: 8, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Text style={{ fontFamily: F.displaySemi, fontSize: 16, color: C.t1 }}>{corta(e.fecha, true)}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 12, color: e.tempCorporal > 39.5 ? C.danger : C.t3 }}>
                  {perro.especialidad === 'busqueda' ? `${e.horasOlfativo} h olfativo · ` : ''}
                  {e.ciclos != null ? `${e.ciclos} ${perro.especialidad === 'busqueda' ? 'ciclos' : 'bloques'} · ` : ''}Temp. {e.tempCorporal.toFixed(1)} °C
                </Text>
              </View>
              {e.ejercicios.map((x) => (
                <View key={x.nombre} style={{ flexDirection: 'row', gap: 12 }}>
                  <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13, color: C.t2 }}>{x.nombre}</Text>
                  <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.t1 }}>{NIVELES.find((n) => n.id === x.nivel)?.label}</Text>
                </View>
              ))}
              {e.observaciones ? <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.t2 }}>{e.observaciones}</Text> : null}
              {puedeEditar && (
                <View style={{ alignItems: 'flex-start' }}>
                  <Btn small label="Editar" onPress={() => router.push(`/bitacora/${perro.id}?entrada=${e.id}`)} />
                </View>
              )}
            </View>
          ))
        )}
      </Panel>
    </View>
  );
}

function Linea({ k, v }: { k: string; v: string }) {
  return (
    <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 20, color: C.t2 }}>
      <Text style={{ fontFamily: F.bodySemi, color: C.t1 }}>{k}: </Text>
      {v}
    </Text>
  );
}
