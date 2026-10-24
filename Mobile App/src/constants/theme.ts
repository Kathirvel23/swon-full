/**
 * SWON design tokens — the code implementation of UI_UX_DESIGN.md §2
 * **as re-synced to V3 "Vibrant & Dynamic"** (§0, 2026-09-29).
 * Single source of truth for color, gradients, type, space, radius,
 * elevation and motion. Screens and components import from here and NEVER
 * hardcode a hex value (plan U1 acceptance test: zero hex literals outside
 * this file — baseline was 43 on 2026-09-29, target 0).
 *
 * Two modes ship per the plan's §4 dark-mode decision:
 *  - `light`  — the design sheet's palette, verbatim.
 *  - `dark`   — same roles, values tuned for AA contrast on dark surfaces.
 * A `useColorScheme` switch wires the mode once the navigation shell (U4)
 * lands; today every screen reads the light mode.
 */
import '@/global.css';

import { Platform, type ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark';

const light = {
  // --- surfaces (approved palette: warm canvas + white card) ---
  text: '#10201E',
  background: '#F6F3EC',
  backgroundElement: '#FFFFFF', // legacy key: raised surface (= card)
  backgroundSelected: '#E6F5F1', // pressed/selected fill
  textSecondary: '#4F5F5C', // legacy key (= textMuted)
  card: '#FFFFFF',
  border: '#E4DDD0', // input/chip border
  line: '#ECE7DB', // card hairline
  textMuted: '#4F5F5C',

  // --- brand ---
  primary: '#0F766E',
  primaryDark: '#115E59',
  primaryDeep: '#0B4540',
  primaryLight: '#CCFBF1',
  tint: '#E6F5F1', // soft teal fills
  onPrimary: '#FFFFFF',

  // --- semantic ---
  success: '#15803D',
  warning: '#B45309',
  danger: '#B91C1C',
  info: '#1D4ED8',

  // --- contextual accents — by meaning, never rainbow ---
  orange: '#C2762B', // FlashMatch / warm energy
  amber: '#B45309', // warning / attention
  yellow: '#FDE047', // highlights on dark
  coral: '#B91C1C', // urgent opportunities
  green: '#15803D', // money
  sage: '#B9D4B5',
  sageSurface: '#E6F5F1',
  blue: '#1D4ED8', // today / info surfaces
  lavender: '#6D5FA3', // part-time / soft accents

  // --- status chip pairs (status → color map lives HERE, per design §2) ---
  status: {
    DRAFT: { fg: '#4F5F5C', bg: '#F1EEE4' },
    OPEN: { fg: '#0F766E', bg: '#E6F5F1' },
    HIRING: { fg: '#B45309', bg: '#FDF1E3' },
    FILLED: { fg: '#0B4540', bg: '#CCFBF1' },
    CANCELLED: { fg: '#B91C1C', bg: '#FDE8E8' },
    COMPLETED: { fg: '#1D4ED8', bg: '#E3EDFD' },
    // non-job statuses used across attendance/payments/users/complaints
    PENDING: { fg: '#4F5F5C', bg: '#F1EEE4' },
    ACTIVE: { fg: '#15803D', bg: '#E6F4EA' },
    ELIGIBLE: { fg: '#0F766E', bg: '#E6F5F1' },
    PAID: { fg: '#15803D', bg: '#E6F4EA' },
    REJECTED: { fg: '#B91C1C', bg: '#FDE8E8' },
    NO_SHOW: { fg: '#B91C1C', bg: '#FDE8E8' },
    WARNED: { fg: '#B45309', bg: '#FDF1E3' },
    SUSPENDED: { fg: '#B91C1C', bg: '#FDE8E8' },
    BANNED: { fg: '#FFFFFF', bg: '#B91C1C' },
    // employment / attendance / earnings statuses
    APPLIED: { fg: '#0F766E', bg: '#E6F5F1' },
    SHORTLISTED: { fg: '#1D4ED8', bg: '#E3EDFD' },
    WAITLISTED: { fg: '#B45309', bg: '#FDF1E3' },
    HIRED: { fg: '#15803D', bg: '#E6F4EA' },
    WITHDRAWN: { fg: '#4F5F5C', bg: '#F1EEE4' },
    EXPIRED: { fg: '#4F5F5C', bg: '#F1EEE4' },
    RELEASED: { fg: '#4F5F5C', bg: '#F1EEE4' },
    NOT_STARTED: { fg: '#B45309', bg: '#FDF1E3' },
    NONE: { fg: '#B45309', bg: '#FDF1E3' },
    CHECKED_IN: { fg: '#15803D', bg: '#E6F4EA' },
    CHECKED_OUT: { fg: '#1D4ED8', bg: '#E3EDFD' },
    APPROVED: { fg: '#15803D', bg: '#E6F4EA' },
    PROCESSING: { fg: '#1D4ED8', bg: '#E3EDFD' },
    FAILED: { fg: '#B91C1C', bg: '#FDE8E8' },
    ON_HOLD: { fg: '#B45309', bg: '#FDF1E3' },
  } satisfies Record<string, { fg: string; bg: string }>,

  skeleton: '#E7E3D7',
  overlay: 'rgba(15, 23, 42, 0.45)',
  scrim: 'rgba(16, 32, 30, 0.45)',
  barSurface: 'rgba(255, 255, 255, 0.96)',
  /** glass surface/border for controls sitting on the teal header gradient */
  onBrandSurface: 'rgba(255, 255, 255, 0.16)',
  onBrandBorder: 'rgba(255, 255, 255, 0.35)',
  /** prototype --on-brand-soft: sub-copy on brand surfaces */
  onPrimarySoft: 'rgba(255, 255, 255, 0.82)',
  /** prototype .btn.primary:disabled bg */
  disabledBg: '#C9CFC7',
  /** prototype .btn.danger (soft red) */
  dangerSoft: '#F6E3E1',
  /** prototype .role-card.on.secondary fill */
  coralSoft: '#F6E3E1',
  /** prototype .devhint fill */
  warningSoft: '#F3E8D8',
};

const dark: typeof light = {
  // --- surfaces ---
  text: '#F1F5F9',
  background: '#0F172A', // slate-900
  backgroundElement: '#1E293B',
  backgroundSelected: '#334155',
  textSecondary: '#94A3B8',
  card: '#1E293B',
  border: '#334155',
  textMuted: '#94A3B8',

  // --- brand (teal-400 keeps AA on dark surfaces) ---
  primary: '#B9D4B5',
  primaryDark: '#174D38',
  primaryDeep: '#042F2E',
  primaryLight: '#134E4A',
  tint: '#0A2E2B',
  line: '#334155',
  onPrimary: '#0F172A',

  // --- semantic ---
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#60A5FA',

  // --- V3 accents (lightened for dark AA) ---
  orange: '#FB923C',
  amber: '#FBBF24',
  yellow: '#FDE047',
  coral: '#F87171',
  green: '#4ADE80',
  sage: '#B9D4B5',
  sageSurface: '#0A2E2B',
  blue: '#60A5FA',
  lavender: '#A78BFA',

  // --- status chip pairs ---
  status: {
    DRAFT: { fg: '#CBD5E1', bg: '#1E293B' },
    OPEN: { fg: '#86EFAC', bg: '#052E16' },
    HIRING: { fg: '#FCD34D', bg: '#451A03' },
    FILLED: { fg: '#5EEAD4', bg: '#042F2E' },
    CANCELLED: { fg: '#FCA5A5', bg: '#450A0A' },
    COMPLETED: { fg: '#93C5FD', bg: '#172554' },
    PENDING: { fg: '#CBD5E1', bg: '#1E293B' },
    ACTIVE: { fg: '#86EFAC', bg: '#052E16' },
    ELIGIBLE: { fg: '#5EEAD4', bg: '#042F2E' },
    PAID: { fg: '#86EFAC', bg: '#052E16' },
    REJECTED: { fg: '#FCA5A5', bg: '#450A0A' },
    NO_SHOW: { fg: '#FCA5A5', bg: '#450A0A' },
    WARNED: { fg: '#FCD34D', bg: '#451A03' },
    SUSPENDED: { fg: '#FCA5A5', bg: '#450A0A' },
    BANNED: { fg: '#FFFFFF', bg: '#B43B36' },
    APPLIED: { fg: '#5EEAD4', bg: '#042F2E' },
    SHORTLISTED: { fg: '#93C5FD', bg: '#172554' },
    WAITLISTED: { fg: '#FCD34D', bg: '#451A03' },
    HIRED: { fg: '#86EFAC', bg: '#052E16' },
    WITHDRAWN: { fg: '#94A3B8', bg: '#1E293B' },
    EXPIRED: { fg: '#94A3B8', bg: '#1E293B' },
    RELEASED: { fg: '#94A3B8', bg: '#1E293B' },
    NOT_STARTED: { fg: '#FCD34D', bg: '#451A03' },
    NONE: { fg: '#FCD34D', bg: '#451A03' },
    CHECKED_IN: { fg: '#86EFAC', bg: '#052E16' },
    CHECKED_OUT: { fg: '#93C5FD', bg: '#172554' },
    APPROVED: { fg: '#86EFAC', bg: '#052E16' },
    PROCESSING: { fg: '#93C5FD', bg: '#172554' },
    FAILED: { fg: '#FCA5A5', bg: '#450A0A' },
    ON_HOLD: { fg: '#FCD34D', bg: '#451A03' },
  },
  skeleton: '#334155',
  overlay: 'rgba(2, 6, 23, 0.6)',
  scrim: 'rgba(2, 6, 23, 0.6)',
  barSurface: 'rgba(30, 41, 59, 0.96)',
  onBrandSurface: 'rgba(255, 255, 255, 0.18)',
  onBrandBorder: 'rgba(255, 255, 255, 0.30)',
  onPrimarySoft: 'rgba(255, 255, 255, 0.82)',
  disabledBg: '#334155',
  dangerSoft: '#450A0A',
  coralSoft: '#3B1512',
  warningSoft: '#3A2A0B',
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

/** V3 typography (§0.4): bundled families, loaded once at the app root. */
export const Fonts = {
  /** display face — headings, money, big numbers */
  display: 'BricolageGrotesque_800ExtraBold',
  displaySemi: 'BricolageGrotesque_600SemiBold',
  /** body face */
  body: 'Manrope_400Regular',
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

/** 4dp grid (design §2). Legacy keys kept so existing screens never break. */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  mid: 12, // the design grid's 12
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Radius scale (UI_PROTOTYPE.html): sm8 md12 · button14 · cards lg18 · headers xl24 · heroes xxl30 · pill. */
export const Radius = { sm: 8, md: 12, btn: 14, lg: 18, xl: 24, xxl: 30, pill: 999 } as const;

/** Type scale (design §2): min body 16 for readability outdoors. */
export const TypeScale = {
  caption: { fontSize: 12, lineHeight: 16 },
  bodySm: { fontSize: 14, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 24 },
  titleSm: { fontSize: 18, lineHeight: 24 },
  title: { fontSize: 22, lineHeight: 28 },
  display: { fontSize: 30, lineHeight: 36 },
  /** Money figures — the hero treatment of the owner's rich direction (§0). */
  heroAmount: { fontSize: 34, lineHeight: 40 },
  /** Work-mode timer / mega numbers (V3). */
  mega: { fontSize: 44, lineHeight: 48 },
} as const;

/** Motion (UI_PROTOTYPE §motion): t-fast140 / t-med220 ease; card entrance,
 *  count-up, FlashMatch pulse — engine is react-native-reanimated; callers
 *  honor prefers-reduced-motion. */
export const Motion = { fast: 140, base: 220, enter: 250, count: 750, easing: 'ease-out' } as const;

/** Elevation (design §2, amended by owner §0): soft card shadow + hairline. */
export const Elevation = {
  card: Platform.select({
    web: { boxShadow: '0 1px 3px rgba(16, 32, 30, 0.10)' },
    default: {
      shadowColor: '#10201E',
      shadowOpacity: 0.06,
      shadowRadius: 2,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
  }) as ViewStyle,
  /** hovered/raised card (V3) */
  lift: Platform.select({
    web: { boxShadow: '0 12px 26px -14px rgba(16, 32, 30, 0.35)' },
    default: {
      shadowColor: '#10201E',
      shadowOpacity: 0.3,
      shadowRadius: 13,
      shadowOffset: { width: 0, height: 12 },
      elevation: 8,
    },
  }) as ViewStyle,
  /** primary buttons — forest-green lift, not the retired teal glow */
  btn: Platform.select({
    web: { boxShadow: '0 8px 18px -8px rgba(23, 77, 56, 0.42)' },
    default: {
      shadowColor: '#174D38',
      shadowOpacity: 0.35,
      shadowRadius: 9,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
  }) as ViewStyle,
  /** prototype .tabbar: shadow above the bar */
  barTop: Platform.select({
    web: { boxShadow: '0 -8px 20px -14px rgba(16, 32, 30, 0.35)' },
    default: { elevation: 8 },
  }) as ViewStyle,
  /** prototype --shadow-pop: sheets/modals */
  pop: Platform.select({
    web: { boxShadow: '0 18px 40px -16px rgba(16, 59, 43, 0.40)' },
    default: { elevation: 12 },
  }) as ViewStyle,
  sheet: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.12,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -4 },
    },
    android: { elevation: 8 },
    default: {},
  }) as ViewStyle,
} as const;

/** V3 gradients (design §2) — pairs for `expo-linear-gradient`.
 *  Home hero = layered: teal base + warm corner overlay (built in the component). */
export const Gradients = {
  teal: ['#0F766E', '#0B4540'] as const,
  warm: ['#C2762B', '#B45309'] as const,
  money: ['#15803D', '#0F766E'] as const,
  deep: ['#0B4540', '#10201E'] as const,
  /** subtle light arc over brand surfaces (host hero, decorative) */
  arc: ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0)'] as const,
  sun: ['#E7D7B0', '#C2762B'] as const,
} as const;

/**
 * Calm Google Maps style (Android). Roads and labels stay legible; SWON
 * controls and selected pins carry the forest green, not the map itself.
 */
export const MapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#F4F1E6' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#3E5146' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#F7F4EA' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#DEDCCF' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#EAF1E5' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#D7E6D4' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#DEDCCF' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#E7E1D2' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D3E2DC' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

/** Minimum touch target (design principle 1): 48×48 dp. */
export const Touch = { min: 48 } as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
