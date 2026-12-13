import { useEffect, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Btn } from '@/components/ui/Btn';
import { Etiqueta } from '@/components/ui/Panel';
import { Claw, Paw } from '@/components/icons';
import { TabResumen } from '@/components/perro/TabResumen';
import { TabCalendario } from '@/components/perro/TabCalendario';
import { TabCalificaciones } from '@/components/perro/TabCalificaciones';
import { TabBitacora } from '@/components/perro/TabBitacora';
import { TabVeterinaria } from '@/components/perro/TabVeterinaria';
import { TabDobleCiego } from '@/components/perro/TabDobleCiego';
import { C, ESTADOS, F, colorEstado } from '@/constants/theme';
import { PERROS } from '@/data/mock';
import { useRol } from '@/lib/roles';
import { useStore } from '@/lib/store';
import { edadDe } from '@/lib/fechas';

const TABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'calendario', label: 'Calendario' },
  { id: 'calificaciones', label: 'Calificaciones' },
  { id: 'bitacora', label: 'Bitácora' },
  { id: 'dobleciego', label: 'Doble ciego' }, // solo búsqueda
  { id: 'veterinaria', label: 'Veterinaria' },
] as const;
type TabId = (typeof TABS)[number]['id'];

// Exportación estática: una página por cada perro de ejemplo.
export function generateStaticParams() {
  return PERROS.map((p) => ({ id: p.id }));
}

export default function FichaPerro() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { perro: buscar, canil: buscarCanil } = useStore();
  const { puedeEditar } = useRol();
  const { width } = useWindowDimensions();
  const [activa, setActiva] = useState<TabId>(TABS.some((t) => t.id === tab) ? (tab as TabId) : 'resumen');
  useEffect(() => {
    if (tab && TABS.some((t) => t.id === tab)) setActiva(tab as TabId);
  }, [tab]);

  const perro = buscar(id);
  const canil = perro ? buscarCanil(perro.canilId) : undefined;
  const angosto = width < 720;
  const mini = width < 400; // celulares chicos: etiquetas cortas en la cabecera
  const padX = angosto ? 16 : 32;
  const columnas = width >= 900 ? 2 : 1;
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!perro || !canil) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text style={{ fontFamily: F.display, fontSize: 28, color: C.t1 }}>Canino no encontrado</Text>
        <Btn variant="primary" label="Volver al panel" onPress={() => router.replace('/')} />
      </View>
    );
  }

  const Icon = canil.bloque === 'C' ? Claw : Paw;
  const num = String(canil.numero).padStart(2, '0');
  const titulo = Math.min(72, Math.max(40, width * 0.07));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient pointerEvents="none" colors={['rgba(245,158,11,0.07)', 'rgba(245,158,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView>
          <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: padX, paddingTop: angosto ? 16 : 24, paddingBottom: 64 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 24 }}>
              <Btn small label={mini ? '←' : '← Panel'} onPress={volver} accessibilityLabel="Volver al panel de caniles" />
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Btn small label={mini ? 'PDF' : 'Exportar PDF'} accessibilityLabel="Exportar PDF" onPress={() => router.push(`/reporte?perro=${perro.id}`)} />
                {puedeEditar ? (
                  <Btn small label={mini ? 'Editar' : 'Editar datos'} onPress={() => router.push(`/perro-editar?id=${perro.id}`)} accessibilityLabel="Editar datos, mover o dar de baja" />
                ) : (
                  !angosto && (
                    <View>
                      <Etiqueta texto="Solo lectura" />
                    </View>
                  )
                )}
              </View>
            </View>

            <Animated.View entering={FadeInUp.duration(560)} style={{ flexDirection: angosto ? 'column' : 'row', gap: 24, alignItems: angosto ? 'stretch' : 'center', paddingBottom: 32 }}>
              <LinearGradient
                colors={['#17191D', '#0E0F12']}
                style={{ width: angosto ? '100%' : 200, height: angosto ? 140 : 200, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
              >
                <Text style={{ position: 'absolute', fontFamily: F.display, fontSize: 140, lineHeight: 144, color: C.t1, opacity: 0.05 }}>{num}</Text>
                <Icon size={72} opacity={0.6} />
              </LinearGradient>
              <View style={{ flex: angosto ? undefined : 1, gap: 10 }}>
                <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2.2, color: C.t3 }}>
                  CANIL {num} · BLOQUE {canil.bloque}
                </Text>
                <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: titulo, lineHeight: titulo * 1.02, letterSpacing: -titulo * 0.02, color: C.t1 }}>{perro.nombre}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colorEstado(perro.estado) }} />
                    <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 1, color: colorEstado(perro.estado) }}>{ESTADOS[perro.estado].label.toUpperCase()}</Text>
                  </View>
                  <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t2 }}>
                    {perro.raza} · {perro.sexo} · {edadDe(perro.fechaNac)} · {perro.peso}
                  </Text>
                </View>
              </View>
            </Animated.View>

            {/* Pestañas: en celular, cuadrícula de 3 por fila (todas visibles, sin scroll horizontal escondido) */}
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
              {TABS.filter((t) => t.id !== 'dobleciego' || perro.especialidad === 'busqueda').map((t) => (
                <View key={t.id} style={angosto ? { width: '31.8%', flexGrow: 1 } : undefined}>
                  <Btn variant="tab" small={angosto} active={activa === t.id} label={t.label} onPress={() => setActiva(t.id)} />
                </View>
              ))}
            </View>

            <Animated.View key={activa} entering={FadeInUp.duration(420)}>
              {activa === 'resumen' && <TabResumen perro={perro} columnas={columnas} />}
              {activa === 'calendario' && <TabCalendario perro={perro} angosto={angosto} />}
              {activa === 'calificaciones' && <TabCalificaciones perro={perro} columnas={columnas} />}
              {activa === 'bitacora' && <TabBitacora perro={perro} />}
              {activa === 'dobleciego' && perro.especialidad === 'busqueda' && <TabDobleCiego perro={perro} />}
              {activa === 'veterinaria' && <TabVeterinaria perro={perro} columnas={angosto ? 1 : 3} />}
            </Animated.View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
