import { useEffect, useRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useReducedMotion } from '@/components/motion';
import { Colors, Fonts, Spacing } from '@/constants/theme';

/**
 * SWON splash — the "O takes a lap" reveal.
 *
 *   0.00s  the O enters SMALL (0.28) and grows toward the viewer
 *   0.50s  it punches past its final size (3.2) — the "in front of you" beat
 *   0.74s  it retreats into its slot while the lap closes
 *   1.10s  O lands: correct orientation, in its exact slot → real SWON lockup
 *   1.26s  the row recentres, SW slides in from the left
 *   1.76s  N lands with the tagline, then the lockup settles 2%
 *   → 2.45s the overlay starts leaving: the teal field fades while the lockup
 *     grows 1.0 → 1.04, so the brand leaves by coming toward you
 *
 * The entrance is the owner-picked ZOOM-IN (2026-10-30), tuned side by side with
 * `splash-zoom-preview.html`: grow → punch → retreat is ONE 1.1s move, with the
 * spin running across the whole of it so the lap closes exactly as the mark
 * lands. Do not re-split it into "zoom first, then spin" — that reads as two
 * beats. Nor should the mark travel much past 3.2x: at that size the ring's
 * middle starts to read as a blob and the lap's motion is lost.
 *
 * There is no spinner and no dot row: the brand IS the loader. If the app is
 * still booting 2.1s in, the O keeps turning slowly (4.4s per lap) until it is
 * ready, so a slow cold start looks deliberate instead of stalled.
 *
 * The artwork is one flat PNG, so `scripts/slice-wordmark.py` cuts it into
 * SW / O / N. Every slice keeps the full 323px canvas height, so vertical
 * alignment (the O mark is taller than the cap height) comes from the art, and
 * the widths are fractions of the same ink box — the final frame is the
 * untouched wordmark, letter spacing included. The O is cut tight to its ink so
 * it rotates about its own centre.
 *
 * Reduced motion jumps straight to the final lockup. This overlay never delays
 * hydration/routing — the app boots underneath it.
 */

const SW = require('../../assets/brand/letters/sw.png');
const O = require('../../assets/brand/letters/o.png');
const N = require('../../assets/brand/letters/n.png');

// From `python scripts/slice-wordmark.py` (source: swon-wordmark-light.png,
// 1119x323, ink 39..1079). 541 + 254 + 246 = 1041 px across the ink box.
const LOCKUP_H = 52;
const LOCKUP_W = LOCKUP_H * (1041 / 323);
const O_CENTRE = 0.641691; // where the O's centre sits, as a fraction of the lockup
/** px the row starts shifted left so the lone O is dead centre on screen. */
const O_HOME_OFFSET = LOCKUP_W * (O_CENTRE - 0.5);

const PARTS = [
  { key: 'sw', src: SW, width: LOCKUP_W * 0.519693 },
  { key: 'o', src: O, width: LOCKUP_W * 0.243996 },
  { key: 'n', src: N, width: LOCKUP_W * 0.236311 },
] as const;

/** One slot of the lockup: width is a fraction of the artwork's ink box. */
const box = (width: number) => ({ width, height: LOCKUP_H });

const EASE_OUT = Easing.out(Easing.cubic);
const EASE_SPIN = Easing.inOut(Easing.cubic);
/** The zoom-in curve from the preview file: even, no overshoot on the way out. */
const EASE_ZOOM = Easing.bezier(0.42, 0.1, 0.5, 1);

/** The sequence lands at ~1.9s; the overlay holds a beat, then leaves. */
const MIN_VISIBLE_MS = 2850;
const FADE_MS = 320;
/** Boots slower than this and the O takes over as the loader. */
const ORBIT_FROM_MS = 2100;
const ORBIT_LAP_MS = 4400;

export function SplashScreen({
  ready,
  onHidden,
}: {
  /** app initialisation complete (fonts loaded + session hydrated) */
  ready: boolean;
  /** called after the exit transition finishes, so the host can unmount us */
  onHidden: () => void;
}) {
  const reduced = useReducedMotion();

  const popScale = useSharedValue(0.28); // the O growing toward the viewer, then settling
  const popY = useSharedValue(6); // its slight lift while it travels
  const popAlpha = useSharedValue(0); // it fades in over the first ~110ms
  const spin = useSharedValue(0); // 0 → 1 = the opening lap
  const orbit = useSharedValue(0); // 0 → 1 = one slow keep-alive lap
  const glow = useSharedValue(0); // mint halo behind the O
  const swIn = useSharedValue(0); // SW uncovered from the left
  const nIn = useSharedValue(0); // N uncovered from the right
  const shift = useSharedValue(1); // row offset: 1 = O centred, 0 = lockup centred
  const tag = useSharedValue(0);
  const settle = useSharedValue(0); // the 2% bounce as the O lands in its slot
  const root = useSharedValue(1); // exit fade

  const mountAt = useRef(0);
  const exited = useRef(false);
  const orbiting = useRef(false);

  // ---- the timeline ----
  useEffect(() => {
    mountAt.current = Date.now();
    if (reduced) {
      popScale.value = 1;
      popY.value = 0;
      popAlpha.value = 1;
      spin.value = 1;
      glow.value = 0;
      swIn.value = 1;
      nIn.value = 1;
      shift.value = 0;
      tag.value = 1;
      settle.value = 1;
      return;
    }

    // ZOOM-IN entrance (owner-picked, 2026-10-30). Four segments of one 1.1s
    // move, lifted from splash-zoom-preview.html so the two stay identical:
    //   small → grows → punches past final size → retreats into the slot
    // The spin runs over the whole 1.1s, so the lap closes exactly as the mark
    // lands. Segment lengths are the preview's offsets (0 / .1 / .5 / .74 / 1).
    popAlpha.value = withTiming(1, { duration: 110, easing: EASE_ZOOM });
    popScale.value = withSequence(
      withTiming(0.7, { duration: 130, easing: EASE_ZOOM }),
      withTiming(3.2, { duration: 520, easing: EASE_ZOOM }),
      withTiming(1.85, { duration: 312, easing: EASE_ZOOM }),
      withTiming(1, { duration: 338, easing: EASE_ZOOM }),
    );
    popY.value = withSequence(
      withTiming(4, { duration: 130, easing: EASE_ZOOM }),
      withTiming(-7, { duration: 520, easing: EASE_ZOOM }),
      withTiming(-4, { duration: 312, easing: EASE_ZOOM }),
      withTiming(0, { duration: 338, easing: EASE_ZOOM }),
    );
    spin.value = withTiming(1, { duration: 1300, easing: EASE_SPIN });
    glow.value = withDelay(
      700,
      withSequence(
        withTiming(1, { duration: 400, easing: EASE_OUT }),
        withTiming(0, { duration: 500, easing: EASE_OUT }),
      ),
    );
    shift.value = withDelay(600, withTiming(0, { duration: 850, easing: EASE_OUT }));
    swIn.value = withDelay(900, withTiming(1, { duration: 740, easing: EASE_OUT }));
    nIn.value = withDelay(1350, withTiming(1, { duration: 740, easing: EASE_OUT }));
    // Tagline rides in with the last letter, so it is on screen long enough to
    // actually be read before the exit.
    tag.value = withDelay(1500, withTiming(1, { duration: 700, easing: EASE_OUT }));
    // Landed, not faded: settle 2% the instant the lap closes.
    settle.value = withDelay(2080, withTiming(1, { duration: 300, easing: EASE_OUT }));
  }, [reduced, popScale, popY, popAlpha, spin, glow, swIn, nIn, shift, tag, settle]);

  // ---- keep-alive: the brand is the loader ----
  // Slow continuous rotation, only when the app is genuinely not ready yet. Each
  // cycle is a full extra turn, so the 1 → 0 wrap is 360° of travel and leaves
  // no visible seam on a mark that is not rotationally symmetric.
  useEffect(() => {
    if (reduced || ready || orbiting.current) return;
    const t = setTimeout(() => {
      if (orbiting.current) return;
      orbiting.current = true;
      orbit.value = withRepeat(
        withTiming(1, { duration: ORBIT_LAP_MS, easing: Easing.linear }),
        -1,
        false,
      );
    }, ORBIT_FROM_MS);
    return () => clearTimeout(t);
  }, [ready, reduced, orbit]);

  // ---- exit: once the app is ready AND the sequence has played ----
  // Time-based (no setState): waits out the remaining sequence, then runs the
  // ~200ms hand-off. Reduced motion skips the wait.
  useEffect(() => {
    if (!ready || exited.current) return;
    const minMs = reduced ? 0 : MIN_VISIBLE_MS;
    const wait = Math.max(0, minMs - (Date.now() - mountAt.current));
    const t = setTimeout(() => {
      if (exited.current) return;
      exited.current = true;
      root.value = withTiming(0, { duration: FADE_MS, easing: EASE_OUT }, (finished) => {
        if (finished) runOnJS(onHidden)();
      });
    }, wait);
    return () => clearTimeout(t);
  }, [ready, reduced, root, onHidden]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: root.value }));
  const lockupStyle = useAnimatedStyle(() => ({
    // settle: 1.02 → 1 on landing. exit: 1 → 1.04 as the field fades, so the
    // brand comes toward the viewer instead of shrinking like a dismissed dialog.
    transform: [{ scale: (1.02 - 0.02 * settle.value) * (1.04 - 0.04 * root.value) }],
  }));
  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -O_HOME_OFFSET * shift.value }],
  }));
  // The O's pop and its lap are separate views so the travel never shows up as
  // a wobble in the rotation. Scale runs 0.28 → 3.2 → 1 and lift 6 → -7 → 0.
  const oPopStyle = useAnimatedStyle(() => ({
    opacity: popAlpha.value,
    transform: [{ translateY: popY.value }, { scale: popScale.value }],
  }));
  const oSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(spin.value + orbit.value) * 360}deg` }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 0.88 + 0.24 * glow.value }],
  }));
  const swStyle = useAnimatedStyle(() => ({
    opacity: swIn.value,
    transform: [{ translateX: (1 - swIn.value) * -26 }],
  }));
  const nStyle = useAnimatedStyle(() => ({
    opacity: nIn.value,
    transform: [{ translateX: (1 - nIn.value) * 26 }],
  }));
  const tagStyle = useAnimatedStyle(() => ({
    opacity: tag.value,
    transform: [{ translateY: (1 - tag.value) * 8 }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]} pointerEvents="auto">
      <View style={styles.center}>
        <Animated.View style={[styles.lockup, lockupStyle]}>
          <Animated.View style={[styles.row, rowStyle]} accessibilityLabel="SWON">
            <Animated.View style={[box(PARTS[0].width), swStyle]}>
              <Image source={PARTS[0].src} resizeMode="contain" style={styles.piece} />
            </Animated.View>

            <Animated.View style={[styles.oSlot, box(PARTS[1].width), oPopStyle]}>
              <Animated.View style={[styles.glow, glowStyle]} pointerEvents="none">
                <Svg width="100%" height="100%">
                  <Defs>
                    <RadialGradient id="swonGlow" cx="50%" cy="50%" r="50%">
                      <Stop offset="0" stopColor={Colors.light.accentSoft} stopOpacity={0.4} />
                      <Stop offset="0.55" stopColor={Colors.light.accentSoft} stopOpacity={0.14} />
                      <Stop offset="1" stopColor={Colors.light.accentSoft} stopOpacity={0} />
                    </RadialGradient>
                  </Defs>
                  <Circle cx="50%" cy="50%" r="50%" fill="url(#swonGlow)" />
                </Svg>
              </Animated.View>
              <Animated.View style={[styles.piece, oSpinStyle]}>
                <Image source={PARTS[1].src} resizeMode="contain" style={styles.piece} />
              </Animated.View>
            </Animated.View>

            <Animated.View style={[box(PARTS[2].width), nStyle]}>
              <Image source={PARTS[2].src} resizeMode="contain" style={styles.piece} />
            </Animated.View>
          </Animated.View>
        </Animated.View>

        <Animated.View style={tagStyle}>
          <Text style={styles.tagline}>Find work. Build trust. Get paid.</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: Colors.light.primaryDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockup: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    width: LOCKUP_W,
    height: LOCKUP_H,
  },
  oSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  piece: {
    width: '100%',
    height: '100%',
  },
  glow: {
    position: 'absolute',
    width: 140,
    height: 140,
  },
  tagline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.2,
    color: 'rgba(255,255,255,0.92)',
  },
});
