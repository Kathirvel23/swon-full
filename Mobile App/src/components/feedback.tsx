import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui';
import { ProgressRing } from '@/components/marketplace';
import { Colors, Elevation, Fonts, Motion, Radius, Spacing, TypeScale } from '@/constants/theme';

/**
 * Feedback & data-viz set (UI_UX_DESIGN.md §3, batch U3c): Sheet (bottom
 * overlay), Toast, Timeline, CountdownRing, EarningsChart. Pure token
 * colours — the five loading/empty/offline states land in U8.
 */

/**
 * Design §3 Sheet — modal bottom sheet, rounded top, grab handle.
 *
 * Reanimated rather than RN's `animationType="slide"` (which slid the whole
 * window and snapped the backdrop): the card springs up, the scrim fades, the
 * content scrolls inside a capped height, and the card keeps clear of the
 * gesture bar and of the keyboard.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const translateY = useSharedValue(640);
  const scrim = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      scrim.value = withTiming(1, { duration: 180 });
      translateY.value = withSpring(0, { damping: 26, stiffness: 260, mass: 0.9 });
      return;
    }
    if (mounted) {
      scrim.value = withTiming(0, { duration: 150 });
      translateY.value = withTiming(640, { duration: 180 }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[styles.backdrop, scrimStyle]}>
          <Pressable
            style={styles.fill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close sheet"
          />
        </Animated.View>
        <Animated.View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.three) + Spacing.two }, cardStyle]}
          accessibilityViewIsModal
        >
          <View style={styles.grab} />
          {title ? (
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <IconButton name="close" accessibilityLabel="Close" onPress={onClose} size={20} />
            </View>
          ) : null}
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetBody}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Design §3 Toast — transient confirmation strip (top, below header). */
export function Toast({
  message,
  tone = 'green',
  actionLabel,
  onAction,
}: {
  message: string;
  tone?: 'green' | 'coral' | 'blue';
  actionLabel?: string;
  onAction?: () => void;
}) {
  const bg = tone === 'green' ? Colors.light.success : tone === 'coral' ? Colors.light.danger : Colors.light.info;
  const border = tone === 'green' ? Colors.light.green : tone === 'coral' ? Colors.light.coral : Colors.light.blue;
  return (
    <Animated.View
      entering={FadeInDown.duration(Motion.base)}
      accessibilityRole="alert"
      accessibilityLabel={message}
      style={[styles.toast, { backgroundColor: `${bg}14`, borderColor: border }]}
    >
      <Text style={styles.toastText}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" style={styles.toastAction}>
          <Text style={[styles.toastActionText, { color: border }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

/** Design §3 Timeline — vertical event rail with completed/current/future nodes. */
export function Timeline({
  items,
}: {
  items: { label: string; time?: string; state: 'done' | 'current' | 'future' }[];
}) {
  return (
    <View style={styles.timeline}>
      {items.map((it, i) => {
        const isLast = i === items.length - 1;
        const dotColor =
          it.state === 'done' ? Colors.light.primary : it.state === 'current' ? Colors.light.orange : Colors.light.line;
        const textColor = it.state === 'future' ? Colors.light.textMuted : Colors.light.text;
        return (
          <View key={it.label + i} style={styles.tlRow}>
            <View style={styles.tlRail}>
              <View style={[styles.tlDot, { backgroundColor: dotColor }]} />
              {!isLast ? <View style={styles.tlLine} /> : null}
            </View>
            <View style={styles.tlContent}>
              <Text style={[styles.tlLabel, { color: textColor }]}>{it.label}</Text>
              {it.time ? <Text style={styles.tlTime}>{it.time}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Design §3 CountdownRing — ProgressRing centre carrying the time left. */
export function CountdownRing({
  remaining,
  percent,
  label,
  size = 72,
}: {
  remaining: string;
  percent: number;
  label?: string;
  size?: number;
}) {
  const color = percent < 25 ? Colors.light.coral : Colors.light.orange;
  return (
    <View style={styles.countWrap}>
      <ProgressRing percent={percent} size={size} stroke={7} color={color}>
        <Text style={[styles.countText, { fontSize: Math.round(size * 0.22) }]}>{remaining}</Text>
      </ProgressRing>
      {label ? <Text style={styles.countLabel}>{label}</Text> : null}
    </View>
  );
}

/** Design §3 EarningsChart — token bar chart (money-green, today in blue). */
export function EarningsChart({
  data,
  height = 132,
}: {
  data: { label: string; value: number; today?: boolean }[];
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View style={styles.chart} accessibilityLabel="Earnings chart">
      <View style={[styles.chartPlot, { height }]}>
        {data.map((d, i) => {
          const h = Math.max(6, Math.round((d.value / max) * (height - 22)));
          return (
            <View key={d.label + i} style={styles.chartCol}>
              <Text style={styles.chartValue}>{d.value >= 1000 ? `${Math.round(d.value / 100) / 10}k` : d.value}</Text>
              <View
                style={[
                  styles.chartBar,
                  {
                    height: h,
                    backgroundColor: d.today ? Colors.light.blue : Colors.light.green,
                  },
                ]}
              />
              <Text style={[styles.chartLabel, d.today && styles.chartLabelToday]}>{d.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Auto-dismiss helper for screens: returns [visible, show, hide]. */
export function useToastTimer(ms = 2600): {
  visible: boolean;
  show: () => void;
  hide: () => void;
} {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!visible) return undefined;
    const t = setTimeout(() => setVisible(false), ms);
    return () => clearTimeout(t);
  }, [visible, ms]);
  return { visible, show: () => setVisible(true), hide: () => setVisible(false) };
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.light.scrim,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '88%',
    backgroundColor: Colors.light.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    gap: Spacing.two,
    ...Elevation.lift,
  },
  sheetScroll: {
    flexGrow: 0,
  },
  grab: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.light.border,
    marginBottom: Spacing.one,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    ...TypeScale.titleSm,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  sheetBody: {
    gap: Spacing.two,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    ...Elevation.card,
  },
  toastText: {
    ...TypeScale.bodySm,
    flex: 1,
    color: Colors.light.text,
  },
  toastAction: {
    minHeight: 32,
    justifyContent: 'center',
  },
  toastActionText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyBold,
  },
  timeline: {
    gap: 0,
  },
  tlRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tlRail: {
    alignItems: 'center',
    width: 16,
  },
  tlDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  tlLine: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.light.border,
    marginVertical: 2,
  },
  tlContent: {
    flex: 1,
    paddingBottom: Spacing.two,
    gap: 2,
  },
  tlLabel: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
  },
  tlTime: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
  },
  countWrap: {
    alignItems: 'center',
    gap: Spacing.half,
  },
  countText: {
    fontFamily: Fonts.display,
    color: Colors.light.text,
  },
  countLabel: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
  },
  chart: {
    width: '100%',
  },
  chartPlot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.one,
    borderStyle: 'dashed',
    borderTopWidth: 1,
    borderColor: Colors.light.line,
    paddingTop: Spacing.one,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: '72%',
    borderRadius: Radius.sm,
    minHeight: 6,
  },
  chartValue: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
  },
  chartLabel: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
  },
  chartLabelToday: {
    color: Colors.light.blue,
    fontFamily: Fonts.bodyBold,
  },
});
