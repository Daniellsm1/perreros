import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Btn } from '@/components/ui/Btn';
import { SearchIcon } from '@/components/icons';
import { C, ESTADOS, F } from '@/constants/theme';
import type { EstadoPerro } from '@/data/types';

export type Filtro = EstadoPerro | 'todos';

interface Props { texto: string; onTexto: (t: string) => void; filtro: Filtro; onFiltro: (f: Filtro) => void }

export function SearchFilters({ texto, onTexto, filtro, onFiltro }: Props) {
  const [foco, setFoco] = useState(false);
  const opciones: { id: Filtro; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    ...(Object.keys(ESTADOS) as EstadoPerro[]).map((e) => ({ id: e, label: ESTADOS[e].label })),
  ];
  return (
    <View style={{ gap: 12, marginBottom: 8 }}>
      <View className="flex-row items-center" style={{ gap: 12, minHeight: 48, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, borderColor: foco ? C.accent : C.line, backgroundColor: C.card }}>
        <SearchIcon />
        <TextInput
          value={texto}
          onChangeText={onTexto}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          placeholder="Buscar canino por nombre o raza…"
          placeholderTextColor={C.t3}
          accessibilityLabel="Buscar canino"
          style={{ flex: 1, height: 46, fontFamily: F.body, fontSize: 15, color: C.t1, outlineStyle: 'none' } as object}
        />
        {texto ? <Btn variant="icon" small label="✕" onPress={() => onTexto('')} accessibilityLabel="Limpiar búsqueda" /> : null}
      </View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {opciones.map((o) => (
          <Btn key={o.id} variant="tab" small active={filtro === o.id} label={o.label} onPress={() => onFiltro(o.id)} />
        ))}
      </View>
    </View>
  );
}
