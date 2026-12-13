import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

// Aparición al hacer scroll: en web usa IntersectionObserver; en nativo anima al montar.
export function Reveal({ children, delay = 0, style }: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  const reduce = useReducedMotion();
  const ref = useRef<View>(null);
  const [visible, setVisible] = useState(Platform.OS !== 'web' || reduce);
  const p = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (visible) return;
    const el = ref.current as unknown as Element | null;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (visible) p.value = withDelay(delay, withTiming(1, { duration: 560, easing: Easing.bezier(0.2, 0.7, 0.2, 1) }));
  }, [visible, delay, p]);

  const a = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 24 }] }));

  return (
    <View ref={ref} style={style}>
      <Animated.View style={a}>{children}</Animated.View>
    </View>
  );
}
