import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';
import { C, F } from '@/constants/theme';

// Campo de texto con el mismo lenguaje visual que Select (borde acento al enfocar).
export function Entrada({ style, multiline, ...props }: TextInputProps) {
  const [foco, setFoco] = useState(false);
  return (
    <TextInput
      placeholderTextColor={C.t3}
      multiline={multiline}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      style={[
        {
          minHeight: multiline ? 96 : 48,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: foco ? C.accent : C.line,
          backgroundColor: C.card2,
          color: C.t1,
          fontFamily: F.body,
          fontSize: 14,
          textAlignVertical: multiline ? 'top' : 'center',
          outlineStyle: 'none',
        } as object,
        style,
      ]}
      {...props}
    />
  );
}
