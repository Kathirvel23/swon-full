import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { lightTap, useReducedMotion } from '@/components/motion';
import { Colors, Elevation, Fonts, Motion, MotionSpring } from '@/constants/theme';
import { useT, type Messages } from '@/i18n';

/**
 * SWON bottom navigation — premium curved bar with a centre bulge + FAB.
 *
 * Geometry: the bar is one white SVG surface whose top edge lifts into a smooth
 * bump around the centre column. The FAB is a navy circle sitting INSIDE that
 * bump (not a button pasted over a rectangle). Both edges are single cubic
 * curves, so there are no sharp corners or jagged joins.
 *
 * Animation (reanimated): the bump breathes when the centre action is pressed,
 * the FAB rises into place on mount, tab icons get a mint pill that fades and
 * scales in, and every press has a small spring. Reduced motion renders the
 * resting state only.
 *
 * Routes are unchanged: the bar only navigates (`router.navigate`, never push),
 * so tab taps can never stack duplicate screens and Android back still leaves
 * the tab area. Which five slots exist depends on the signed-in role.
 */

export type WorkerTabKey = 'home' | 'explore' | 'work' | 'earnings' | 'profile';
export type HostTabKey = 'home' | 'opportunities' | 'workers' | 'payments' | 'profile' | 'create';
export type TabKey = WorkerTabKey | HostTabKey;
export type TabRole = 'worker' | 'host';

type TabDef = {
  key: TabKey;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
  href: string;
  label: string;
  /** the centre slot — renders as the floating action button */
  center?: boolean;
  fabIcon?: keyof typeof Ionicons.glyphMap;
  /** the FAB keeps its accessible name but prints no text under the circle */
  hideFabLabel?: boolean;
};

const workerTabs = (t: Messages): TabDef[] => [
  { key: 'home', icon: 'home-outline', iconActive: 'home', href: '/worker', label: t.nav.worker.home },
  {
    key: 'work',
    icon: 'briefcase-outline',
    iconActive: 'briefcase',
    href: '/attendance',
    label: t.nav.worker.work,
  },
  {
    key: 'explore',
    icon: 'compass-outline',
    iconActive: 'compass',
    href: '/jobs',
    label: t.nav.worker.explore,
    center: true,
    fabIcon: 'search',
  },
  {
    key: 'earnings',
    icon: 'wallet-outline',
    iconActive: 'wallet',
    href: '/earnings',
    label: t.nav.worker.earnings,
  },
  {
    key: 'profile',
    icon: 'person-outline',
    iconActive: 'person',
    href: '/worker/profile',
    label: t.nav.worker.profile,
  },
];

const hostTabs = (t: Messages): TabDef[] => [
  { key: 'home', icon: 'home-outline', iconActive: 'home', href: '/employer', label: t.nav.host.home },
  {
    // the daily workspace: posted jobs → applicants → roster → approve → pay.
    key: 'opportunities',
    icon: 'briefcase-outline',
    iconActive: 'briefcase',
    href: '/employer/jobs',
    label: t.nav.host.opportunities,
  },
  {
    // not a destination of its own — it opens job creation. The bar is five
    // items: Home · Jobs · ＋ · Payments · Profile.
    key: 'create',
    icon: 'add-outline',
    iconActive: 'add',
    href: '/employer/post',
    label: t.nav.createJob,
    center: true,
    fabIcon: 'add',
    hideFabLabel: true,
  },
  {
    key: 'payments',
    icon: 'card-outline',
    iconActive: 'card',
    href: '/employer/payments',
    label: t.nav.host.payments,
  },
  {
    key: 'profile',
    icon: 'person-outline',
    iconActive: 'person',
    href: '/employer/profile',
    label: t.nav.host.profile,
  },
];

/** Tab copy comes from the active locale, so the bar re-labels on switch. */
export function tabBarConfig(role: TabRole, t: Messages): TabDef[] {
  return role === 'host' ? hostTabs(t) : workerTabs(t);
}

// ── geometry ────────────────────────────────────────────────────────────────
const LIFT = 26; // headroom the bulge rises into, above the flat surface edge
const BAR_H = 66; // visible navigation surface
const FAB = 54;
const FAB_LABEL_W = 104; // label may be wider than the circle; neighbours keep their space
const BUMP_HALF = 76; // half-width of the bulge at the surface edge

/**
 * One continuous path: flat edge → cubic up into the bump → cubic back down →
 * flat edge → sides + bottom closed. `peak` is where the deepest part of the
 * curve sits; animating it and the half-width is the whole "breathing" effect.
 */
function bumpPath(width: number, lift: number, height: number, cx: number, halfW: number, peak: number) {
  'worklet';
  return [
    `M0 ${lift}`,
    `L${cx - halfW} ${lift}`,
    `C${cx - halfW + 30} ${lift} ${cx - 34} ${peak} ${cx} ${peak}`,
    `C${cx + 34} ${peak} ${cx + halfW - 30} ${lift} ${cx + halfW} ${lift}`,
    `L${width} ${lift}`,
    `L${width} ${height}`,
    `L0 ${height}`,
    'Z',
  ].join(' ');
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * The FAB's one-time rise plays once per app session. Every tab is its own
 * screen and therefore its own bar, so a per-mount rise made the centre button
 * appear to jump each time a tab was opened.
 */
let fabIntroPlayed = false;

/** One tab: mint pill that fades in behind the active glyph + press spring. */
function TabItem({
  tab,
  isActive,
  disabled,
  onPress,
}: {
  tab: TabDef;
  isActive: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const press = useSharedValue(1);

  const itemStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  // The bar is rendered per screen, so a per-tab indicator animation would
  // re-play on every tab switch and read as a jump. The indicator paints in
  // its final state and travels with the screen's own cross-fade instead.
  const pillStyle = useAnimatedStyle(() => ({
    opacity: isActive ? 1 : 0,
    transform: [{ scaleX: isActive ? 1 : 0.6 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: isActive, disabled }}
      testID={`tab-${tab.key}`}
      style={styles.slot}
      onPressIn={() => {
        lightTap();
        // eslint-disable-next-line react-hooks/immutability -- reanimated shared value, not React state
        if (!reduced) press.value = withSpring(0.92, MotionSpring.press);
      }}
      onPressOut={() => {
        // eslint-disable-next-line react-hooks/immutability -- reanimated shared value, not React state
        if (!reduced) press.value = withSpring(1, MotionSpring.release);
      }}
    >
      <Animated.View style={itemStyle}>
        <View style={styles.iconWrap}>
          <Animated.View style={[styles.pill, pillStyle]} pointerEvents="none" />
          <Ionicons
            name={isActive ? tab.iconActive : tab.icon}
            size={22}
            color={isActive ? Colors.light.primary : Colors.light.textMuted}
          />
        </View>
        <Text numberOfLines={1} style={[styles.label, isActive && styles.labelActive]}>
          {tab.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function TabBar({
  role,
  active,
  preview = false,
  onTabPress,
}: {
  role: TabRole;
  active: TabKey;
  /** gallery/demo mode: renders the bar without navigating */
  preview?: boolean;
  /** Fires on every real tap, including the already-active tab. */
  onTabPress?: (key: TabKey) => void;
}) {
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const tabs = tabBarConfig(role, t);
  const bottom = Math.max(insets.bottom, 8);
  // The host bar has an even number of items, so the centre button cannot sit on
  // a slot boundary: it renders inside its own slot and the surface is flat.
  const flat = role === 'host';
  const height = (flat ? 0 : LIFT) + BAR_H + bottom;
  const cx = width / 2;

  const bump = useSharedValue(0);
  const fabIn = useSharedValue(0);
  const fabPress = useSharedValue(1);

  // the FAB rises out of the surface once per session, then rests
  useEffect(() => {
    if (reduced || fabIntroPlayed) {
      fabIn.value = 1;
      return;
    }
    fabIntroPlayed = true;
    fabIn.value = withSpring(1, MotionSpring.settle);
  }, [fabIn, reduced]);

  const surfaceProps = useAnimatedProps(() => ({
    d: bumpPath(width, LIFT, height, cx, BUMP_HALF + 7 * bump.value, 2 - 2 * bump.value),
  }));
  const shadowProps = useAnimatedProps(() => ({
    d: bumpPath(width, LIFT + 2, height + 2, cx, BUMP_HALF + 7 * bump.value, 5 - 2 * bump.value),
  }));
  const fabStyle = useAnimatedStyle(() => ({
    opacity: fabIn.value,
    transform: [
      { translateY: (1 - fabIn.value) * 18 },
      { scale: (0.9 + 0.1 * fabIn.value) * fabPress.value },
    ],
  }));

  const center = tabs.find((tab) => tab.center);
  const go = (href: string) => router.navigate(href as never);

  const onCenterPress = () => {
    if (preview || !center) return;
    // The centre tab (Explore) is a FAB, so its taps never reach the row loop.
    onTabPress?.(center.key);
    // the bulge swells, settles a touch wider, then relaxes — one soft gesture
    if (!reduced) {
      bump.value = withSequence(
        withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }),
        withTiming(0.45, { duration: 260, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) }),
      );
    }
    if (active === center.key) return;
    go(center.href);
  };

  return (
    <View style={[styles.wrap, { height }]} accessibilityRole="tablist">
      {flat ? (
        <View style={styles.flatSurface} pointerEvents="none" />
      ) : (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <AnimatedPath animatedProps={shadowProps} fill="rgba(9,24,43,0.10)" />
          <AnimatedPath animatedProps={surfaceProps} fill={Colors.light.surface} />
        </Svg>
      )}

      <View style={[styles.row, { paddingBottom: bottom }, flat && styles.rowFlat]}>
        {tabs.map((tab) =>
          tab.center ? (
            flat ? (
              <Pressable
                key={tab.key}
                onPress={onCenterPress}
                disabled={preview}
                accessibilityRole="button"
                accessibilityLabel={tab.label}
                accessibilityState={{ disabled: preview }}
                testID={`tab-fab-${tab.key}`}
                hitSlop={8}
                style={({ pressed }) => [styles.slot, styles.fabSlot, pressed && styles.fabPressed]}
              >
                <View style={styles.fabInline}>
                  <Ionicons name={tab.fabIcon ?? 'add'} size={26} color={Colors.light.accentSoft} />
                </View>
                <Text style={styles.fabInlineLabel} numberOfLines={1}>
                  {tab.label}
                </Text>
              </Pressable>
            ) : (
              <View key={tab.key} style={styles.slot} />
            )
          ) : (
            <TabItem
              key={tab.key}
              tab={tab}
              isActive={tab.key === active}
              disabled={preview}
              onPress={() => {
                if (preview) return;
                onTabPress?.(tab.key);
                if (tab.key === active) return;
                bump.value = reduced
                  ? bump.value
                  : withTiming(0.5, { duration: Motion.fast }, () => {
                      bump.value = withTiming(0, { duration: Motion.sheet, easing: Easing.out(Easing.cubic) });
                    });
                go(tab.href);
              }}
            />
          ),
        )}
      </View>

      {center && !flat ? (
        <Animated.View style={[styles.fabWrap, { left: cx - FAB_LABEL_W / 2 }, fabStyle]}>
          <Pressable
            onPress={onCenterPress}
            onPressIn={() => {
              if (!reduced) fabPress.value = withSpring(0.92, MotionSpring.press);
            }}
            onPressOut={() => {
              if (!reduced) fabPress.value = withSpring(1, MotionSpring.release);
            }}
            disabled={preview}
            accessibilityRole="button"
            accessibilityLabel={center.label}
            accessibilityState={{ disabled: preview }}
            testID={`tab-fab-${center.key}`}
            hitSlop={8}
            style={styles.fab}
          >
            <Ionicons name={center.fabIcon ?? 'add'} size={26} color={Colors.light.accentSoft} />
          </Pressable>
          {center.hideFabLabel === true ? null : (
            <Text style={styles.fabLabel} numberOfLines={1}>
              {center.label}
            </Text>
          )}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  row: {
    flexDirection: 'row',
    paddingTop: LIFT,
    alignItems: 'flex-start',
  },
  /** host bar: flat surface, no bulge, so the row starts at the top edge */
  rowFlat: { paddingTop: 10 },
  flatSurface: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
  },
  fabSlot: { justifyContent: 'flex-start' },
  fabPressed: { opacity: 0.9 },
  /** the centre ＋ rendered inside its own slot rather than floating over a bulge */
  fabInline: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -18,
    ...Elevation.btn,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  iconWrap: {
    width: 46,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** the mint selection indicator — the only mint on the resting bar */
  pill: {
    position: 'absolute',
    width: 46,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.accentTint,
  },
  label: {
    marginTop: 2,
    fontSize: 10.5,
    lineHeight: 14,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  labelActive: {
    color: Colors.light.primary,
    fontFamily: Fonts.bodyBold,
  },
  fabInlineLabel: {
    marginTop: 2,
    fontSize: 10.5,
    lineHeight: 14,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  fabWrap: {
    position: 'absolute',
    top: 2,
    // wider than the button so the label is never truncated
    width: FAB_LABEL_W,
    alignItems: 'center',
  },
  fab: {
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.light.surface,
    ...Elevation.btn,
  },
  fabLabel: {
    marginTop: 4,
    fontSize: 10.5,
    lineHeight: 13,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.primary,
    textAlign: 'center',
  },
});
