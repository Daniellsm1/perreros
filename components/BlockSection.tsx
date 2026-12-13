import { Text, View, type LayoutChangeEvent } from 'react-native';
import { KennelCard, alturaTarjeta } from '@/components/KennelCard';
import { Masonry } from '@/components/Masonry';
import { C, F } from '@/constants/theme';
import type { Bloque, Canil, Perro } from '@/data/types';

interface Props {
  bloque: Bloque;
  caniles: Canil[];
  perrosDe: (id: string) => Perro[];
  disponibles: number;
  columnas: number;
  gap: number;
  angosto: boolean;
  puedeEditar: boolean;
  onDetalles: (c: Canil) => void;
  onAgregar: (c: Canil) => void;
  onLayout: (e: LayoutChangeEvent) => void;
}

const rango = (cs: Canil[]) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return cs.length ? `${p(cs[0].numero)}–${p(cs[cs.length - 1].numero)}` : '';
};

export function BlockSection(props: Props) {
  const { bloque, caniles, disponibles, angosto, onLayout } = props;
  const grupos: { titulo: string; lista: Canil[] }[] =
    bloque.id === 'C'
      ? [{ titulo: `Caniles ${rango(caniles)}`, lista: caniles }]
      : [
          { titulo: 'Parte delantera', lista: caniles.filter((c) => c.ubicacion === 'delantera') },
          { titulo: 'Parte trasera', lista: caniles.filter((c) => c.ubicacion === 'trasera') },
        ];

  return (
    <View onLayout={onLayout} style={{ paddingTop: 48, paddingBottom: 8 }}>
      <View style={{ flexDirection: angosto ? 'column' : 'row', alignItems: angosto ? 'flex-start' : 'flex-end', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottomWidth: 1, borderColor: C.line }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: angosto ? 28 : 44, letterSpacing: -0.4, color: C.t1 }}>{bloque.nombre.toUpperCase()}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: C.t3 }}>
          {caniles.length} caniles · {bloque.rol.toLowerCase()} · <Text style={{ fontFamily: F.bodySemi, color: C.accent }}>{disponibles}</Text> disponibles
        </Text>
      </View>
      {grupos.map((g) => (
        <Grupo key={g.titulo} titulo={g.lista.length && bloque.id !== 'C' ? `${g.titulo} · caniles ${rango(g.lista)}` : g.titulo} lista={g.lista} {...props} />
      ))}
    </View>
  );
}

function Grupo({ titulo, lista, bloque, perrosDe, columnas, gap, puedeEditar, onDetalles, onAgregar }: Props & { titulo: string; lista: Canil[] }) {
  return (
    <View>
      <Text style={{ marginTop: 32, marginBottom: 16, fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 2.2, color: C.t3 }}>{titulo.toUpperCase()}</Text>
      {lista.length === 0 ? (
        <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t3 }}>Ningún canino coincide con la búsqueda.</Text>
      ) : (
        <Masonry
          columnas={columnas}
          gap={gap}
          items={lista.map((c) => {
            const ps = perrosDe(c.id);
            return {
              key: c.id,
              alto: alturaTarjeta(c, ps.length),
              node: (
                <KennelCard canil={c} perros={ps} rolBloque={bloque.rol} puedeEditar={puedeEditar} onDetalles={() => onDetalles(c)} onAgregar={() => onAgregar(c)} />
              ),
            };
          })}
        />
      )}
    </View>
  );
}
