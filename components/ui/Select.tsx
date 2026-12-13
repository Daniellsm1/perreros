import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { C, F } from '@/constants/theme';

export interface Opcion<T extends string | number> { valor: T; label: string; nota?: string }

interface Props<T extends string | number> {
  etiqueta: string;
  valor: T | null;
  opciones: Opcion<T>[];
  onChange: (v: T) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  /** Texto accesible cuando no hay valor (por defecto «sin seleccionar», que marca un campo pendiente). */
  vacio?: string;
}

// Lista desplegable: botón que abre una hoja con las opciones (igual en celular y escritorio).
export function Select<T extends string | number>({ etiqueta, valor, opciones, onChange, placeholder = 'Seleccionar…', disabled, error, vacio = 'sin seleccionar' }: Props<T>) {
  const [abierto, setAbierto] = useState(false);
  const actual = opciones.find((o) => o.valor === valor);
  return (
    <>
      <Pressable
        disabled={disabled}
        onPress={() => setAbierto(true)}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${actual?.label ?? vacio}`}
        style={(s) => {
          const { pressed, hovered } = s as { pressed: boolean; hovered?: boolean };
          return {
            minHeight: 48,
            paddingHorizontal: 14,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: error ? C.danger : hovered || pressed ? C.accent : C.line,
            backgroundColor: pressed ? C.accentSoft : C.card2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: disabled ? 0.5 : 1,
            transform: [{ translateY: hovered && !pressed ? -2 : 0 }, { scale: pressed ? 0.98 : 1 }],
          };
        }}
      >
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: actual ? F.bodyMed : F.body, fontSize: 14, color: actual ? C.t1 : C.t3 }}>
          {actual?.label ?? placeholder}
        </Text>
        {actual?.nota ? <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: C.accent }}>{actual.nota}</Text> : null}
        <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: C.t3 }}>▾</Text>
      </Pressable>

      <Modal transparent visible={abierto} animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable onPress={() => setAbierto(false)} accessibilityLabel="Cerrar lista" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(5,5,7,0.74)' }}>
          <Pressable onPress={() => {}} accessibilityRole="none" style={{ width: '100%', maxWidth: 420, maxHeight: '80%', borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, overflow: 'hidden' }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 11, letterSpacing: 1.6, color: C.t3, padding: 20, paddingBottom: 12 }}>{etiqueta.toUpperCase()}</Text>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12, gap: 4 }}>
              {opciones.map((o) => {
                const sel = o.valor === valor;
                return (
                  <Pressable
                    key={String(o.valor)}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={o.label}
                    onPress={() => {
                      onChange(o.valor);
                      setAbierto(false);
                    }}
                    style={(s) => {
                      const { pressed, hovered } = s as { pressed: boolean; hovered?: boolean };
                      return {
                        minHeight: 48,
                        paddingHorizontal: 12,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: sel ? C.accent : hovered ? 'rgba(245,158,11,0.45)' : 'transparent',
                        backgroundColor: pressed || sel ? C.accentSoft : hovered ? C.card2 : 'transparent',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                      };
                    }}
                  >
                    <Text style={{ flex: 1, fontFamily: sel ? F.bodySemi : F.body, fontSize: 14, color: sel ? C.accent : C.t1 }}>{o.label}</Text>
                    {o.nota ? <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: sel ? C.accent : C.t3 }}>{o.nota}</Text> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

// Etiqueta de campo + control.
export function Campo({ label, children, ayuda }: { label: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 10, letterSpacing: 1.2, color: C.t3 }}>{label.toUpperCase()}</Text>
      {children}
      {ayuda ? <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.t3 }}>{ayuda}</Text> : null}
    </View>
  );
}
