import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, View } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Motion, MotionEasing, MotionSpring, Radius } from '@/constants/theme';
import * as Haptics from 'expo-haptics';

/**
 * Light haptic on every pressable. Skipped on web and when the OS asks for
 * reduced motion; a failure (device without a motor) is ignored.
 */
export function lightTap(): void {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

/** Heavier confirmation tick for actions that change state (apply, pay). */
export function confirmTap(): void {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
}

/**
 * Motion primitives (plan U6) — V3 motion language: skeletons on every async
 * surface, soft fade-up entrances, count-ups for money/match, all gated by
 * the system reduced-motion setting (design §2 motion + a11y factor 8).
 */

/** True when the OS (or browser) asks for reduced motion. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    try {
      const api = AccessibilityInfo as unknown as {
        isReduceMotionEnabled?: () => Promise<boolean>;
        addEventListener?: (e: string, cb: (v: boolean) => void) => { remove: () => void };
      };
      if (typeof api.isReduceMotionEnabled === 'function') {
        void api
          .isReduceMotionEnabled()
          .then((v) => {
            if (mounted) setReduced(v === true);
          })
          .catch(() => undefined);
      }
      if (typeof api.addEventListener === 'function') {
        const sub = api.addEventListener('reduceMotionChanged', (v: boolean) => {
          if (mounted) setReduced(v === true);
        });
        return () => {
          mounted = false;
          sub.remove();
        };
      }
    } catch {
      /* platform without the API — default to motion on */
    }
    return () => {
      mounted = false;
    };
  }, []);
  return reduced;
}

/** Design §3 Skeleton — pulsing placeholder block; static under reduced motion. */
export function Skeleton({
  width,
  height = 16,
  radius = Radius.sm,
  style,
}: {
  width: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0.55);
  useEffect(() => {
    if (reduced) {
      pulse.value = 0.7;
      return;
    }
    pulse.value = withRepeat(withTiming(1, { duration: 850 }), -1, true);
    return undefined;
  }, [reduced, pulse]);
  const animated = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius, backgroundColor: Colors.light.line },
        animated,
        style,
      ]}
    />
  );
}

/** Stack of skeleton lines — the standard list/card loading state. */
export function SkeletonLines({ lines = 3, gap = 8 }: { lines?: number; gap?: number }) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </View>
  );
}

/** Fade-up entrance for cards entering the viewport (skipped under reduced motion). */
export function Enter({
  children,
  delay = 0,
  duration = 240,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  /** entrance length in ms (240 = snappy default; longer reads softer) */
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  // Keep the element type stable across the async reduced-motion resolution.
  // Switching between <View> and <Animated.View> would remount this entire
  // subtree (including a focused TextInput) — on Android that blurs the field
  // and closes the keyboard. Toggling `entering` honors reduced motion without
  // ever changing the component type.
  return (
    <Animated.View
      entering={reduced ? undefined : FadeInDown.duration(duration).delay(delay)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Count-up for money/match figures: animates 0 → target once on mount,
 * instantly under reduced motion. Returns the current frame value.
 */
export function useCountUp(target: number, duration = 750): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduced) return undefined;
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);
  return reduced ? target : value;
}

/**
 * Standard press motion (Phase 1): a short damped scale-down on touch and a
 * spring release. Runs on the UI thread via reanimated, and is skipped
 * entirely when the OS asks for reduced motion.
 */
export function usePressScale({
  scale = 0.97,
  disabled = false,
}: {
  /** how far the surface dips; 0.97 buttons, 0.985 cards */
  scale?: number;
  disabled?: boolean;
} = {}) {
  const reduced = useReducedMotion();
  const value = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: value.value }] }));

  const onPressIn = () => {
    if (reduced || disabled) return;
    // eslint-disable-next-line react-hooks/immutability -- reanimated shared value, not React state
    value.value = withTiming(scale, {
      duration: Motion.fast,
      easing: Easing.out(Easing.quad),
    });
  };
  const onPressOut = () => {
    if (reduced || disabled) return;
    // eslint-disable-next-line react-hooks/immutability -- reanimated shared value, not React state
    value.value = withSpring(1, MotionSpring.release);
  };

  return { style, onPressIn, onPressOut };
}

/** `Pressable` with an animated style — needed wherever press drives motion. */
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable with the app-wide press feedback built in.
 *
 * `style` must be a plain style object/array, not the `({ pressed }) => ...`
 * form: reanimated's animated component drops function styles on web, which
 * leaves the surface unstyled. Pass the pressed look through `pressedStyle`
 * instead and this component manages the pressed state itself.
 */
export function PressableScale({
  children,
  style,
  pressedStyle,
  scale,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** applied while the surface is held down (usually opacity) */
  pressedStyle?: StyleProp<ViewStyle>;
  scale?: number;
  children?: ReactNode;
}) {
  const [pressed, setPressed] = useState(false);
  const press = usePressScale({ scale, disabled: !!disabled });
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        setPressed(true);
        press.onPressIn();
        if (!disabled) lightTap();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        press.onPressOut();
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, pressed && pressedStyle, press.style]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Screen-content entrance for the tab routes: the content settles in with a
 * small horizontal shift while the native stack cross-fades. The tab bar is
 * deliberately left out of this wrapper so navigation chrome never moves.
 */
export function useScreenEnter(direction: number, enabled: boolean) {
  const reduced = useReducedMotion();
  const offset = useSharedValue(enabled && !reduced ? direction * 22 : 0);
  const fade = useSharedValue(enabled && !reduced ? 0.55 : 1);
  useEffect(() => {
    if (!enabled || reduced) {
      offset.value = 0;
      fade.value = 1;
      return;
    }
    offset.value = withTiming(0, {
      duration: Motion.screen,
      easing: Easing.bezier(...MotionEasing.standard),
    });
    fade.value = withTiming(1, {
      duration: Motion.screen,
      easing: Easing.bezier(...MotionEasing.out),
    });
  }, [enabled, reduced, offset, fade]);
  return useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    opacity: fade.value,
  }));
}

