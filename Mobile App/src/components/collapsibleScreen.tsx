import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { Screen } from '@/components/screen';
import type { TabKey } from '@/components/TabBar';
import { Spacing } from '@/constants/theme';

/**
 * CollapsibleScreen — the shared scroll-responsive header used by My Earnings,
 * My Profile and Identity Verification.
 *
 * The navy brand header lives INSIDE the scroll view, as the first row of the
 * page, so it moves out of the way with the content instead of staying pinned:
 * scroll down and the header slides up and is gone (the content takes its
 * place — no reserved gap, nothing overlapped), scroll back up and it returns.
 * A shared-value driven fade/rise is layered on top so the hand-off reads
 * smooth rather than abrupt; both are transform/opacity only, so the JS thread
 * is never asked to re-layout and no React re-render happens while scrolling.
 *
 * Usage:
 *   <CollapsibleScreen tab="earnings" header={<BrandHeader ... />}>
 *     …page content…
 *   </CollapsibleScreen>
 */
export function CollapsibleScreen({
  header,
  children,
  tab,
  contentStyle,
  canvas = 'default',
}: {
  /** the navy brand field — rendered as the first, scrolling row */
  header: ReactNode;
  children: ReactNode;
  /** bottom tab to keep highlighted (screens that render the tab bar) */
  tab?: TabKey;
  /** extra style for the content wrapper (padding, gap) */
  contentStyle?: StyleProp<ViewStyle>;
  /** Soft UI page colour (Worker flows). Opt-in — Host keeps the default. */
  canvas?: 'default' | 'soft';
}) {
  const offset = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      offset.value = event.contentOffset.y;
    },
  });

  const headStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, 120], [1, 0.55], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(offset.value, [0, 160], [0, -12], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <Screen title="" tab={tab} hideHeader fullBleed canvas={canvas}>
      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={headStyle}>{header}</Animated.View>
        <View style={[styles.content, contentStyle]}>{children}</View>
      </Animated.ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: Spacing.six + 24 },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
});
