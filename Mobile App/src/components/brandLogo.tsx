import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReducedMotion } from '@/components/motion';

/**
 * BrandLogo — the client-approved SWON lockup, rendered from the supplied file
 * `assets/assets/brand/swon-primary-logo.png` (navy letters + mint O, 2172×724).
 *
 * Brand pass 2026-11-03: the old two-piece lockup (app icon + wordmark chip)
 * was replaced by the single approved logo. The entrance is kept, trimmed to
 * one beat — fade + 10px rise over 420ms, ease-out cubic. Reduced motion
 * renders the static logo (components/motion.tsx convention).
 */
const LOGO = require('../../assets/assets/brand/swon-primary-logo.png');
const LOGO_ASPECT = 724 / 2172; // supplied file is 2172 × 724

const EASE_OUT = Easing.out(Easing.cubic);

export function BrandLogo({ width = 132 }: { width?: number }) {
  const reduced = useReducedMotion();
  const enter = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      enter.value = 1;
      return;
    }
    enter.value = withTiming(1, { duration: 420, easing: EASE_OUT });
  }, [enter, reduced]);

  const style = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateY: (1 - enter.value) * 10 }],
  }));

  return (
    <View style={styles.wrap} accessibilityRole="image" accessibilityLabel="SWON">
      <Animated.Image
        source={LOGO}
        resizeMode="contain"
        style={[{ width, height: Math.round(width * LOGO_ASPECT) }, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
