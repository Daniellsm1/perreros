import { Text, View } from 'react-native';
import { Btn } from '@/components/ui/Btn';
import { C, F } from '@/constants/theme';
import { useStore } from '@/lib/store';

// Aviso flotante cuando Supabase rechaza un cambio (cupo, permisos, conexión). Los datos se recargan solos.
export function AvisoError() {
  const { error, limpiarError } = useStore();
  if (!error) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 16, alignItems: 'center', paddingHorizontal: 16 }}>
      <View accessibilityRole="alert" style={{ maxWidth: 560, width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.danger, backgroundColor: '#1A1012' }}>
        <Text style={{ flex: 1, fontFamily: F.bodyMed, fontSize: 13, lineHeight: 19, color: C.t1 }}>{error}</Text>
        <Btn small label="Cerrar" onPress={limpiarError} />
      </View>
    </View>
  );
}
