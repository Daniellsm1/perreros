import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Btn } from '@/components/ui/Btn';
import { Claw, Paw } from '@/components/icons';
import { C, ESTADOS, F, colorEstado } from '@/constants/theme';
import type { Canil, Perro } from '@/data/types';
import { edadCorta } from '@/lib/fechas';

export const DUAL_EXTRA = 96;
export const alturaTarjeta = (canil: Canil, n: number) => canil.altura + (n === 2 ? DUAL_EXTRA : 0);

interface Props {
  canil: Canil;
  perros: Perro[];
  rolBloque: string;
  puedeEditar: boolean;
  onDetalles: () => void;
  onAgregar: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function KennelCard({ canil, perros, rolBloque, puedeEditar, onDetalles, onAgregar }: Props) {
  const [girada, setGirada] = useState(false);
  const [hover, setHover] = useState(false);
  const rot = useSharedValue(0);
  const Icon = canil.bloque === 'C' ? Claw : Paw;
  const dual = perros.length === 2;
  const vacio = perros.length === 0;
  const d0 = perros[0];
  const h = alturaTarjeta(canil, perros.length);
  const puedeAgregar = puedeEditar && canil.capacidad > perros.length;

  const girar = () => {
    const next = !girada;
    setGirada(next);
    rot.value = withTiming(next ? 180 : 0, { duration: 500, easing: Easing.bezier(0.2, 0.7, 0.2, 1) });
  };

  const frente = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${rot.value}deg` }] }));
  const dorso = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${rot.value + 180}deg` }] }));

  const cara: ViewStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backfaceVisibility: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: C.card,
  };
  const sombra: ViewStyle =
    Platform.OS === 'web'
      ? { boxShadow: hover ? '0 2px 2px rgba(0,0,0,.3), 0 22px 46px -22px rgba(0,0,0,.9)' : '0 2px 2px rgba(0,0,0,.3), 0 16px 40px -24px rgba(0,0,0,.8)' }
      : { elevation: 4 };

  return (
    <View style={{ height: h }} testID={`canil-${canil.id}`}>
      {/* Frente */}
      <Animated.View style={[cara, sombra, frente, { borderColor: hover ? 'rgba(245,158,11,0.45)' : C.line, pointerEvents: girada ? 'none' : 'auto', zIndex: girada ? 0 : 1 }]}>
        <Pressable
          onPress={girar}
          onHoverIn={() => setHover(true)}
          onHoverOut={() => setHover(false)}
          accessibilityRole="button"
          accessibilityLabel={`Canil ${pad(canil.numero)}, bloque ${canil.bloque} — ver resumen`}
          style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, padding: 16, paddingBottom: 8 }}>
            <View style={{ gap: 4 }}>
              <Text style={{ fontFamily: F.displaySemi, fontSize: 15, letterSpacing: 0.9, color: C.t1 }}>CANIL {pad(canil.numero)}</Text>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.6, color: C.t3 }}>BLOQUE {canil.bloque}</Text>
            </View>
            {dual ? <Pill text="2 caninos" /> : d0 ? <Chip perro={d0} /> : <Pill text="Vacío" />}
          </View>

          <LinearGradient
            colors={['#16181C', '#0E0F12']}
            style={{ flex: 1, minHeight: 96, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, overflow: 'hidden' }}
          >
            <Text
              aria-hidden
              style={{ position: 'absolute', fontFamily: F.display, fontSize: dual ? 88 : 128, lineHeight: dual ? 92 : 132, letterSpacing: -4, color: C.t1, opacity: 0.045 }}
            >
              {pad(canil.numero)}
            </Text>
            {dual ? (
              perros.map((p, i) => (
                <View key={p.id} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'stretch', borderLeftWidth: i ? 1 : 0, borderColor: C.line }}>
                  <Icon size={40} />
                  <Text numberOfLines={1} style={{ fontFamily: F.bodySemi, fontSize: 11, color: C.t2, maxWidth: '90%' }}>{p.nombre}</Text>
                </View>
              ))
            ) : (
              <Icon size={56} opacity={vacio ? 0.25 : 0.55} />
            )}
            <Text style={{ position: 'absolute', right: 16, bottom: 8, fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1, color: C.t3, opacity: 0.7 }}>GIRAR ⟳</Text>
          </LinearGradient>

          <View style={{ padding: 16, gap: 8 }}>
            {dual ? (
              perros.map((p) => <Ocupante key={p.id} perro={p} />)
            ) : d0 ? (
              <>
                <Text numberOfLines={1} style={{ fontFamily: F.displaySemi, fontSize: 19, color: C.t1, letterSpacing: -0.2 }}>{d0.nombre}</Text>
                <Text numberOfLines={1} style={{ fontFamily: F.body, fontSize: 13, color: C.t2 }}>{d0.raza} · {d0.sexo}</Text>
              </>
            ) : (
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>Canil sin asignar</Text>
            )}
          </View>
        </Pressable>
      </Animated.View>

      {/* Dorso */}
      <Animated.View style={[cara, sombra, dorso, { backgroundColor: C.card2, borderColor: C.line, paddingVertical: 16, paddingHorizontal: 16, pointerEvents: girada ? 'auto' : 'none', zIndex: girada ? 1 : 0 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, paddingBottom: 16, borderBottomWidth: 1, borderColor: C.line }}>
          <View>
            <Text style={{ fontFamily: F.displaySemi, fontSize: 18, color: C.t1 }}>Canil {pad(canil.numero)}</Text>
            <Text style={{ marginTop: 8, fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.2, color: C.accent }}>BLOQUE {canil.bloque} · {rolBloque.toUpperCase()}</Text>
          </View>
          <Btn variant="icon" small label="⟲" onPress={girar} accessibilityLabel="Volver al frente" />
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 16, gap: 16 }} showsVerticalScrollIndicator={false}>
          {perros.map((p, i) => (
            <View key={p.id} style={{ gap: 8, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontFamily: F.displaySemi, fontSize: 16, color: C.t1 }}>{p.nombre}</Text>
                <Chip perro={p} />
              </View>
              <Dato k="Especialidad" v={rolBloque} />
              <Dato k="Raza · edad" v={`${p.raza} · ${edadCorta(p.fechaNac)}`} />
              <Dato k="Cuidados" v={p.cuidados} />
            </View>
          ))}
          {vacio && <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t3 }}>Sin caninos asignados.</Text>}
        </ScrollView>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8 }}>
          {!vacio && <Btn variant="primary" small label="Ver detalles" onPress={onDetalles} style={{ flexGrow: 1 }} />}
          {puedeAgregar && <Btn small label={perros.length ? '+ 2.º canino' : '+ Asignar'} onPress={onAgregar} style={{ flexGrow: 1 }} />}
          <Btn small label="Volver" onPress={girar} style={{ flexGrow: 1 }} />
        </View>
      </Animated.View>
    </View>
  );
}

function Chip({ perro }: { perro: Perro }) {
  const c = colorEstado(perro.estado);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c, borderWidth: 3, borderColor: c + '33' }} />
      <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 0.9, color: c }}>{ESTADOS[perro.estado].label.toUpperCase()}</Text>
    </View>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <View style={{ height: 24, paddingHorizontal: 8, borderWidth: 1, borderColor: C.line, borderRadius: 999, justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.2, color: C.t3 }}>{text.toUpperCase()}</Text>
    </View>
  );
}

function Ocupante({ perro }: { perro: Perro }) {
  const c = colorEstado(perro.estado);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
      <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.t1 }}>{perro.nombre}</Text>
      <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.body, fontSize: 12, color: C.t3 }}>{perro.raza}</Text>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 0.6, color: c }}>{ESTADOS[perro.estado].label.toUpperCase()}</Text>
    </View>
  );
}

export function Dato({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.2, color: C.t3 }}>{k.toUpperCase()}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.t1 }}>{v}</Text>
    </View>
  );
}
