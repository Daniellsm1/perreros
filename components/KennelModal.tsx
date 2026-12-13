import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Btn } from '@/components/ui/Btn';
import { Claw, Paw } from '@/components/icons';
import { Dato } from '@/components/KennelCard';
import { C, ESTADOS, F, colorEstado } from '@/constants/theme';
import type { Canil, Perro } from '@/data/types';
import { edadDe } from '@/lib/fechas';

interface Props { canil: Canil | null; perros: Perro[]; rolBloque: string; onClose: () => void }

export function KennelModal({ canil, perros, rolBloque, onClose }: Props) {
  const { width } = useWindowDimensions();
  const angosto = width < 720;
  if (!canil) return null;
  const Icon = canil.bloque === 'C' ? Claw : Paw;
  const num = String(canil.numero).padStart(2, '0');
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel="Cerrar ficha" className="flex-1 items-center justify-center p-6" style={{ backgroundColor: 'rgba(5,5,7,0.74)' }}>
        <Pressable onPress={() => {}} accessibilityRole="none" style={{ width: '100%', maxWidth: 560, maxHeight: '88%', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 20, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', top: 16, right: 16, zIndex: 2 }}>
            <Btn variant="icon" label="✕" onPress={onClose} accessibilityLabel="Cerrar ficha" />
          </View>
          <LinearGradient colors={['#17191D', '#0E0F12']} style={{ height: 176, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderColor: C.line }}>
            <Text style={{ position: 'absolute', fontFamily: F.display, fontSize: 164, lineHeight: 168, color: C.t1, opacity: 0.06 }}>{num}</Text>
            <Icon size={72} opacity={0.6} />
          </LinearGradient>
          <ScrollView contentContainerStyle={{ padding: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingBottom: 16, borderBottomWidth: 1, borderColor: C.line }}>
              <Text style={{ fontFamily: F.display, fontSize: 24, color: C.t1 }}>Canil {num}</Text>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 1.2, color: C.t3 }}>BLOQUE {canil.bloque} · {rolBloque.toUpperCase()}</Text>
            </View>
            {perros.map((p, i) => (
              <View key={p.id} style={{ paddingTop: 20, marginTop: i ? 20 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <Text style={{ fontFamily: F.displaySemi, fontSize: 19, color: C.t1 }}>{p.nombre}</Text>
                  <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 0.9, color: colorEstado(p.estado) }}>● {ESTADOS[p.estado].label.toUpperCase()}</Text>
                </View>
                <Text style={{ marginTop: 6, fontFamily: F.body, fontSize: 14, color: C.t2 }}>{p.raza} · {edadDe(p.fechaNac)} · {p.sexo}</Text>
                <View style={{ marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, columnGap: 24 }}>
                  <View style={{ width: angosto ? '100%' : '45%' }}><Dato k="Peso" v={p.peso} /></View>
                  <View style={{ width: angosto ? '100%' : '45%' }}><Dato k="Última revisión" v={p.ultimaRevision} /></View>
                  <View style={{ width: '100%' }}><Dato k="Motivo de estancia / tratamiento" v={p.motivo} /></View>
                  <View style={{ width: '100%' }}><Dato k="Alergias / cuidados especiales" v={p.cuidados} /></View>
                </View>
                <View style={{ marginTop: 20 }}>
                  <Btn
                    variant="primary"
                    label={`Ver ficha completa de ${p.nombre}`}
                    onPress={() => {
                      onClose();
                      router.push(`/perro/${p.id}`);
                    }}
                  />
                </View>
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
