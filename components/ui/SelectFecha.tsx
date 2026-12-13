import { useState } from 'react';
import { View } from 'react-native';
import { Select } from '@/components/ui/Select';
import { deIso, iso } from '@/lib/fechas';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Fecha con tres desplegables (día, mes, año). Ajusta el día si el mes es más corto.
// Con valor '' empieza vacía y avisa (onChange) solo cuando se eligieron los tres.
export function SelectFecha({ valor, onChange, etiqueta = 'Fecha', anios = [2026, 2027, 2028], error }: { valor: string; onChange: (v: string) => void; etiqueta?: string; anios?: number[]; error?: boolean }) {
  const d = valor ? deIso(valor) : null;
  const [parcial, setParcial] = useState<{ a: number | null; m: number | null; dia: number | null }>({ a: null, m: null, dia: null });
  const a = d ? d.getFullYear() : parcial.a;
  const m = d ? d.getMonth() : parcial.m;
  const dia = d ? d.getDate() : parcial.dia;
  const diasMes = a != null && m != null ? new Date(a, m + 1, 0).getDate() : 31;
  const poner = (na: number | null, nm: number | null, nd: number | null) => {
    if (na == null || nm == null || nd == null) return setParcial({ a: na, m: nm, dia: nd });
    onChange(iso(new Date(na, nm, Math.min(nd, new Date(na, nm + 1, 0).getDate()))));
  };
  const listaAnios = a == null || anios.includes(a) ? anios : [a, ...anios];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 0.8 }}>
        <Select etiqueta={`${etiqueta}: día`} valor={dia} error={error && dia == null} onChange={(v) => poner(a, m, v)} opciones={Array.from({ length: diasMes }, (_, i) => ({ valor: i + 1, label: String(i + 1).padStart(2, '0') }))} />
      </View>
      <View style={{ flex: 1.4 }}>
        <Select etiqueta={`${etiqueta}: mes`} valor={m} error={error && m == null} onChange={(v) => poner(a, v, dia)} opciones={MESES.map((x, i) => ({ valor: i, label: x }))} />
      </View>
      <View style={{ flex: 1 }}>
        <Select etiqueta={`${etiqueta}: año`} valor={a} error={error && a == null} onChange={(v) => poner(v, m, dia)} opciones={listaAnios.map((x) => ({ valor: x, label: String(x) }))} />
      </View>
    </View>
  );
}
