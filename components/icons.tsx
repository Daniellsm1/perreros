import Svg, { Ellipse, G, Path, Circle, Line } from 'react-native-svg';
import { C } from '@/constants/theme';

interface P { size?: number; color?: string; opacity?: number }

// Huella: perros de búsqueda (bloques A y B).
export function Paw({ size = 56, color = C.accent, opacity = 0.55 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" opacity={opacity} accessibilityElementsHidden>
      <G fill={color}>
        <Ellipse cx="13" cy="19" rx="4" ry="5.4" />
        <Ellipse cx="23" cy="14.5" rx="4.4" ry="5.8" />
        <Ellipse cx="33.5" cy="19" rx="4" ry="5.4" />
        <Path d="M23.5 22.5c-6 0-10 4.2-10 8.9 0 3.7 3.1 5.9 6.9 5.9 1.8 0 2.4-.6 3.1-.6.7 0 1.3.6 3.1.6 3.8 0 6.9-2.2 6.9-5.9 0-4.7-4-8.9-10-8.9z" />
      </G>
    </Svg>
  );
}

// Garra: perros de ataque (bloque C).
export function Claw({ size = 56, color = C.accent, opacity = 0.55 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" opacity={opacity} accessibilityElementsHidden>
      <G fill={color}>
        <Path d="M12 7c-1 7 .4 20 3.9 27 .4.9 1.7.7 1.8-.3.9-7 .2-20-2.7-26.9-.4-.9-2.9-.7-3 .2z" />
        <Path d="M23 5c-1 8 0 22 3.1 29.6.4.9 1.8.7 1.9-.3 1-8 .4-22-2-29.5-.4-.9-3-.7-3 .2z" />
        <Path d="M34 7c-1.1 7-.1 20 3.1 27 .4.9 1.7.7 1.8-.3 1-7 .5-20-1.9-26.9-.3-.9-2.9-.7-3 .2z" />
      </G>
    </Svg>
  );
}

export function SearchIcon({ size = 18, color = C.t3 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Circle cx="11" cy="11" r="7" />
      <Line x1="20" y1="20" x2="16.2" y2="16.2" />
    </Svg>
  );
}
