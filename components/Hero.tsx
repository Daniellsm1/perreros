import { useEffect, useState } from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Btn } from '@/components/ui/Btn';
import { C, F } from '@/constants/theme';
import { HERO_IMAGE } from '@/constants/hero';
import type { BloqueId } from '@/data/types';

const POOL = 'ABCDEFGHIJKLMNPQRSTUVWXYZ0123456789#%&@';

function useScramble(target: string) {
  const reduce = useReducedMotion();
  const [txt, setTxt] = useState(reduce ? target : target.replace(/[^-]/g, '#'));
  useEffect(() => {
    if (reduce) return;
    let f = 0;
    const per = 9;
    const done = target.length * per + 3;
    const t = setInterval(() => {
      f++;
      let out = '';
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        if (ch === '-' || f >= (i + 1) * per) out += ch;
        else out += POOL[Math.floor(Math.random() * POOL.length)];
      }
      setTxt(f >= done ? target : out);
      if (f >= done) clearInterval(t);
    }, 55);
    return () => clearInterval(t);
  }, [target, reduce]);
  return txt;
}

// Entrada de la imagen «desde el fondo hasta el frente»: llega pequeña, lejana y desenfocada por la opacidad,
// y avanza hasta su tamaño real; la foto de dentro hace un leve acercamiento (de 1.18 a 1) al mismo tiempo.
function useEntradaProfunda() {
  const reduce = useReducedMotion();
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) t.value = withTiming(1, { duration: 1600, easing: Easing.out(Easing.cubic) });
  }, [reduce, t]);
  const marco = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.value * 1.6),
    transform: [{ perspective: 1200 }, { translateY: (1 - t.value) * 28 }, { scale: 0.72 + 0.28 * t.value }],
  }));
  const foto = useAnimatedStyle(() => ({ transform: [{ scale: 1.18 - 0.18 * t.value }] }));
  return { marco, foto };
}

interface Props {
  total: number;
  disponibles: number;
  caniles: number;
  activo: BloqueId;
  onTab: (b: BloqueId) => void;
  onTrabajo: () => void; // abre el orden de trabajo del día
  onPersonal?: () => void; // solo admin: lista de personal
}

export function Hero({ total, disponibles, caniles, activo, onTab, onTrabajo, onPersonal }: Props) {
  const { width } = useWindowDimensions();
  const titulo = useScramble('K-9');
  const size = Math.min(168, Math.max(60, width * 0.12));
  // Alto proporcional para que la foto (16:9) no se recorte de más: celular ≈ 16:9, escritorio más panorámico.
  const imgH = width < 720 ? Math.round(Math.min(width - 32, 680) * 0.56) : Math.round(Math.min(560, Math.max(340, width * 0.36)));
  const entrada = useEntradaProfunda();
  const reduce = useReducedMotion();
  const pad = width < 720 ? 16 : 32;
  const enter = (i: number) => FadeInUp.duration(640).delay(60 + i * 80);

  return (
    <View style={{ paddingTop: 8, paddingBottom: 40 }}>
      {/* Imagen del hero (constants/hero.ts) con entrada desde el fondo */}
      <Animated.View style={[{ height: imgH, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, marginBottom: 32 }, HERO_IMAGE ? entrada.marco : null]}>
        {HERO_IMAGE ? (
          <>
            <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, entrada.foto]}>
              <Image source={HERO_IMAGE} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessibilityRole="image" accessibilityLabel="Dos caninos K-9: detección de explosivos e intervención" />
            </Animated.View>
            {/* Sombra inferior e izquierda para que el título se lea sobre la foto */}
            <LinearGradient pointerEvents="none" colors={['rgba(10,10,12,0)', 'rgba(10,10,12,0)', 'rgba(10,10,12,0.8)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            <LinearGradient pointerEvents="none" colors={['rgba(10,10,12,0.55)', 'rgba(10,10,12,0)']} start={{ x: 0, y: 1 }} end={{ x: 0.55, y: 0.4 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          </>
        ) : (
          <LinearGradient colors={['#17191D', '#0E0F12']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end', padding: 16 }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 1.6, color: C.t3 }}>IMAGEN DEL HERO · PRÓXIMAMENTE</Text>
          </LinearGradient>
        )}
        {/* Título dentro del hero, abajo a la izquierda; aparece cuando la imagen ya llegó al frente */}
        <Animated.Text
          entering={FadeInUp.duration(700).delay(reduce ? 0 : 900)}
          accessibilityRole="header"
          aria-label="K-9"
          style={{ position: 'absolute', left: pad, bottom: pad * 0.7, fontFamily: F.display, fontSize: size, lineHeight: size * 0.92, letterSpacing: -size * 0.03, color: C.accent, textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 24, textShadowOffset: { width: 0, height: 6 } }}
        >
          {titulo}
        </Animated.Text>
      </Animated.View>

      <Animated.Text entering={enter(3)} style={{ maxWidth: 680, fontFamily: F.body, fontSize: width < 720 ? 16 : 19, lineHeight: width < 720 ? 25 : 29, color: C.t2 }}>
        Panel de control de caniles: unidades de búsqueda y ataque, control de entrenamiento, calificaciones y seguimiento veterinario de cada canino.
      </Animated.Text>

      <Animated.View entering={enter(4)} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 8, columnGap: 16, marginTop: 24 }}>
        <Stat n={caniles} t="caniles" />
        <Sep />
        <Stat n={3} t="bloques" />
        <Sep />
        <Stat n={total} t="caninos" />
        <Sep />
        <Stat n={disponibles} t="disponibles" />
      </Animated.View>

      <Animated.View entering={enter(5)} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 32 }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['A', 'B', 'C'] as const).map((b) => (
            <Btn key={b} variant="tab" active={activo === b} label={`Bloque ${b}`} onPress={() => onTab(b)} />
          ))}
        </View>
        {/* Personal (solo admin) y orden de trabajo del día */}
        {onPersonal && <Btn label="Personal" accessibilityLabel="Personal de la unidad" onPress={onPersonal} />}
        <Btn label="Trabajo" accessibilityLabel="Trabajo: orden de trabajo del día" onPress={onTrabajo} />
      </Animated.View>
    </View>
  );
}

function Stat({ n, t }: { n: number; t: string }) {
  return (
    <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>
      <Text style={{ fontFamily: F.bodySemi, color: C.t1 }}>{n}</Text> {t}
    </Text>
  );
}
const Sep = () => <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.line }} />;
