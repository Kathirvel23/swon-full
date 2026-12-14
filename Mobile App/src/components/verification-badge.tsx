import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Border, Fonts, Radius, Spacing, State, TypeScale } from '@/constants/theme';

/**
 * The one badge a person needs on their own dashboard: are they verified?
 *
 * It is deliberately not decorative — the state comes from the server (KYC
 * badge for workers, organisation verification for hirers), so it can never
 * claim "verified" for an account that is still pending. Amber means "we still
 * need something from you", and tapping it goes to the screen that fixes it.
 */
export type VerificationState = 'verified' | 'pending' | 'unverified';

type Props = {
  state: VerificationState;
  /** already-translated label, e.g. "Verified worker" */
  label: string;
  onPress?: () => void;
};

const LOOK: Record<VerificationState, { bg: string; fg: string; icon: 'checkmark-circle' | 'time' | 'alert-circle' }> = {
  verified: { bg: Colors.light.onBrandSurface, fg: Colors.light.onBrandVerified, icon: 'checkmark-circle' },
  pending: { bg: Colors.light.onBrandSurface, fg: Colors.light.onBrandPending, icon: 'time' },
  unverified: { bg: Colors.light.onBrandSurface, fg: Colors.light.onBrandMuted, icon: 'alert-circle' },
};

export function VerificationBadge({ state, label, onPress }: Props) {
  const look = LOOK[state];
  const body = (
    <View style={[styles.pill, { backgroundColor: look.bg }]}>
      <Ionicons name={look.icon} size={13} color={look.fg} />
      <Text numberOfLines={1} style={[styles.text, { color: look.fg }]}>
        {label}
      </Text>
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    borderWidth: Border.thin,
    borderColor: Colors.light.onBrandBorder,
    marginTop: 4,
  },
  text: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.2,
    color: Colors.light.onBrandVerified,
  },
  pressed: {
    opacity: State.pressedOpacity,
  },
});
