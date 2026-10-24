import { forwardRef } from 'react';
import { Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from 'react-native';

import { indicFontFamily } from '@/i18n/localeFont';
import { useT } from '@/i18n';

/**
 * Drop-in Text / TextInput that keep Tamil and Devanagari glyphs when a
 * screen sets a Latin-only family (Bricolage / Manrope). English keeps the
 * family the screen asked for.
 */
export const Text = forwardRef<RNText, TextProps>(function LocaleText(props, ref) {
  const { locale } = useT();
  const font = indicFontFamily(locale);
  return <RNText ref={ref} allowFontScaling {...props} style={font ? [props.style, { fontFamily: font }] : props.style} />;
});

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function LocaleTextInput(props, ref) {
  const { locale } = useT();
  const font = indicFontFamily(locale);
  return (
    <RNTextInput
      ref={ref}
      allowFontScaling
      {...props}
      style={font ? [props.style, { fontFamily: font }] : props.style}
    />
  );
});
