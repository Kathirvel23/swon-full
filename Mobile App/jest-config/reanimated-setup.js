/**
 * Reanimated's native worklets module cannot load under Node, so any component
 * that imports `react-native-reanimated` (Button, Chip, cards, motion
 * primitives) would fail the whole suite at import time. The library's own
 * `react-native-reanimated/mock` re-imports the real initializers and fails on
 * RN 0.86, so this file supplies a minimal, dependency-free stand-in: values
 * are plain objects, animations resolve instantly, and layout animations are
 * chainable no-ops. Tests assert on rendered output, never on motion.
 */
jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const RN = require('react-native');

  const chainable = () => {
    const node = {
      duration: () => node,
      delay: () => node,
      springify: () => node,
      damping: () => node,
      stiffness: () => node,
      mass: () => node,
      build: () => ({}),
      reduceMotion: () => node,
    };
    return node;
  };

  const Animated = {
    View: RN.View,
    Text: RN.Text,
    Image: RN.Image,
    ScrollView: RN.ScrollView,
    FlatList: RN.FlatList,
    createAnimatedComponent: (Component) => Component,
  };

  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: (initial) => {
      const ref = React.useRef(null);
      if (ref.current === null) ref.current = { value: initial };
      return ref.current;
    },
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useAnimatedReaction: () => undefined,
    useAnimatedScrollHandler: () => () => undefined,
    useAnimatedRef: () => ({ current: null }),
    useDerivedValue: (fn) => ({ value: fn() }),
    useFrameCallback: () => ({ setActive: () => undefined }),
    withTiming: (value) => value,
    withSpring: (value) => value,
    withSequence: (...values) => values[values.length - 1],
    withRepeat: (value) => value,
    withDelay: (_delay, value) => value,
    withClamp: (_clamp, value) => value,
    cancelAnimation: () => undefined,
    runOnJS: (fn) => fn,
    runOnUI: (fn) => fn,
    interpolate: () => 0,
    interpolateColor: () => 'transparent',
    Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    Easing: {
      linear: (t) => t,
      ease: (t) => t,
      quad: (t) => t,
      cubic: (t) => t,
      in: (fn) => fn,
      out: (fn) => fn,
      inOut: (fn) => fn,
      bezier: () => (t) => t,
    },
    FadeIn: chainable(),
    FadeInDown: chainable(),
    FadeInUp: chainable(),
    FadeOut: chainable(),
    FadeOutDown: chainable(),
    SlideInDown: chainable(),
    SlideOutDown: chainable(),
    Layout: chainable(),
    LinearTransition: chainable(),
    CurvedTransition: chainable(),
  };
});
