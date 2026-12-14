import { Linking, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';

/** Studio site — opened by tapping the credit line. */
const CREDITS_URL = 'https://wingforge.netlify.app/';

/**
 * "Designed & developed by Wingforge" — quiet brand credit shown at the foot of
 * the login, profile and settings screens. Only the studio name is tappable, so
 * the row reads as a caption and never competes with the screen's own content.
 */
export function DevCredits({ style }: { style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[s.line, style]} maxFontSizeMultiplier={1.3}>
      Designed &amp; developed by{' '}
      <Text
        accessibilityRole="link"
        accessibilityLabel="Wingforge — opens wingforge.netlify.app"
        onPress={() => {
          void Linking.openURL(CREDITS_URL).catch(() => {});
        }}
        style={s.link}
      >
        Wingforge
      </Text>
    </Text>
  );
}

const s = StyleSheet.create({
  line: {
    textAlign: 'center',
    fontSize: 11.5,
    lineHeight: 17,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
  },
  link: {
    fontFamily: Fonts.bodySemi,
    color: Colors.light.secondary,
    textDecorationLine: 'underline',
  },
});
