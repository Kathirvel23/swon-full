import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Elevation, Fonts, Radius, Spacing } from '@/constants/theme';

/**
 * BrandHeader — the navy identity field shared by the worker Explore and
 * Profile screens (client-approved SWON design system: navy #0F1E3D, mint
 * #14B8A6, curved lower edge).
 *
 * Presentation only: it renders the approved light wordmark (the navy one is
 * invisible on this surface), an optional real location line, the notification
 * bell with the caller's own unread state, and the screen's title/subtitle.
 * It owns the safe-area top inset, so the screens that use it pass
 * `hideHeader` to `Screen`.
 */

const WORDMARK_LIGHT = require('../../assets/brand/swon-wordmark-light.png') as ImageSourcePropType;
/** supplied file is 1119 × 323 */
const LOGO_ASPECT = 323 / 1119;

export function BrandHeader({
  title,
  subtitle,
  location,
  unread = false,
  onPressBell,
  right,
  showBell = true,
}: {
  title: string;
  subtitle?: string;
  /** the actual selected/current place — omit rather than print a placeholder */
  location?: string | null;
  /** real unread notification state; false renders no dot */
  unread?: boolean;
  onPressBell?: () => void;
  /** screen-specific header action (kept beside the bell, never instead of it) */
  right?: ReactNode;
  /** screens with no notification entry point render no bell at all */
  showBell?: boolean;
}) {
  return (
    <View style={styles.field}>
      <LinearGradient
        colors={[Colors.light.primary, Colors.light.primaryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* glass sheen — the same treatment as the dashboard header, kept very low */}
      <LinearGradient
        colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      {/* mint sweep — decorative brand accent, never interactive */}
      <View pointerEvents="none" style={styles.sweepOne} />
      <View pointerEvents="none" style={styles.sweepTwo} />

      <SafeAreaView edges={['top']}>
        <View style={styles.topRow}>
          <Image source={WORDMARK_LIGHT} resizeMode="contain" style={styles.logo} />
          <View style={styles.topActions}>
            {right}
            {showBell ? (
              <Pressable
                onPress={onPressBell}
                disabled={onPressBell == null}
                accessibilityRole="button"
                accessibilityLabel={unread ? 'Notifications, unread' : 'Notifications'}
                hitSlop={8}
                style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
              >
                <Ionicons name="notifications-outline" size={19} color={Colors.light.onPrimary} />
                {unread ? <View style={styles.dot} /> : null}
              </Pressable>
            ) : null}
          </View>
        </View>

        {location != null && location.length > 0 ? (
          <View style={styles.locationRow}>
            <Ionicons name="location" size={13} color={Colors.light.accentSoft} />
            <Text numberOfLines={1} style={styles.locationText}>
              {location}
            </Text>
          </View>
        ) : null}

        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle != null ? (
          <Text numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    ...Elevation.card,
  },
  sweepOne: {
    position: 'absolute',
    right: -58,
    top: -72,
    width: 208,
    height: 208,
    borderRadius: 104,
    backgroundColor: 'rgba(20, 184, 166, 0.22)',
  },
  sweepTwo: {
    position: 'absolute',
    right: 44,
    top: -30,
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  logo: {
    width: 76,
    height: Math.round(76 * LOGO_ASPECT),
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bell: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.onBrandSurface,
    borderWidth: 1,
    borderColor: Colors.light.onBrandBorder,
  },
  dot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.danger,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: Spacing.two,
  },
  locationText: {
    fontFamily: Fonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.light.onPrimarySoft,
    flexShrink: 1,
  },
  title: {
    marginTop: Spacing.two,
    fontFamily: Fonts.display,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
    color: Colors.light.onPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.onPrimarySoft,
  },
  pressed: { opacity: 0.75 },
});
