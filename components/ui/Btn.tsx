import { Pressable, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { C, F } from '@/constants/theme';

// Botón único del sistema: todos los botones tienen estado hover y presionado.
type Variant = 'primary' | 'ghost' | 'icon' | 'tab';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  variant?: Variant;
  small?: boolean;
  active?: boolean; // para pestañas
  label?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

type Estado = { pressed: boolean; hovered?: boolean };

export function Btn({ variant = 'ghost', small, active, label, children, style, ...rest }: Props) {
  return (
    <Pressable
      accessibilityRole={variant === 'tab' ? 'tab' : 'button'}
      accessibilityState={variant === 'tab' ? { selected: !!active } : undefined}
      {...rest}
      style={(s) => {
        const { pressed, hovered } = s as Estado;
        const base: ViewStyle = {
          minHeight: variant === 'icon' ? undefined : small ? 40 : 48,
          width: variant === 'icon' ? (small ? 40 : 48) : undefined,
          height: variant === 'icon' ? (small ? 40 : 48) : undefined,
          paddingHorizontal: variant === 'icon' ? 0 : small ? 16 : 20,
          borderRadius: 10,
          borderWidth: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          transform: [{ translateY: hovered && !pressed ? -2 : 0 }, { scale: pressed ? 0.96 : 1 }],
          ...({ transitionDuration: '180ms', cursor: 'pointer' } as ViewStyle), // solo web
        };
        let v: ViewStyle;
        if (variant === 'primary') {
          v = {
            backgroundColor: C.accent,
            borderColor: C.accent,
            opacity: pressed ? 0.88 : 1,
            shadowColor: C.accent,
            shadowOpacity: hovered ? 0.45 : 0,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
          };
        } else {
          const hot = hovered || pressed || active;
          v = {
            backgroundColor: pressed ? C.accentSoft : C.card,
            borderColor: hot ? C.accent : C.line,
          };
        }
        return [base, v, style];
      }}
    >
      {(s) => {
        const { pressed, hovered } = s as Estado;
        if (children) return children;
        const color =
          variant === 'primary'
            ? C.bg
            : active || hovered || pressed
              ? variant === 'tab' && !active
                ? C.t1
                : C.accent
              : variant === 'tab' || variant === 'icon'
                ? C.t2
                : C.t1;
        return (
          <Text
            style={{
              color,
              fontFamily: variant === 'tab' ? F.displaySemi : F.bodySemi,
              fontSize: variant === 'icon' ? 18 : small ? 13 : 14,
              letterSpacing: 0.2,
            }}
          >
            {label}
          </Text>
        );
      }}
    </Pressable>
  );
}
