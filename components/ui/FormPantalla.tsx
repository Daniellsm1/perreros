import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn } from '@/components/ui/Btn';
import { Hoja } from '@/components/ui/Hoja';
import { C, F } from '@/constants/theme';

interface Props {
  kicker: string;
  titulo: string;
  subtitulo?: string;
  onCancelar: () => void;
  onEliminar?: () => void; // si se pasa, muestra "Eliminar" con confirmación
  textoEliminar?: string;
  pie: ReactNode; // barra fija inferior (resumen + guardar)
  children: ReactNode;
}

// Esqueleto común de los formularios (bitácora, doble ciego): cabecera, contenido y barra fija.
export function FormPantalla({ kicker, titulo, subtitulo, onCancelar, onEliminar, textoEliminar, pie, children }: Props) {
  const { width } = useWindowDimensions();
  const angosto = width < 720;
  const [borrar, setBorrar] = useState(false);
  const padX = angosto ? 16 : 32;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center', paddingHorizontal: padX, paddingTop: angosto ? 16 : 24, paddingBottom: 140, gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Btn small label="← Cancelar" onPress={onCancelar} />
              {onEliminar && <Btn small label="Eliminar" onPress={() => setBorrar(true)} />}
            </View>
            <View style={{ gap: 6, paddingVertical: 8 }}>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2, color: C.t3 }}>{kicker.toUpperCase()}</Text>
              <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: angosto ? 34 : 44, lineHeight: angosto ? 38 : 48, color: C.t1 }}>{titulo}</Text>
              {subtitulo ? <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t2 }}>{subtitulo}</Text> : null}
            </View>
            {children}
          </View>
        </ScrollView>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}>
          <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center', paddingHorizontal: padX, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 16 }}>{pie}</View>
        </View>
      </SafeAreaView>
      {onEliminar && (
        <Hoja visible={borrar} onClose={() => setBorrar(false)} titulo="¿Eliminar registro?">
          <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2, marginBottom: 16 }}>{textoEliminar ?? 'Se borrará este registro. No se puede deshacer.'}</Text>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Btn small label="Cancelar" onPress={() => setBorrar(false)} />
            <Btn small variant="primary" label="Eliminar" onPress={() => { setBorrar(false); onEliminar(); }} />
          </View>
        </Hoja>
      )}
    </View>
  );
}

/** Ancho de columna: 2 por fila en pantallas anchas, 1 en celular. */
export function useColumna() {
  const { width } = useWindowDimensions();
  return width < 720 ? '100%' : '48.6%';
}

export function SinPermiso({ texto, onVolver }: { texto: string; onVolver: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text style={{ fontFamily: F.display, fontSize: 24, color: C.t1, textAlign: 'center' }}>{texto}</Text>
      <Btn variant="primary" label="Volver" onPress={onVolver} />
    </View>
  );
}
