import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Hoja } from '@/components/ui/Hoja';
import { Etiqueta, Panel } from '@/components/ui/Panel';
import { C, ESTADOS_DIA, F } from '@/constants/theme';
import { PLAN, semanaDelPlan } from '@/data/plan';
import type { EstadoDia, Perro } from '@/data/types';
import { DIAS, corta, hoyIso, lunesDe, rango, sumarDias } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

export { ESTADOS_DIA };

export function TabCalendario({ perro, angosto }: { perro: Perro; angosto: boolean }) {
  const { estadoDia, setEstadoDia, esDiaLaboral, bitacoraDe } = useStore();
  const registros = new Map(bitacoraDe(perro.id).map((e) => [e.fecha, e]));
  const { puedeEditar } = useRol();
  const hoy = hoyIso();
  const [lunes, setLunes] = useState(lunesDe(hoy));
  const [editando, setEditando] = useState<string | null>(null);
  const semana = semanaDelPlan(perro.especialidad, sumarDias(lunes, 1));
  const inicioPlan = PLAN[perro.especialidad][0].inicio;
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const laborales = dias.filter(esDiaLaboral);
  const trabajados = laborales.filter((d) => estadoDia(perro, d) === 'trabaja').length;

  return (
    <View style={{ gap: 16 }}>
      <Panel
        titulo={`Semana del ${rango(lunes, sumarDias(lunes, 6))}`}
        extra={
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Btn small variant="icon" label="‹" accessibilityLabel="Semana anterior" onPress={() => setLunes(sumarDias(lunes, -7))} />
            <Btn small label="Hoy" onPress={() => setLunes(lunesDe(hoy))} />
            <Btn small variant="icon" label="›" accessibilityLabel="Semana siguiente" onPress={() => setLunes(sumarDias(lunes, 7))} />
          </View>
        }
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          {semana ? (
            <>
              <Etiqueta texto={semana.semana === 0 ? 'Semana preparatoria' : `Semana ${semana.semana} del plan`} color={C.accent} />
              <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t2, flexShrink: 1 }}>{semana.escenario}</Text>
            </>
          ) : (
            <>
              <Etiqueta texto="Fuera del plan 2027" />
              {lunes < inicioPlan && <Btn small label={`Ir al inicio (${corta(inicioPlan)})`} onPress={() => setLunes(lunesDe(inicioPlan))} />}
            </>
          )}
        </View>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>
          Jornada de lunes a jueves · <Text style={{ fontFamily: F.bodySemi, color: C.t1 }}>{trabajados}/{laborales.length}</Text> días de trabajo
          {puedeEditar ? ' · toca un día para cambiar su estado' : ''}
        </Text>
      </Panel>

      <View style={{ flexDirection: angosto ? 'column' : 'row', gap: 8 }}>
        {dias.map((d, i) => {
          const laboral = esDiaLaboral(d);
          const est = estadoDia(perro, d);
          const info = ESTADOS_DIA[est];
          const ejercicio = laboral && est === 'trabaja' && semana ? semana.ejercicios[i % semana.ejercicios.length] : null;
          const editable = puedeEditar && laboral;
          return (
            <Pressable
              key={d}
              disabled={!editable}
              onPress={() => setEditando(d)}
              accessibilityRole={editable ? 'button' : undefined}
              accessibilityLabel={`${DIAS[i]} ${corta(d)}: ${info.label}`}
              style={(s) => {
                const { pressed, hovered } = s as { pressed: boolean; hovered?: boolean };
                return {
                  flex: angosto ? undefined : 1,
                  minHeight: angosto ? 64 : 168,
                  padding: 14,
                  gap: 8,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: d === hoy ? C.accent : editable && hovered ? 'rgba(245,158,11,0.45)' : C.line,
                  backgroundColor: !laboral ? C.bg : pressed ? C.accentSoft : C.card,
                  opacity: laboral ? 1 : 0.7,
                  transform: [{ scale: pressed ? 0.97 : 1 }, { translateY: editable && hovered && !pressed ? -2 : 0 }],
                  flexDirection: angosto ? 'row' : 'column',
                  alignItems: angosto ? 'center' : 'stretch',
                };
              }}
            >
              <View style={{ width: angosto ? 72 : undefined }}>
                <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 1.4, color: C.t3 }}>{DIAS[i].toUpperCase()}</Text>
                <Text style={{ fontFamily: F.display, fontSize: 22, color: d === hoy ? C.accent : C.t1 }}>{corta(d).slice(0, 2)}</Text>
              </View>
              <View style={{ flex: angosto ? 1 : undefined, gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: info.color }} />
                  <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: info.color }}>{info.label}</Text>
                </View>
                {ejercicio && <Text numberOfLines={angosto ? 1 : 4} style={{ fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.t2 }}>{ejercicio}</Text>}
                {registros.has(d) && <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 0.6, color: C.accent }}>✓ BITÁCORA</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Hoja visible={!!editando} onClose={() => setEditando(null)} titulo={editando ? `${DIAS[dias.indexOf(editando)]} ${corta(editando, true)}` : ''}>
        <View style={{ gap: 8 }}>
          {(['trabaja', 'descanso', 'veterinaria', 'servicio'] as EstadoDia[]).map((e) => (
            <Btn
              key={e}
              variant="tab"
              active={!!editando && estadoDia(perro, editando) === e}
              label={ESTADOS_DIA[e].label}
              onPress={() => {
                if (editando) setEstadoDia(perro.id, editando, e);
                setEditando(null);
              }}
            />
          ))}
          {editando && semanaDelPlan(perro.especialidad, editando) && (
            <View style={{ marginTop: 8 }}>
              <Btn
                variant="primary"
                label={registros.has(editando) ? 'Editar bitácora del día' : 'Registrar bitácora del día'}
                onPress={() => {
                  const e = registros.get(editando);
                  setEditando(null);
                  router.push(e ? `/bitacora/${perro.id}?entrada=${e.id}` : `/bitacora/${perro.id}?fecha=${editando}`);
                }}
              />
            </View>
          )}
        </View>
      </Hoja>
    </View>
  );
}
