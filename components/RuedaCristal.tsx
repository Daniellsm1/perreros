import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { Btn } from '@/components/ui/Btn';
import { C, F } from '@/constants/theme';

// Rueda selectora de cristal (como el selector de hora del celular): se arrastra, se toca un número
// o se usan las flechas; en escritorio también gira con la rueda del mouse.
const ALTO = 64; // alto de cada número
const VISIBLES = 3;

interface Props {
  valores: readonly number[];
  valor: number;
  onCambio: (v: number) => void;
  deshabilitada?: boolean;
  etiqueta: (v: number) => string; // texto accesible de cada número
}

export function RuedaCristal({ valores, valor, onCambio, deshabilitada, etiqueta }: Props) {
  const reduce = useReducedMotion();
  const idx = Math.max(0, valores.indexOf(valor));
  const pos = useSharedValue(idx);
  const inicio = useRef(idx);
  const actual = useRef(idx);
  const caja = useRef<View>(null);
  const max = valores.length - 1;
  const ir = (i: number) => {
    const d = Math.max(0, Math.min(max, i));
    actual.current = d;
    pos.value = withTiming(d, { duration: reduce ? 0 : 260, easing: Easing.out(Easing.cubic) });
    if (valores[d] !== valor) onCambio(valores[d]);
  };
  const irRef = useRef(ir);
  irRef.current = ir;

  useEffect(() => {
    actual.current = idx;
    pos.value = withTiming(idx, { duration: reduce ? 0 : 260, easing: Easing.out(Easing.cubic) });
  }, [idx, pos, reduce]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => !deshabilitada && Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => (inicio.current = actual.current),
        onPanResponderMove: (_e, g) => {
          pos.value = Math.max(-0.45, Math.min(max + 0.45, inicio.current - g.dy / ALTO));
        },
        onPanResponderRelease: (_e, g) => irRef.current(Math.round(inicio.current - g.dy / ALTO - g.vy * 0.25)),
        onPanResponderTerminate: () => irRef.current(Math.round(pos.value)),
      }),
    [deshabilitada, max, pos]
  );

  // Rueda del mouse (solo web): un número por gesto.
  useEffect(() => {
    if (Platform.OS !== 'web' || deshabilitada) return;
    const el = caja.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    let espera = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const ahora = Date.now();
      if (ahora - espera < 180 || Math.abs(e.deltaY) < 4) return;
      espera = ahora;
      irRef.current(actual.current + (e.deltaY > 0 ? 1 : -1));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [deshabilitada]);

  const vidrioWeb = Platform.OS === 'web' ? ({ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), 0 18px 40px rgba(0,0,0,0.45)' } as object) : null;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: deshabilitada ? 0.45 : 1 }}>
      <View
        ref={caja}
        {...pan.panHandlers}
        accessibilityRole="adjustable"
        accessibilityLabel="Tamaño de los grupos"
        accessibilityValue={{ text: etiqueta(valor) }}
        onAccessibilityAction={(e) => ir(actual.current + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        style={[
          { width: 168, height: ALTO * VISIBLES, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', backgroundColor: 'rgba(255,255,255,0.035)' },
          vidrioWeb,
          Platform.OS === 'web' ? ({ cursor: deshabilitada ? 'default' : 'grab', userSelect: 'none', touchAction: 'none' } as object) : null,
        ]}
      >
        {/* Brillo del cristal */}
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']} locations={[0, 0.5]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        {/* Franja del número elegido */}
        <View pointerEvents="none" style={{ position: 'absolute', top: ALTO, left: 10, right: 10, height: ALTO, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.45)', backgroundColor: C.accentSoft }} />
        {valores.map((v, i) => (
          <Numero key={v} i={i} pos={pos} texto={String(v)} activo={i === idx} cerca={Math.abs(i - idx) <= 1} etiqueta={etiqueta(v)} onPress={() => !deshabilitada && ir(i)} />
        ))}
        {/* Desvanecido arriba y abajo: da la curvatura de la rueda */}
        <LinearGradient pointerEvents="none" colors={['rgba(10,10,12,0.85)', 'rgba(10,10,12,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: ALTO * 0.9 }} />
        <LinearGradient pointerEvents="none" colors={['rgba(10,10,12,0)', 'rgba(10,10,12,0.85)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: ALTO * 0.9 }} />
      </View>
      <View style={{ gap: 8 }}>
        <Btn variant="icon" small label="▲" accessibilityLabel="Número anterior" disabled={deshabilitada || idx === 0} onPress={() => ir(idx - 1)} />
        <Btn variant="icon" small label="▼" accessibilityLabel="Número siguiente" disabled={deshabilitada || idx === max} onPress={() => ir(idx + 1)} />
      </View>
    </View>
  );
}

function Numero({ i, pos, texto, activo, cerca, etiqueta, onPress }: { i: number; pos: SharedValue<number>; texto: string; activo: boolean; cerca: boolean; etiqueta: string; onPress: () => void }) {
  const estilo = useAnimatedStyle(() => {
    const d = i - pos.value; // distancia al centro, en números
    const a = Math.max(-1.4, Math.min(1.4, d * 0.62)); // ángulo sobre el cilindro (rad)
    return {
      opacity: Math.max(0, 1 - Math.abs(d) * 0.5),
      transform: [{ perspective: 600 }, { translateY: ALTO + Math.sin(a) * ALTO * 1.55 }, { rotateX: `${-a}rad` }, { scale: 1 - Math.min(1, Math.abs(d)) * 0.14 }],
    };
  });
  // Solo se tocan el número del centro y sus vecinos (los lejanos están ocultos tras el desvanecido).
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: ALTO, pointerEvents: cerca ? 'auto' : 'none' }, estilo]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ selected: activo }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.display, fontSize: 36, color: activo ? C.accent : C.t2 }}>{texto}</Text>
      </Pressable>
    </Animated.View>
  );
}
