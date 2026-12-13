import type { ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { C, F } from '@/constants/theme';

// Caja de contenido con título en versalitas (mismo lenguaje visual que las tarjetas).
export function Panel({ titulo, extra, children, style }: { titulo?: string; extra?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 20, gap: 16 }, style]}>
      {(titulo || extra) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          {titulo ? <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 1.8, color: C.t3 }}>{titulo.toUpperCase()}</Text> : <View />}
          {extra}
        </View>
      )}
      {children}
    </View>
  );
}

export function Etiqueta({ texto, color = C.t3 }: { texto: string; color?: string }) {
  return (
    <View style={{ height: 24, paddingHorizontal: 8, borderWidth: 1, borderColor: color === C.t3 ? C.line : color, borderRadius: 999, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.1, color }}>{texto.toUpperCase()}</Text>
    </View>
  );
}

export function Barra({ pct, color = C.accent }: { pct: number; color?: string }) {
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t3 }}>{texto}</Text>;
}
