import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Elevation, Fonts, Radius, Spacing, Touch, TypeScale } from '@/constants/theme';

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

export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'muted';

function toneColor(tone: Tone): { fg: string; soft: string } {
  switch (tone) {
    case 'success':
      return { fg: Colors.light.success, soft: Colors.light.tint };
    case 'warning':
      return { fg: Colors.light.warning, soft: Colors.light.warningSoft ?? Colors.light.tint };
    case 'danger':
      return { fg: Colors.light.danger, soft: Colors.light.dangerSoft ?? Colors.light.tint };
    case 'muted':
      return { fg: Colors.light.textMuted, soft: Colors.light.tint };
    default:
      return { fg: Colors.light.primaryDark, soft: Colors.light.tint };
  }
}

/** Section title inside a screen; optional trailing action (e.g. "See all"). */
export function SectionHeading({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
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
 */
export function EmptyState({
  icon = 'sparkles-outline',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: IoniconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={26} color={Colors.light.primaryDark} />
      </View>
      <Text style={styles.emptyTitle} accessibilityRole="header">
        {title}
      </Text>
      {message != null ? <Text style={styles.emptyMessage}>{message}</Text> : null}
      {actionLabel != null && onAction != null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [styles.emptyCta, pressed && styles.pressed]}
        >
          <Text style={styles.emptyCtaText}>{actionLabel}</Text>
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
  return (
    <View style={styles.segments} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => onChange(tab.key)}
            style={[styles.segment, active && styles.segmentOn]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextOn]} numberOfLines={1}>
              {tab.label}
              {tab.count != null ? ` · ${tab.count}` : ''}
            </Text>
          </Pressable>
        );
      })}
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
        <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: fg }]} />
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
  sectionTitle: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyExtra ?? undefined,
    color: Colors.light.text,
    flexShrink: 1,
  },
  sectionAction: { minHeight: 44, justifyContent: 'center' },
  sectionActionText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyExtra ?? undefined,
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
    backgroundColor: Colors.light.tint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  emptyTitle: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyExtra ?? undefined,
    color: Colors.light.text,
    textAlign: 'center',
  },
  emptyMessage: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: Spacing.two,
    minHeight: Touch.min,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.primary,
    ...Elevation.btn,
  },
  emptyCtaText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyExtra ?? undefined,
    color: Colors.light.card,
  },

  segments: {
    flexDirection: 'row',
    backgroundColor: Colors.light.backgroundElement ?? Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.pill,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
  },
  segmentOn: { backgroundColor: Colors.light.primary },
  segmentText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.text,
  },
  segmentTextOn: { fontFamily: Fonts.bodyExtra ?? undefined, color: Colors.light.card },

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
    backgroundColor: Colors.light.line,
    overflow: 'hidden',
  },
  progressFill: { height: 8, borderRadius: Radius.pill },

  metric: {
    flex: 1,
    minWidth: 96,
    borderRadius: Radius.lg,
    padding: Spacing.two,
    gap: 2,
  },
  metricLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metricValue: { ...TypeScale.body, fontFamily: Fonts.bodyExtra ?? undefined },
  metricHint: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi ?? undefined,
    color: Colors.light.textMuted,
  },
});
