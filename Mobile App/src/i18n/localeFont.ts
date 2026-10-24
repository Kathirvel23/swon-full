type AppLocale = 'en' | 'ta' | 'hi';

/** Body faces that actually contain the script. Latin display faces stay for English. */
export function indicFontFamily(locale: AppLocale): string | null {
  if (locale === 'ta') return 'NotoSansTamil_500Medium';
  if (locale === 'hi') return 'NotoSansDevanagari_500Medium';
  return null;
}
