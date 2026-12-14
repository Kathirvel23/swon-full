/**
 * SWON design tokens — the single source of truth for colour, typography,
 * spacing, radius, borders, elevation, motion and icon sizing.
 *
 * PHASE 1 (Navy + Mint, 2026-11-02). Navy is the dominant brand colour; mint is
 * used selectively — active nav indicator, selected category, progress, small
 * icon tiles, positive highlights, selected states — and never as the background
 * of every card or button.
 *
 * Screens and components import from here and NEVER hardcode a hex value.
 * Every value was contrast-checked against WCAG 2.1 before shipping. The ratios,
 * and the three documented deviations from the raw brief, are in
 * `Documentation/UI-PHASE-1-REPORT.md`.
 *
 * Two modes exist:
 *  - `light` — the shipped palette (the app is light-only today).
 *  - `dark`  — a coherent navy counterpart. It is NOT switched on: no
 *              `useColorScheme` call exists, and a real switch requires every
 *              screen to stop reading `Colors.light` directly. `dark` is used
 *              only as an "on dark surface" colour source by the few screens
 *              that deliberately draw a dark hero block.
 */
import '@/global.css';

import { Platform, StyleSheet, type ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark';

const light = {
  // ── Surfaces ────────────────────────────────────────────────────────────
  /** Main app canvas. */
  background: '#F3F6F9',
  /** Card / raised surface — preferred name for new code. */
  surface: '#FFFFFF',
  card: '#FFFFFF',
  /** legacy alias of `card` — kept so existing screens never break. */
  backgroundElement: '#FFFFFF',
  /** Pressed / selected soft fill. */
  backgroundSelected: '#D9F7EE',

  // ── Text ────────────────────────────────────────────────────────────────
  text: '#101828',
  /** legacy alias of `textMuted`. */
  textSecondary: '#667085',
  textMuted: '#667085',

  // ── Borders ─────────────────────────────────────────────────────────────
  /** Decorative hairline: card edges, dividers, tab bar. Never a control edge. */
  border: '#E9EDF3',
  /** Control edge (inputs, outline buttons, chips) — 3.23:1 on the canvas. */
  borderStrong: '#7E8A9C',
  /** Very light separator inside a card. */
  line: '#F3F6FA',

  // ── Brand ───────────────────────────────────────────────────────────────
  /** Primary navy — buttons, active nav, focus ring, headings. */
  primary: '#0F1E3D',
  /** Secondary blue — the one step above primary (gradients, links, OPEN). */
  secondary: '#1E3A8A',
  /** legacy alias — now the secondary blue (deep → primary → secondary). */
  primaryDark: '#1E3A8A',
  /** Deepest brand field: splash, OTP, boot cover. */
  primaryDeep: '#0A162D',
  /** Soft mint fill for selected pills / the active nav indicator. */
  primaryLight: '#A7F3D0',
  /** Mint accent — FILL and INDICATOR only. Never text or an icon on light. */
  accent: '#14B8A6',
  /** Soft mint surface that can carry navy text (12.86:1). */
  accentSoft: '#A7F3D0',
  /** Very pale mint surface for icon tiles and soft fills. */
  accentTint: '#E8FBF5',
  /** Mint-family ink for text/icons on light surfaces (5.47:1 on white). */
  accentInk: '#0F766E',
  /** Text/icons placed ON a mint fill — navy, never white (6.63:1). */
  onAccent: '#0F1E3D',
  /** legacy alias of `accentTint` — soft surface fill. */
  tint: '#E8FBF5',
  onPrimary: '#FFFFFF',
  /** Focus colour for inputs and interactive edges. */
  focus: '#0F1E3D',

  // ── Semantic ────────────────────────────────────────────────────────────
  success: '#15803D',
  warning: '#B45309',
  danger: '#B91C1C',
  info: '#2563EB',
  /** Soft semantic surfaces — every one measured ≥4.5 with its own ink. */
  successSoft: '#ECFDF3',
  warningSoft: '#FDF3E7',
  dangerSoft: '#FEF0F0',
  infoSoft: '#EAF1FE',
  neutralSoft: '#F2F4F7',
  /** Dark amber ink for text on `warningSoft`. */
  warningInk: '#7C4A06',

  // ── Contextual accents — by meaning, never rainbow ──────────────────────
  orange: '#A9631F', // warm energy / time-critical (4.68:1 with white, and as ink)
  amber: '#B45309', // attention
  yellow: '#FDE047', // highlight ON DARK only (1.32:1 on white — never body text)
  coral: '#B91C1C', // urgent / destructive
  green: '#15803D', // money
  sage: '#A7F3D0', // mint family
  sageSurface: '#E8FBF5', // mint family
  blue: '#2563EB', // today / info surfaces
  lavender: '#6D5FA3', // part-time / soft accents

  // ── Status chip pairs (fg on own bg — every pair measured ≥4.5) ─────────
  status: {
    DRAFT: { fg: '#667085', bg: '#F2F4F7' },
    OPEN: { fg: '#1E3A8A', bg: '#E8EDFB' },
    HIRING: { fg: '#B45309', bg: '#FDF3E7' },
    FILLED: { fg: '#0F1E3D', bg: '#D9F7EE' },
    CANCELLED: { fg: '#B91C1C', bg: '#FEF0F0' },
    COMPLETED: { fg: '#2563EB', bg: '#EAF1FE' },
    // non-job statuses used across attendance/payments/users/complaints
    PENDING: { fg: '#667085', bg: '#F2F4F7' },
    ACTIVE: { fg: '#15803D', bg: '#ECFDF3' },
    ELIGIBLE: { fg: '#15803D', bg: '#ECFDF3' },
    PAID: { fg: '#15803D', bg: '#ECFDF3' },
    REJECTED: { fg: '#B91C1C', bg: '#FEF0F0' },
    NO_SHOW: { fg: '#B91C1C', bg: '#FEF0F0' },
    WARNED: { fg: '#B45309', bg: '#FDF3E7' },
    SUSPENDED: { fg: '#B91C1C', bg: '#FEF0F0' },
    BANNED: { fg: '#FFFFFF', bg: '#B91C1C' },
    // employment / attendance / earnings statuses
    APPLIED: { fg: '#1E3A8A', bg: '#E8EDFB' },
    SHORTLISTED: { fg: '#2563EB', bg: '#EAF1FE' },
    WAITLISTED: { fg: '#B45309', bg: '#FDF3E7' },
    HIRED: { fg: '#15803D', bg: '#ECFDF3' },
    WITHDRAWN: { fg: '#667085', bg: '#F2F4F7' },
    EXPIRED: { fg: '#667085', bg: '#F2F4F7' },
    RELEASED: { fg: '#667085', bg: '#F2F4F7' },
    NOT_STARTED: { fg: '#B45309', bg: '#FDF3E7' },
    NONE: { fg: '#B45309', bg: '#FDF3E7' },
    CHECKED_IN: { fg: '#15803D', bg: '#ECFDF3' },
    CHECKED_OUT: { fg: '#2563EB', bg: '#EAF1FE' },
    APPROVED: { fg: '#15803D', bg: '#ECFDF3' },
    PROCESSING: { fg: '#2563EB', bg: '#EAF1FE' },
    FAILED: { fg: '#B91C1C', bg: '#FEF0F0' },
    ON_HOLD: { fg: '#B45309', bg: '#FDF3E7' },
  } satisfies Record<string, { fg: string; bg: string }>,

  // ── Overlays / on-brand ─────────────────────────────────────────────────
  /** Skeleton base — 1.47:1 on white, so a loading block is perceivable. */
  skeleton: '#CDD6E1',
  overlay: 'rgba(16, 24, 40, 0.45)',
  scrim: 'rgba(16, 24, 40, 0.45)',
  barSurface: 'rgba(255, 255, 255, 0.96)',
  /** glass surface/border for controls sitting on a brand (navy) surface */
  onBrandSurface: 'rgba(255, 255, 255, 0.16)',
  onBrandBorder: 'rgba(255, 255, 255, 0.32)',
  /** sub-copy on brand surfaces */
  onPrimarySoft: 'rgba(255, 255, 255, 0.82)',
  /** verification badge inks on a brand surface */
  onBrandVerified: '#EAFBF4',
  onBrandPending: '#FFE9A8',
  onBrandMuted: '#E6EAF2',

  // ── Disabled ────────────────────────────────────────────────────────────
  disabledBg: '#EEF1F5',
  /** Disabled label — 4.39:1 on `disabledBg`. WCAG exempts disabled text; this
   *  still reads clearly muted without becoming invisible. */
  disabledText: '#5F6B7D',
};

const dark: typeof light = {
  // ── Surfaces ────────────────────────────────────────────────────────────
  background: '#0B1220',
  surface: '#131C2E',
  card: '#131C2E',
  backgroundElement: '#131C2E',
  backgroundSelected: '#12293B',
  text: '#F2F5F9',
  textSecondary: '#98A2B3',
  textMuted: '#98A2B3',
  border: '#26314A',
  borderStrong: '#5A6B85',
  line: '#1D2739',
  // ── Brand (on-dark counterparts) ────────────────────────────────────────
  primary: '#A7F3D0',
  secondary: '#93B4F5',
  primaryDark: '#93B4F5',
  primaryDeep: '#070E1C',
  primaryLight: '#123F35',
  accent: '#2DD4BF',
  accentSoft: '#123F35',
  accentTint: '#0E2A28',
  accentInk: '#5EEAD4',
  onAccent: '#062A24',
  tint: '#0E2A28',
  onPrimary: '#0B1220',
  focus: '#A7F3D0',
  // ── Semantic ────────────────────────────────────────────────────────────
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#60A5FA',
  successSoft: '#052E16',
  warningSoft: '#3A2A0B',
  dangerSoft: '#450A0A',
  infoSoft: '#172554',
  neutralSoft: '#1A2334',
  warningInk: '#FCD34D',
  // ── Accents ─────────────────────────────────────────────────────────────
  orange: '#FB923C',
  amber: '#FBBF24',
  yellow: '#FDE047',
  coral: '#F87171',
  green: '#4ADE80',
  sage: '#5EEAD4',
  sageSurface: '#0E2A28',
  blue: '#60A5FA',
  lavender: '#A78BFA',
  // ── Status pairs ────────────────────────────────────────────────────────
  status: {
    DRAFT: { fg: '#CBD5E1', bg: '#1A2334' },
    OPEN: { fg: '#93B4F5', bg: '#12203F' },
    HIRING: { fg: '#FCD34D', bg: '#451A03' },
    FILLED: { fg: '#A7F3D0', bg: '#0E2A28' },
    CANCELLED: { fg: '#FCA5A5', bg: '#450A0A' },
    COMPLETED: { fg: '#93C5FD', bg: '#172554' },
    PENDING: { fg: '#CBD5E1', bg: '#1A2334' },
    ACTIVE: { fg: '#86EFAC', bg: '#052E16' },
    ELIGIBLE: { fg: '#86EFAC', bg: '#052E16' },
    PAID: { fg: '#86EFAC', bg: '#052E16' },
    REJECTED: { fg: '#FCA5A5', bg: '#450A0A' },
    NO_SHOW: { fg: '#FCA5A5', bg: '#450A0A' },
    WARNED: { fg: '#FCD34D', bg: '#451A03' },
    SUSPENDED: { fg: '#FCA5A5', bg: '#450A0A' },
    BANNED: { fg: '#FFFFFF', bg: '#B43B36' },
    APPLIED: { fg: '#93B4F5', bg: '#12203F' },
    SHORTLISTED: { fg: '#93C5FD', bg: '#172554' },
    WAITLISTED: { fg: '#FCD34D', bg: '#451A03' },
    HIRED: { fg: '#86EFAC', bg: '#052E16' },
    WITHDRAWN: { fg: '#94A3B8', bg: '#1A2334' },
    EXPIRED: { fg: '#94A3B8', bg: '#1A2334' },
    RELEASED: { fg: '#94A3B8', bg: '#1A2334' },
    NOT_STARTED: { fg: '#FCD34D', bg: '#451A03' },
    NONE: { fg: '#FCD34D', bg: '#451A03' },
    CHECKED_IN: { fg: '#86EFAC', bg: '#052E16' },
    CHECKED_OUT: { fg: '#93C5FD', bg: '#172554' },
    APPROVED: { fg: '#86EFAC', bg: '#052E16' },
    PROCESSING: { fg: '#93C5FD', bg: '#172554' },
    FAILED: { fg: '#FCA5A5', bg: '#450A0A' },
    ON_HOLD: { fg: '#FCD34D', bg: '#451A03' },
  },
  skeleton: '#26314A',
  overlay: 'rgba(2, 6, 23, 0.6)',
  scrim: 'rgba(2, 6, 23, 0.6)',
  barSurface: 'rgba(19, 28, 46, 0.96)',
  onBrandSurface: 'rgba(255, 255, 255, 0.18)',
  onBrandBorder: 'rgba(255, 255, 255, 0.30)',
  onPrimarySoft: 'rgba(255, 255, 255, 0.82)',
  onBrandVerified: '#EAFBF4',
  onBrandPending: '#FFE9A8',
  onBrandMuted: '#E6EAF2',
  disabledBg: '#26314A',
  disabledText: '#8A94A6',
};

export const Colors = { light, dark } as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Unknown statuses fall back to the neutral draft pair — never a crash. */
export function statusColors(
  status: string,
  mode: ThemeMode = 'light',
): { fg: string; bg: string } {
  const map = Colors[mode].status as Record<string, { fg: string; bg: string }>;
  return map[status] ?? map.DRAFT;
}

// ───────────────────────────────────────────────────────────────────────────
// Typography
// ───────────────────────────────────────────────────────────────────────────

/**
 * Bundled families, loaded once at the app root (`src/app/_layout.tsx`).
 * Retained from the previous system because they are technically sound and
 * already cover every required script: Manrope carries Latin body copy,
 * Bricolage Grotesque carries display/numerals, and Noto Sans Tamil/Devanagari
 * keep the Indic scripts shaping correctly. All four are bundled — no download,
 * no change to rendering on low-end devices.
 *
 * RULE: choose a family token (`Fonts.bodySemi`) instead of pairing a bundled
 * family with a raw `fontWeight` — Android synthesises weights unevenly, which
 * is why both mechanisms existed and disagreed.
 */
export const Fonts = {
  /** display face — headings, money, big numbers */
  display: 'Quicksand_700Bold',
  displaySemi: 'Quicksand_600SemiBold',
  /** body face */
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
  bodyExtra: 'Manrope_800ExtraBold',
  /** Script coverage for Tamil / Hindi. English screens keep Manrope. */
  tamil: 'NotoSansTamil_500Medium',
  tamilBold: 'NotoSansTamil_700Bold',
  devanagari: 'NotoSansDevanagari_500Medium',
  devanagariBold: 'NotoSansDevanagari_700Bold',
  /** legacy aliases — existing screens keep rendering (sans = body) */
  sans: 'Manrope_400Regular',
  serif: 'Manrope_400Regular',
  rounded: 'Manrope_700Bold',
  mono: 'ui-monospace',
} as const;

/** Named weight steps — only for system text, never on a bundled family. */
export const FontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

/**
 * Size/line-height steps. Spread with `...TypeScale.body`.
 * The reading default is 16 (`body`); 14 (`bodySm`) is the smallest size for
 * copy the user must act on; `caption` (12) is metadata only.
 */
export const TypeScale = {
  caption: { fontSize: 12, lineHeight: 16 },
  /** form labels, chip labels, dense row values */
  label: { fontSize: 13, lineHeight: 18 },
  bodySm: { fontSize: 14, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 24 },
  /** card title / list-row title */
  cardTitle: { fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  /** section heading inside a screen */
  section: { fontSize: 18, lineHeight: 24, letterSpacing: -0.25 },
  titleSm: { fontSize: 18, lineHeight: 24, letterSpacing: -0.25 },
  /** screen title in the header */
  title: { fontSize: 22, lineHeight: 28, letterSpacing: -0.35 },
  screenTitle: { fontSize: 22, lineHeight: 28, letterSpacing: -0.35 },
  display: { fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  /** Money figures — the hero treatment. */
  heroAmount: { fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  /** Work-mode timer / mega numbers. */
  mega: { fontSize: 44, lineHeight: 48 },
} as const;

/**
 * Complete text roles: family + size + line height in one token, for new work.
 * `TypeScale` stays for the ~400 call sites that only need the size pair.
 */
export const Type = {
  display: { ...TypeScale.display, fontFamily: Fonts.display, letterSpacing: -0.4 },
  screenTitle: { ...TypeScale.screenTitle, fontFamily: Fonts.display, letterSpacing: -0.3 },
  section: { ...TypeScale.section, fontFamily: Fonts.bodyBold, letterSpacing: -0.1 },
  cardTitle: { ...TypeScale.cardTitle, fontFamily: Fonts.bodySemi },
  titleSm: { ...TypeScale.titleSm, fontFamily: Fonts.bodyBold },
  body: { ...TypeScale.body, fontFamily: Fonts.body },
  bodyStrong: { ...TypeScale.body, fontFamily: Fonts.bodySemi },
  secondary: { ...TypeScale.bodySm, fontFamily: Fonts.body },
  caption: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium },
  label: { ...TypeScale.label, fontFamily: Fonts.bodySemi },
  button: { ...TypeScale.body, fontFamily: Fonts.bodySemi, letterSpacing: 0.1 },
  money: { ...TypeScale.heroAmount, fontFamily: Fonts.display, letterSpacing: -0.6 },
} as const;

// ───────────────────────────────────────────────────────────────────────────
// Space, radius, borders, controls
// ───────────────────────────────────────────────────────────────────────────

/** 4dp grid. Legacy keys kept so existing screens never break. */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  mid: 12,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Radius scale: inputs md12 · buttons btn14 · cards lg18 · headers xl24 · heroes xxl30 · pill. */
export const Radius = { sm: 8, md: 12, btn: 14, lg: 18, xl: 24, xxl: 30, pill: 999 } as const;

export const Border = {
  /** 1 device pixel — card edges, dividers. */
  hairline: StyleSheet.hairlineWidth,
  thin: 1,
  /** control edge (input, outline button) */
  control: 1.5,
  /** focus ring */
  focus: 2,
} as const;

/** Fixed control heights so fields, buttons and rows line up across screens. */
export const Control = {
  sm: 36,
  md: 48,
  lg: 56,
  /** minimum touch target (48dp) */
  touch: 48,
} as const;

/**
 * Component interaction states. `pressed` is an opacity (cheap — no shadow work
 * on press). Disabled uses the disabled tokens rather than an opacity wash so
 * the label stays legible.
 */
export const State = {
  pressedOpacity: 0.9,
  /** opacity for dimmed non-interactive content (disabled icon rows, avatars) */
  dimmedOpacity: 0.45,
  focusRingWidth: Border.focus,
  /** extra hit area around small pressables, to reach 48dp */
  hitSlop: 8,
} as const;

// ───────────────────────────────────────────────────────────────────────────
// Icons
// ───────────────────────────────────────────────────────────────────────────

/**
 * Seven icon sizes. UI uses **Ionicons outline** when inactive and the filled
 * variant when active/selected. Do not invent intermediate sizes — the previous
 * system had twelve (12…44).
 */
export const IconSize = {
  xs: 12, // inline inside a caption pill
  sm: 16, // dense row
  md: 18, // default inline icon
  lg: 20, // input adornments, nav inactive
  xl: 22, // nav active
  hero: 26, // empty-state / tile glyph
  display: 32, // hero or illustration glyph
} as const;

// ───────────────────────────────────────────────────────────────────────────
// Motion & elevation
// ───────────────────────────────────────────────────────────────────────────

export const Motion = {
  /** micro-interactions: press, chip toggle, tab pill (120–180ms) */
  small: 120,
  fast: 140,
  /** small component transitions: chips, rows, toasts (180–250ms) */
  base: 220,
  /** content entrance */
  enter: 250,
  /** count-up for money figures */
  count: 750,
  easing: 'ease-out',
  /** screen-level motion — matches the Stack's fade duration */
  screen: 270,
  /** bottom sheets / large overlays (250–350ms) */
  sheet: 320,
} as const;

/** Reanimated easings (arrays, ready for `Easing.bezier(...)`). */
export const MotionEasing = {
  /** decisive out-curve: fast start, soft landing */
  standard: [0.22, 1, 0.36, 1] as const,
  out: [0.16, 1, 0.3, 1] as const,
  inOut: [0.4, 0, 0.2, 1] as const,
} as const;

/** Spring presets — controlled, no elastic overshoot. */
export const MotionSpring = {
  /** press-down: quick and damped */
  press: { damping: 18, stiffness: 320, mass: 0.8 },
  /** release: settles back without bounce */
  release: { damping: 20, stiffness: 260, mass: 0.9 },
  /** surfaces that rise into place (FAB, sheet) */
  settle: { damping: 18, stiffness: 160, mass: 0.9 },
} as const;

/**
 * Restrained elevation. A card is defined by its border first; the shadow is a
 * whisper. Anything heavier is reserved for sheets and popovers. Nothing here
 * uses blur or impulse work, so low-end Android stays smooth.
 */
export const Elevation = {
  card: Platform.select({
    web: { boxShadow: '0 2px 10px -3px rgba(16, 24, 40, 0.07)' },
    default: {
      shadowColor: '#101828',
      shadowOpacity: 0.06,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
  }) as ViewStyle,
  /** hovered / raised card */
  lift: Platform.select({
    web: { boxShadow: '0 10px 24px -14px rgba(16, 24, 40, 0.24)' },
    default: {
      shadowColor: '#101828',
      shadowOpacity: 0.10,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
  }) as ViewStyle,
  /** primary buttons — a navy lift, subtle */
  btn: Platform.select({
    web: { boxShadow: '0 6px 14px -8px rgba(15, 30, 61, 0.35)' },
    default: {
      shadowColor: '#0F1E3D',
      shadowOpacity: 0.18,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
  }) as ViewStyle,
  /** fixed tab bar: shadow above the bar */
  barTop: Platform.select({
    web: { boxShadow: '0 -6px 16px -12px rgba(16, 24, 40, 0.28)' },
    default: { elevation: 6 },
  }) as ViewStyle,
  /** sheets / modals */
  pop: Platform.select({
    web: { boxShadow: '0 16px 36px -16px rgba(16, 24, 40, 0.35)' },
    default: { elevation: 8 },
  }) as ViewStyle,
  sheet: Platform.select({
    ios: {
      shadowColor: '#101828',
      shadowOpacity: 0.10,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -4 },
    },
    android: { elevation: 6 },
    default: {},
  }) as ViewStyle,
} as const;

/** Gradient pairs for `expo-linear-gradient`. Navy-first; mint only as an accent. */
export const Gradients = {
  /** brand field: secondary blue → primary navy */
  teal: ['#1E3A8A', '#0F1E3D'] as const,
  /** deepest field: primary navy → near-black navy */
  deep: ['#0F1E3D', '#0A162D'] as const,
  /** money / positive surfaces (green family, no teal) */
  money: ['#15803D', '#166534'] as const,
  /** warm attention surfaces */
  warm: ['#A9631F', '#B45309'] as const,
  /** mint accent */
  mint: ['#14B8A6', '#0D9488'] as const,
  /** subtle light arc over brand surfaces (decorative) */
  arc: ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0)'] as const,
  sun: ['#E7D7B0', '#A9631F'] as const,
} as const;

/**
 * Calm neutral Google Maps style (Android). Cool greys beside the navy brand;
 * SWON controls and selected pins carry the navy, not the map itself.
 */
export const MapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#F1F4F8' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#5A6577' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#DDE3EB' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#EAF0F6' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DFEBE3' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#E1E7EF' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#E8EDF4' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D6E4F0' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

/** Minimum touch target (design principle 1): 48×48 dp. */
export const Touch = { min: 48 } as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/* ------------------------------------------------------------------ *
 * Soft UI (Tier 1) — additive only. Nothing above changes value, so
 * Host screens and unmigrated screens are untouched.
 * ------------------------------------------------------------------ */
export const SoftCanvas = {
  canvas: '#EDF1F6',
  face: '#FFFFFF',
  faceAlt: '#F6F9FC',
} as const;

export const SoftRadius = {
  card: 18,
  tile: 14,
  control: 13,
  pill: 999,
} as const;

export const SoftShadow = {
  shade: 'rgba(15,30,61,0.09)',
  light: 'rgba(255,255,255,0.95)',
} as const;

export const SoftLine = {
  rule: 'rgba(15,30,61,0.08)',
  edge: 'rgba(255,255,255,0.90)',
} as const;
