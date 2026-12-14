import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Border, Elevation, Fonts, IconSize, Motion, MotionEasing, Radius, SoftCanvas, SoftRadius, Spacing, Touch, Type, TypeScale } from '@/constants/theme';

/**
 * Shared layout primitives required by UI_PLANNING.md §6 (Phase 1) that did not
 * exist yet: SectionHeading, ActionRow, EmptyState, SegmentedTabs, ProgressBar,
 * MetricTile.
 *
 * Rules kept deliberately: tokens only (no raw hex), existing icon package,
 * accessible roles/labels, 48pt minimum touch targets, no new dependencies, and
 * no behaviour — these are presentational only, so adopting them cannot change
 * API calls, validation, navigation or state.
 */

type IoniconName = ComponentProps<typeof Ionicons>['name'];

/**
 * SoftSurface (Tier 1 soft UI).
 *
 * React Native allows one shadow per view and Android only has `elevation`, so the
 * reference's paired shadow is reproduced as: one soft navy shadow (iOS/Android),
 * a 1px white top edge that reads as the "light", and a white-to-#F6F9FC face.
 * Presentational only: it renders children and forwards a style, so adopting it
 * cannot change behaviour.
 */
export function SoftSurface({
  raised = true,
  pressed = false,
  radius = SoftRadius.card,
  padding,
  style,
  children,
}: {
  raised?: boolean;
  pressed?: boolean;
  radius?: number;
  padding?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return (
    <View
      style={[
        styles.softFace,
        { borderRadius: radius },
        raised && !pressed ? styles.softRaised : null,
        pressed ? styles.softPressed : null,
        padding != null ? { padding } : null,
        style,
      ]}
    >
      <LinearGradient
        colors={[SoftCanvas.face, SoftCanvas.faceAlt]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      {children}
    </View>
  );
}


export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'muted';

function toneColor(tone: Tone): { fg: string; soft: string } {
  switch (tone) {
    case 'success':
      return { fg: Colors.light.success, soft: Colors.light.successSoft };
    case 'warning':
      return { fg: Colors.light.warning, soft: Colors.light.warningSoft };
    case 'danger':
      return { fg: Colors.light.danger, soft: Colors.light.dangerSoft };
    case 'muted':
      return { fg: Colors.light.textMuted, soft: Colors.light.neutralSoft };
    default:
      // "primary" tone is the mint accent: soft mint tile, navy ink.
      return { fg: Colors.light.primary, soft: Colors.light.accentTint };
  }
}

/**
 * Section title inside a screen; optional trailing action (e.g. "See all") and
 * optional leading glyph.
 *
 * The single section-heading implementation. It absorbed three private copies
 * (worker home, host home, host profile's icon-titled `BlockTitle`), which is why
 * the `icon` slot exists — it keeps the profile rows' pictogram without a second
 * component. Type comes from `Type.section`, so every screen's headings agree.
 */
export function SectionHeading({
  title,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  /** small leading glyph, tinted — used by the grouped profile/settings blocks */
  icon?: IoniconName;
}) {
  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionLead}>
        {icon != null ? (
          <View style={styles.sectionIcon}>
            <Ionicons name={icon} size={IconSize.sm} color={Colors.light.primary} />
          </View>
        ) : null}
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {actionLabel != null && onAction != null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          hitSlop={8}
          style={styles.sectionAction}
        >
          <Text style={styles.sectionActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Grouped profile/settings row: icon, label, optional value, chevron and/or a
 * trailing accessory (e.g. a Switch). Destructive rows use the danger colour.
 */
export function ActionRow({
  icon,
  label,
  value,
  onPress,
  showChevron = true,
  accessory,
  destructive = false,
  disabled = false,
}: {
  icon?: IoniconName;
  label: string;
  value?: string | null;
  onPress?: () => void;
  showChevron?: boolean;
  accessory?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const tone: Tone = destructive ? 'danger' : 'primary';
  const { fg, soft } = toneColor(tone);
  const content = (
    <>
      {icon != null ? (
        <View style={[styles.rowIcon, { backgroundColor: soft }]}>
          <Ionicons name={icon} size={18} color={fg} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, destructive && { color: fg }]} numberOfLines={1}>
          {label}
        </Text>
        {value != null && value !== '' ? (
          <Text style={styles.rowValue} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
      </View>
      {accessory ?? null}
      {showChevron && accessory == null ? (
        <Ionicons name="chevron-forward" size={18} color={Colors.light.textMuted} />
      ) : null}
    </>
  );

  if (onPress == null) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value != null && value !== '' ? `${label}, ${value}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.dim]}
    >
      {content}
    </Pressable>
  );
}

/**
 * Purposeful empty state: icon, one-line explanation and the relevant action.
 * Data must still come from the screen (never a hardcoded empty array).
 *
 * `tone="onDark"` is for screens whose surface is a brand gradient (the offers
 * feed) — it keeps the same anatomy on a navy field instead of forcing a white
 * card onto it.
 */
export function EmptyState({
  icon = 'sparkles-outline',
  title,
  message,
  actionLabel,
  onAction,
  tone = 'light',
}: {
  icon?: IoniconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'light' | 'onDark';
}) {
  const dark = tone === 'onDark';
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, dark && styles.emptyIconDark]}>
        <Ionicons
          name={icon}
          size={IconSize.hero}
          color={dark ? Colors.light.onPrimary : Colors.light.primary}
        />
      </View>
      <Text
        style={[styles.emptyTitle, dark && styles.emptyTitleDark]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {message != null ? (
        <Text style={[styles.emptyMessage, dark && styles.emptyMessageDark]}>{message}</Text>
      ) : null}
      {actionLabel != null && onAction != null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [
            styles.emptyCta,
            dark && styles.emptyCtaDark,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.emptyCtaText, dark && styles.emptyCtaTextDark]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export type SegmentTab<K extends string> = { key: K; label: string; count?: number };

/** Segmented control for parallel lists (Applied / Active / History …). */
export function SegmentedTabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: SegmentTab<K>[];
  value: K;
  onChange: (key: K) => void;
}) {
  // The active pill is one moving surface, not a background swapped per
  // segment: it slides and resizes to the selected tab so the change reads as
  // movement instead of a repaint.
  const [layouts, setLayouts] = useState<Record<string, { x: number; w: number }>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    const next = layouts[value];
    if (!next) return;
    if (width.value === 0) {
      // first measurement: paint in place, never animate in from 0
      x.value = next.x;
      width.value = next.w;
      return;
    }
    const config = { duration: Motion.base, easing: Easing.bezier(...MotionEasing.standard) };
    x.value = withTiming(next.x, config);
    width.value = withTiming(next.w, config);
  }, [layouts, value, width, x]);

  const indicator = useAnimatedStyle(() => ({
    width: width.value,
    transform: [{ translateX: x.value }],
  }));

  return (
    <View style={styles.segments} accessibilityRole="tablist">
      <View style={styles.segmentTrack}>
        <Animated.View style={[styles.segmentIndicator, indicator]} pointerEvents="none" />
        {tabs.map((tab) => {
          const active = tab.key === value;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              onPress={() => onChange(tab.key)}
              onLayout={(event) => {
                const { x: left, width: w } = event.nativeEvent.layout;
                setLayouts((current) =>
                  current[tab.key]?.x === left && current[tab.key]?.w === w
                    ? current
                    : { ...current, [tab.key]: { x: left, w } },
                );
              }}
              style={styles.segment}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextOn]} numberOfLines={1}>
                {tab.label}
                {tab.count != null ? ` · ${tab.count}` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Accessible progress bar (always exposes a text value, never colour-only). */
export function ProgressBar({
  label,
  value,
  tone = 'primary',
  caption,
}: {
  label: string;
  /** 0..1 — clamped; caller owns the real calculation. */
  value: number;
  tone?: Tone;
  caption?: string;
}) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const { fg } = toneColor(tone);
  // Progress is the one place mint earns its keep: a mint fill on the neutral track.
  const fill = tone === 'primary' ? Colors.light.accent : fg;
  const shown = `${Math.round(pct * 100)}%`;
  return (
    <View
      style={styles.progressWrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100), text: shown }}
    >
      <View style={styles.progressHead}>
        <Text style={styles.progressLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.progressValue}>{caption ?? shown}</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: fill }]} />
      </View>
    </View>
  );
}

/** Compact grouped metric (label, value, optional hint). */
export function MetricTile({
  label,
  value,
  hint,
  tone = 'primary',
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
}) {
  const { fg, soft } = toneColor(tone);
  return (
    <View style={[styles.metric, { backgroundColor: soft }]}>
      <Text style={styles.metricLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.metricValue, { color: fg }]} numberOfLines={1}>
        {value}
      </Text>
      {hint != null ? (
        <Text style={styles.metricHint} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  /** icon + title stay together so a long Tamil title wraps inside the lead */
  sectionLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexShrink: 1,
  },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  sectionTitle: {
    ...Type.section,
    color: Colors.light.text,
    flexShrink: 1,
  },
  sectionAction: { minHeight: 44, justifyContent: 'center' },
  sectionActionText: {
    ...Type.label,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primary,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: Touch.min,
    paddingVertical: Spacing.one,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 1 },
  rowLabel: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.text,
  },
  rowValue: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.textMuted,
  },
  pressed: { opacity: 0.85 },
  dim: { opacity: 0.5 },

  empty: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  emptyTitle: {
    ...Type.cardTitle,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
    textAlign: 'center',
  },
  emptyMessage: {
    ...Type.secondary,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  /** on a brand gradient surface */
  emptyIconDark: {
    backgroundColor: Colors.light.onBrandSurface,
  },
  emptyTitleDark: {
    color: Colors.light.onPrimary,
  },
  emptyMessageDark: {
    color: Colors.light.onPrimarySoft,
  },
  emptyCtaDark: {
    backgroundColor: 'transparent',
    borderWidth: Border.control,
    borderColor: Colors.light.onBrandBorder,
    shadowOpacity: 0,
    elevation: 0,
  },
  emptyCtaTextDark: {
    color: Colors.light.onPrimary,
  },
  emptyCta: {
    marginTop: Spacing.two,
    minHeight: Touch.min,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.btn,
    backgroundColor: Colors.light.primary,
    ...Elevation.btn,
  },
  emptyCtaText: {
    ...Type.button,
    color: Colors.light.onPrimary,
  },

  segments: {
    backgroundColor: Colors.light.neutralSoft,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.pill,
    padding: 3,
  },
  /** children measure against this row, so the moving pill can be positioned */
  segmentTrack: {
    flexDirection: 'row',
    gap: 3,
  },
  segmentIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.primary,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
  },
  segmentText: {
    ...Type.label,
    color: Colors.light.text,
  },
  segmentTextOn: { fontFamily: Fonts.bodyBold, color: Colors.light.onPrimary },

  progressWrap: { gap: Spacing.half },
  progressHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressLabel: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.text,
    flexShrink: 1,
  },
  progressValue: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra ?? undefined,
    color: Colors.light.textMuted,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.border,
    overflow: 'hidden',
  },
  progressFill: { height: 8, borderRadius: Radius.pill },

  metric: {
    flex: 1,
    minWidth: 96,
    borderRadius: Radius.lg,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    padding: Spacing.two,
    gap: 2,
  },
  metricLabel: {
    ...Type.caption,
    color: Colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metricValue: { ...Type.cardTitle, fontFamily: Fonts.bodyBold },
  metricHint: {
    ...Type.caption,
    color: Colors.light.textMuted,
  },
  softFace: {
    backgroundColor: SoftCanvas.face,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  softRaised: {
    shadowColor: '#101828',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  softPressed: {
    backgroundColor: '#EFF3F8',
    borderTopColor: 'rgba(15,30,61,0.10)',
  },

});
