import { useMemo, useState } from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn } from '@/components/ui/Btn';
import { SinPermiso } from '@/components/ui/FormPantalla';
import { C, F } from '@/constants/theme';
import { exportarPdf } from '@/lib/exportar';
import { reporteHtml } from '@/lib/reporte';
import { useStore } from '@/lib/store';

// Vista previa del reporte del canino + exportar a PDF (lo puede usar cualquier rol: es solo lectura).
export default function Reporte() {
  const { perro: perroId } = useLocalSearchParams<{ perro: string }>();
  const { perro: buscar, canil: buscarCanil, evaluacionesDe, bitacoraDe, vetDe, dobleCiegoDe } = useStore();
  const { width } = useWindowDimensions();
  const [estado, setEstado] = useState('');
  const perro = buscar(perroId);
  const canil = perro ? buscarCanil(perro.canilId) : undefined;
  const html = useMemo(
    () =>
      perro && canil
        ? reporteHtml({ perro, canil, evaluaciones: evaluacionesDe(perro.id), bitacora: bitacoraDe(perro.id), vet: vetDe(perro.id), dobleCiego: dobleCiegoDe(perro.id) })
        : '',
    [perro, canil, evaluacionesDe, bitacoraDe, vetDe, dobleCiegoDe]
  );
  const volver = () => (router.canGoBack() ? router.back() : router.replace(perro ? `/perro/${perro.id}` : '/'));
  if (!perro || !canil) return <SinPermiso texto="Canino no encontrado" onVolver={volver} />;

  const exportar = async () => {
    setEstado('Abriendo el diálogo de impresión…');
    try {
      await exportarPdf(html);
      setEstado('En el diálogo elige «Guardar como PDF».');
    } catch {
      setEstado('No se pudo abrir el diálogo de impresión.');
    }
  };
  const angosto = width < 720;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={{ width: '100%', maxWidth: 1000, alignSelf: 'center', paddingHorizontal: angosto ? 16 : 32, paddingVertical: 16, gap: 12, flexDirection: angosto ? 'column' : 'row', alignItems: angosto ? 'stretch' : 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <Btn small label="← Ficha" onPress={volver} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 1.6, color: C.t3 }}>REPORTE PDF</Text>
              <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 22, color: C.t1 }}>{perro.nombre}</Text>
            </View>
          </View>
          <Btn variant="primary" label="Imprimir / Guardar PDF" onPress={exportar} />
        </View>
        {estado ? <Text style={{ textAlign: 'center', fontFamily: F.body, fontSize: 13, color: C.t2, paddingBottom: 8 }}>{estado}</Text> : null}
        {Platform.OS === 'web' ? (
          <View style={{ flex: 1, width: '100%', maxWidth: 1000, alignSelf: 'center', paddingHorizontal: angosto ? 8 : 32, paddingBottom: 16 }}>
            <iframe title={`Vista previa del reporte de ${perro.nombre}`} srcDoc={html} style={{ flex: 1, width: '100%', height: '100%', border: 0, borderRadius: 12, background: '#fff' }} />
          </View>
        ) : (
          <View style={{ padding: 24 }}>
            <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
              El reporte incluye datos, calificaciones con radar y evolución, fortalezas y debilidades, bitácora, doble ciego y control veterinario. Toca «Imprimir / Guardar PDF».
            </Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
