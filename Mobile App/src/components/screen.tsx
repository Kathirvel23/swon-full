import type { ReactNode } from 'react';
import { useState } from 'react';
import { usePathname } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Border,
  Colors,
  Control,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
  State,
  SoftCanvas,
  Type,
  TypeScale,
} from '@/constants/theme';
import { TabBar, type TabKey, type TabRole } from '@/components/TabBar';
import { BrandLogo } from '@/components/brandLogo';
import { PressableScale, Enter, useScreenEnter } from '@/components/motion';

/**
 * Shared screen chrome (Screen/Card/Button) carrying the design tokens of
 * UI_UX_DESIGN.md §2 — plus the owner's 2026-09-28 "rich & polished" direction
 * (§0): every screen opens on a brand-filled header block and cards sit on a
 * soft shadow. The full 24-component inventory lands in `components/ui.tsx`
 * (plan U3); these three keep their original import path so no screen breaks
 * while migrating.
 */

/**
 * Tab route order, used only to pick the direction of the content's entrance
 * (forward = slide in from the right, back = from the left). The native stack
 * does the cross-fade; this adds the horizontal cue on top of it.
 */
const TAB_ORDER: Record<TabRole, string[]> = {
  worker: ['/worker', '/jobs', '/attendance', '/earnings', '/worker/profile'],
  host: [
    '/employer',
    '/employer/jobs',
    '/employer/quickhire',
    '/employer/workers',
    '/employer/payments',
    '/employer/profile',
  ],
};

let lastTabPath: string | null = null;

function tabDirection(pathname: string, role: TabRole): number {
  const order = TAB_ORDER[role];
  const next = order.indexOf(pathname);
  const previous = lastTabPath == null ? -1 : order.indexOf(lastTabPath);
  lastTabPath = pathname;
  if (next < 0 || previous < 0 || next === previous) return 1;
  return next > previous ? 1 : -1;
}

export function Screen({
  title,
  tab,
  logo,
  headerLeft,
  headerSub,
  headerRight,
  fullBleed,
  hideHeader,
  canvas = 'default',
  children,
}: {
  title: string;
  /** when present, the V3 five-tab bar renders fixed at the bottom (§4) */
  tab?: TabKey;
  /** when true, the animated SWON brand lockup renders above the title
   *  (login only — owner-approved "The Arrival" entrance, 2026-09-30) */
  logo?: boolean;
  /** presentation-only identity slots (avatar / sub-line / action) — when any
   *  is present the header renders as a row with a gentle entrance (worker home) */
  headerLeft?: ReactNode;
  headerSub?: ReactNode;
  headerRight?: ReactNode;
  /**
   * Map-first screens (explore feed) need a fixed, gesture-owning stage — an
   * interactive map cannot live inside a ScrollView. When set, children render
   * in a flex-filled, unpadded container instead of the scroll content.
   */
  fullBleed?: boolean;
  /** Brand-header screens (Explore / Profile) paint their own navy field, so the
   *  stock title bar is skipped; the screen keeps the tab bar. */
  hideHeader?: boolean;
  /** Soft UI canvas (Worker tabs + flows). Opt-in so Host screens and any
   *  unmigrated screen keep the existing page colour untouched. */
  canvas?: 'default' | 'soft';
  children: ReactNode;
}) {
  const pathname = usePathname();
  const role: TabRole = pathname.startsWith('/employer') ? 'host' : 'worker';
  const canvasStyle = canvas === 'soft' ? styles.rootSoft : null;
  // Direction of travel is resolved once, when this screen mounts. A screen
  // that is already in the stack (returning to a tab) keeps its settled state
  // and never replays the entrance — that is what stops the flicker.
  const [direction] = useState(() => (tab ? tabDirection(pathname, role) : 0));
  const enterStyle = useScreenEnter(direction, Boolean(tab));
  return (
    <View style={[styles.root, canvasStyle]}>
      <SafeAreaView
        edges={['top']}
        style={[styles.headerSafe, hideHeader ? styles.headerHidden : null]}
      >
        <View style={styles.header}>
          {logo ? (
            <View style={styles.headerLogo}>
              <BrandLogo />
            </View>
          ) : null}
          {headerLeft || headerRight || headerSub ? (
            <View style={styles.headerRow}>
              {headerLeft ?? <View style={styles.headerSlot} />}
              <Enter delay={80} style={styles.headerCenter}>
                <Text numberOfLines={2} style={styles.headerTitle} accessibilityRole="header">
                  {title}
                </Text>
                {headerSub ? <View>{headerSub}</View> : null}
              </Enter>
              {headerRight ?? <View style={styles.headerSlot} />}
            </View>
          ) : (
            <Text
              style={[styles.headerTitle, logo ? styles.headerTitleCenter : null]}
              accessibilityRole="header"
            >
              {title}
            </Text>
          )}
        </View>
      </SafeAreaView>
      {fullBleed ? (
        <Animated.View style={[styles.bleed, canvasStyle, enterStyle]}>{children}</Animated.View>
      ) : (
        <Animated.View style={[styles.body, canvasStyle, enterStyle]}>
          {/* Android 15 runs edge-to-edge, so `adjustResize` no longer lifts
              content above the keyboard — long forms were typing blind. */}
          <KeyboardAvoidingView
            style={styles.body}
            behavior={Platform.OS === 'ios' ? undefined : 'height'}
          >
            <ScrollView
              style={[styles.scroll, canvasStyle]}
              contentContainerStyle={[styles.scrollContent, tab ? styles.scrollContentTab : null]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              automaticallyAdjustKeyboardInsets
            >
              <View style={styles.inner}>{children}</View>
            </ScrollView>
          </KeyboardAvoidingView>
        </Animated.View>
      )}
      {tab ? <TabBar role={role} active={tab} /> : null}
    </View>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'mint'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'warm'
  | 'money'
  | 'onDark';

/**
 * Design §3 Button: variants × md/lg, states default/pressed/disabled/loading.
 * `primary` (legacy prop) is an alias for variant="primary".
 *
 * Default = `outline`: a neutral, bordered button, so an unlabelled `<Button>`
 * never turns into a mint or navy block. Mint is reserved for an explicit
 * `secondary` sitting beside a primary action.
 */
export function Button({
  label,
  onPress,
  disabled,
  primary,
  variant,
  size = 'md',
  loading,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  loading?: boolean;
}) {
  const resolved: ButtonVariant = primary ? 'primary' : (variant ?? 'outline');
  const isDisabled = disabled || loading === true;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading === true }}
      disabled={isDisabled}
      onPress={onPress}
      scale={0.97}
      pressedStyle={styles.buttonPressed}
      style={[
        styles.button,
        size === 'lg' && styles.buttonLg,
        variantStyles[resolved].container,
        isDisabled && styles.buttonDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variantStyles[resolved].label.color as string}
        />
      ) : null}
      <Text
        style={[
          styles.buttonLabel,
          size === 'lg' && styles.buttonLabelLg,
          variantStyles[resolved].label,
          isDisabled && styles.buttonLabelDisabled,
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

/** Button variants — navy-first, mint only for an explicit secondary. */
const variantStyles = {
  /** Navy fill, white label — the one primary action per screen. */
  primary: {
    container: { backgroundColor: Colors.light.primary, ...Elevation.btn },
    label: { color: Colors.light.onPrimary },
  },
  /** Soft mint fill with navy label (12.86:1) — never white on mint (2.49:1). */
  secondary: {
    container: {
      backgroundColor: Colors.light.accentSoft,
      borderWidth: Border.control,
      borderColor: Colors.light.accentSoft,
    },
    label: { color: Colors.light.onAccent },
  },
  /**
   * Solid mint fill with navy label (12.86:1) — the brand-coloured primary used
   * where the screen's surface is already navy. Never white on mint (2.49:1).
   */
  mint: {
    container: { backgroundColor: Colors.light.accent, ...Elevation.btn },
    label: { color: Colors.light.onAccent },
  },
  /** Neutral: white surface with a visible (≥3:1) border. The default. */
  outline: {
    container: {
      backgroundColor: Colors.light.surface,
      borderWidth: Border.control,
      borderColor: Colors.light.borderStrong,
    },
    label: { color: Colors.light.text },
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    label: { color: Colors.light.textMuted, fontFamily: Fonts.bodySemi },
  },
  /** Destructive: soft danger surface with danger ink — alarming, not shouting. */
  danger: {
    container: {
      backgroundColor: Colors.light.dangerSoft,
      borderWidth: Border.control,
      borderColor: Colors.light.dangerSoft,
    },
    label: { color: Colors.light.danger },
  },
  warm: {
    container: { backgroundColor: Colors.light.orange },
    label: { color: Colors.light.onPrimary },
  },
  money: {
    container: { backgroundColor: Colors.light.green },
    label: { color: Colors.light.onPrimary },
  },
  onDark: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: Border.control,
      borderColor: Colors.light.onBrandBorder,
    },
    label: { color: Colors.light.onPrimary },
  },
} as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  /** Soft UI canvas — same layout, deeper page so the 3px lift reads. */
  rootSoft: {
    backgroundColor: SoftCanvas.canvas,
  },
  headerSafe: {
    backgroundColor: Colors.light.background,
  },
  /** hideHeader: occupy nothing — the screen's brand field is the header. */
  headerHidden: {
    display: 'none',
  },
  header: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  headerTitle: {
    ...TypeScale.title,
    fontSize: 22,
    lineHeight: 28,
    fontFamily: Fonts.display,
    letterSpacing: -0.3,
    color: Colors.light.text,
  },
  headerLogo: {
    alignSelf: 'center',
    marginBottom: Spacing.one,
  },
  headerTitleCenter: {
    textAlign: 'center',
  },
  headerMotif: {
    position: 'absolute',
    right: -26,
    top: -34,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  headerSlot: {
    width: 44,
    height: 44,
  },
  headerCenter: {
    flex: 1,
    gap: 2,
  },
  scroll: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  /** content wrapper for the animated tab entrance (ScrollView stays inside) */
  body: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  scrollContentTab: {
    // keep the last card clear of the fixed tab bar AND the FAB that bulges
    // above it (54px + its label) — a clipped last row read as "cut off"
    paddingBottom: Spacing.six + 64 + 40,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  bleed: {
    // map-first stage: flex-filled, unpadded — children own their layout
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  card: {
    gap: Spacing.two,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  cardTitle: {
    ...Type.cardTitle,
    color: Colors.light.text,
  },
  cardBody: {
    gap: Spacing.two,
  },
  button: {
    minHeight: Control.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.btn,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },
  buttonLg: {
    minHeight: Control.lg,
  },
  /** Pressed = a quiet opacity change; the scale comes from the animated press */
  buttonPressed: {
    opacity: State.pressedOpacity,
  },
  buttonDisabled: Platform.select({
    web: { backgroundColor: Colors.light.disabledBg, boxShadow: 'none' },
    default: {
      backgroundColor: Colors.light.disabledBg,
      borderColor: Colors.light.disabledBg,
      shadowOpacity: 0,
      elevation: 0,
    },
  }) as ViewStyle,
  buttonLabel: {
    ...Type.button,
    textAlign: 'center',
  },
  buttonLabelLg: {
    fontSize: 18,
  },
  /** Disabled label keeps the disabled INK, so a grey block still reads. */
  buttonLabelDisabled: { color: Colors.light.disabledText },
});
