import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Etiqueta, Panel, Vacio } from '@/components/ui/Panel';
import { C, F } from '@/constants/theme';
import { PISTAS, RESULTADOS, dictamen, type DobleCiego } from '@/data/dobleCiego';
import type { Perro } from '@/data/types';
import { corta } from '@/lib/fechas';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';

export function TabDobleCiego({ perro }: { perro: Perro }) {
  const { dobleCiegoDe } = useStore();
  const { puedeEditar } = useRol();
  const regs = dobleCiegoDe(perro.id);
  return (
    <Panel
      titulo="Evaluaciones doble ciego (Anexo B)"
      extra={puedeEditar ? <Btn variant="primary" small label="+ Nuevo registro" onPress={() => router.push(`/doble-ciego/${perro.id}`)} /> : null}
    >
      {regs.length === 0 ? (
        <Vacio texto="Sin registros. El plan programa el doble ciego en las semanas 18 y 19 (mayo 2027): 10 pistas, 3 de ellas en blanco." />
      ) : (
        <View style={{ gap: 8 }}>
          {regs.map((r) => <Registro key={r.id} r={r} editable={puedeEditar} />)}
        </View>
      )}
    </Panel>
  );
}

function Registro({ r, editable }: { r: DobleCiego; editable: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const d = dictamen(r);
  const color = d.certificado ? C.accent : C.danger;
  return (
    <View style={{ borderWidth: 1, borderColor: abierto ? 'rgba(245,158,11,0.45)' : C.line, borderRadius: 12, overflow: 'hidden' }}>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={(s) => {
          const { pressed, hovered } = s as { pressed: boolean; hovered?: boolean };
          return { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 56, backgroundColor: pressed ? C.accentSoft : hovered ? C.card2 : C.card };
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.bodySemi, fontSize: 14, color: C.t1 }}>{corta(r.fecha, true)}</Text>
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
            Sensibilidad {d.sensibilidad} % · FA {d.tasaFA} % · set time {r.setTimeMin} min
          </Text>
        </View>
        <Etiqueta texto={d.certificado ? 'Certificado' : 'No apto'} color={color} />
        <Text style={{ fontFamily: F.bodySemi, fontSize: 14, color: C.t3 }}>{abierto ? '▴' : '▾'}</Text>
      </Pressable>
      {abierto && (
        <View style={{ padding: 14, paddingTop: 4, gap: 10, backgroundColor: C.card }}>
          {PISTAS.map((p) => {
            const x = r.pistas[p.n - 1];
            const ok = x?.resultado === 'detecto' || x?.resultado === 'blanco_ok';
            return (
              <View key={p.n} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Text style={{ width: 24, fontFamily: F.display, fontSize: 14, color: C.t3 }}>{String(p.n).padStart(2, '0')}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t1 }}>{p.escenario}</Text>
                  <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
                    {[x?.sustancia, x?.tiempo, x?.falsasAlarmas ? `${x.falsasAlarmas} FA` : ''].filter(Boolean).join(' · ') || '—'}
                  </Text>
                </View>
                <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: ok ? C.accent : C.danger, maxWidth: 140, textAlign: 'right' }}>{x?.resultado ? RESULTADOS[x.resultado] : '—'}</Text>
              </View>
            );
          })}
          <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.t3 }}>
            Firmas: {[r.firmas.oficial, r.firmas.instructor, r.firmas.veterinario, r.firmas.comandante].map((f) => f || '—').join(' · ')}
          </Text>
          {r.observaciones ? <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t2 }}>{r.observaciones}</Text> : null}
          {editable && (
            <View style={{ alignItems: 'flex-start' }}>
              <Btn small label="Editar" onPress={() => router.push(`/doble-ciego/${r.perroId}?registro=${r.id}`)} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
