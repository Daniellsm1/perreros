import { View } from 'react-native';
import type { ReactNode } from 'react';
import { Reveal } from '@/components/Reveal';

// Columnas según ancho (igual que el diseño): 5 / 4 / 3 / 2 / 1.
export function columnasPara(ancho: number) {
  if (ancho > 1200) return 5;
  if (ancho > 960) return 4;
  if (ancho > 720) return 3;
  if (ancho > 480) return 2;
  return 1;
}

interface Item { key: string; alto: number; node: ReactNode }

// Reparte cada tarjeta en la columna más baja para lograr el efecto masonry.
export function Masonry({ items, columnas, gap }: { items: Item[]; columnas: number; gap: number }) {
  const cols: Item[][] = Array.from({ length: columnas }, () => []);
  const altos = new Array(columnas).fill(0);
  items.forEach((it) => {
    const i = altos.indexOf(Math.min(...altos));
    cols[i].push(it);
    altos[i] += it.alto + gap;
  });
  return (
    <View className="flex-row" style={{ gap }}>
      {cols.map((col, ci) => (
        <View key={ci} className="flex-1" style={{ gap }}>
          {col.map((it, ri) => (
            <Reveal key={it.key} delay={Math.min(40 + (ri * columnas + ci) * 45, 445)}>
              {it.node}
            </Reveal>
          ))}
        </View>
      ))}
    </View>
  );
}
