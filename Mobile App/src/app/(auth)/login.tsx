'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes in controlled inputs) â€” opt this file out.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { errorMessage } from '@/api/client';
import { authApi } from '@/api/auth';
import { Enter } from '@/components/motion';
import { Button } from '@/components/screen';
import { isMsg91Configured } from '@/config/env';
import {
  Colors,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
  TypeScale,
} from '@/constants/theme';
import { useT } from '@/i18n';
import { establishSession, routeAfterLogin } from '@/lib/authFlow';
import { sendOtpViaMsg91 } from '@/lib/msg91';

/**
 * H1 â€” real sign-in (Â§15): phone â†’ POST /auth/otp/request â†’ OTP screen.
 * Phone regex = Indian mobile (6-9 start, 10 digits). The challengeId (not the
 * phone) travels to the next screen; devCode rides along only in DEV builds
 * where the backend simulates SMS.
 *
 * Presentation (V6): calm two-zone layout â€” a soft photo band up top, then the
 * wordmark, one headline, and a single focused card. The form logic, schema,
 * RHF controller, MSG91/simulated hand-off, session and routing are unchanged.
 *
 * Keyboard: the card is at the bottom, so focus scrolls it above the keyboard
 * (Android adjustResize + explicit scrollToEnd). A Done key submits.
 */

type LoginFormValues = { phone: string };

const LOGIN_BG = require('../../../assets/images/Login_BG.jpeg');
const WORDMARK = require('../../../assets/brand/swon-wordmark.png');
const WORD_ASPECT = 323 / 1119;

/** Keep only an Indian 10-digit mobile; tolerate pasted +91 / spaces / dashes. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const national = digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits;
  return national.slice(0, 10);
}

function withAlpha(hex: string, alpha: number): string {
  const rgb = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(rgb >> 16) & 255}, ${(rgb >> 8) & 255}, ${rgb & 255}, ${alpha})`;
}

/** Compact input: +91 prefix, 58dp target, teal focus ring, inline error. */
function PhoneField({
  label,
  error,
  prefix,
  hint,
  ...input
}: { label: string; error?: string; prefix?: string; hint?: string } & TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <View style={[styles.fieldBox, focused && styles.fieldBoxFocus, error != null && styles.fieldBoxError]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholderTextColor={Colors.light.textMuted}
          selectionColor={Colors.light.primary}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={styles.fieldInput}
        />
      </View>
      {error != null ? (
        <View style={styles.msgRow} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={15} color={Colors.light.danger} />
          <Text style={styles.msgText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function LoginScreen() {
  const { t } = useT();
  const phoneSchema = z.string().regex(/^[6-9][0-9]{9}$/, t.auth.invalidPhone);
  const [headlineTop, headlineBottom] = t.auth.heroHeadline.split('\n');
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ defaultValues: { phone: '' } });

  // Android `adjustResize` fires onFocus BEFORE the window has resized, so
  // scrollToEnd there scrolls ~0 and the card stays hidden behind the keyboard.
  // Scroll again once the keyboard is actually shown, and let it settle back.
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(showEvent, () => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);


  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    setSending(true);
    try {
      if (isMsg91Configured) {
        const result = await sendOtpViaMsg91(values.phone);
        if (result.status === 'verified') {
          const verified = await authApi.verifyMsg91(result.accessToken);
          await establishSession(verified);
          routeAfterLogin(router, verified.account);
          return;
        }
        router.push({
          pathname: '/otp',
          params: { phone: values.phone, reqId: result.reqId, cooldownSec: '30', len: '4' },
        });
        return;
      }

      const otp = await authApi.requestOtp(`+91${values.phone}`);
      router.push({
        pathname: '/otp',
        params: {
          phone: values.phone,
          challengeId: otp.challengeId,
          cooldownSec: String(otp.cooldownSec),
          ...(otp.devCode ? { devCode: otp.devCode } : {}),
        },
      });
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Supplied artwork: photo on top, pale mint lower half for the copy/card. */}
      <Image source={LOGIN_BG} contentFit="cover" alt="" style={StyleSheet.absoluteFill} />
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(Colors.light.background, 0),
          withAlpha(Colors.light.background, 0),
          Colors.light.background,
        ]}
        locations={[0, 0.28, 0.52]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.inner}>
              <Image
                source={WORDMARK}
                contentFit="contain"
                style={styles.wordmark}
                alt={t.common.appName}
              />

              {/* Push the headline into the artwork's pale mint zone. */}
              <View style={styles.heroGap} />

              <Enter duration={320}>
                <View style={styles.hero}>
                  <Text style={styles.headline} maxFontSizeMultiplier={1.2} accessibilityRole="header">
                    {headlineTop}
                  </Text>
                  {headlineBottom ? (
                    <Text
                      style={[styles.headline, styles.headlineAccent]}
                      maxFontSizeMultiplier={1.2}
                      accessibilityRole="header"
                    >
                      {headlineBottom}
                    </Text>
                  ) : null}
                  <Text style={styles.subline} maxFontSizeMultiplier={1.3}>
                    {t.auth.heroSubline}
                  </Text>
                </View>
              </Enter>


              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle} maxFontSizeMultiplier={1.2} accessibilityRole="header">
                    {t.auth.loginCardTitle}
                  </Text>
                  <Text style={styles.lead} maxFontSizeMultiplier={1.3}>
                    {t.auth.loginSubtitle}
                  </Text>
                </View>

                <Controller
                  control={control}
                  name="phone"
                  rules={{
                    validate: (value) => {
                      const parsed = phoneSchema.safeParse(value);
                      return parsed.success
                        ? true
                        : (parsed.error.issues[0]?.message ?? t.auth.invalidPhone);
                    },
                  }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <PhoneField
                      label={t.auth.phoneLabel}
                      hint={t.auth.phonePlaceholder}
                      prefix={t.auth.phonePrefix}
                      error={errors.phone?.message}
                      autoComplete="tel"
                      textContentType="telephoneNumber"
                      keyboardType="phone-pad"
                      maxLength={10}
                      placeholder={t.auth.phonePlaceholder}
                      value={value}
                      editable={!sending}
                      returnKeyType="done"
                      onSubmitEditing={handleSubmit(onSubmit)}
                      onFocus={() => scrollRef.current?.scrollToEnd({ animated: true })}
                      onChangeText={(text) => onChange(normalizePhone(text))}
                      onBlur={onBlur}
                    />
                  )}
                />

                {formError ? (
                  <View style={styles.msgRow} accessibilityRole="alert" accessibilityLiveRegion="polite">
                    <Ionicons name="alert-circle" size={15} color={Colors.light.danger} />
                    <Text style={styles.msgText}>{formError}</Text>
                  </View>
                ) : null}

                <Button
                  variant="primary"
                  size="lg"
                  label={sending ? t.auth.sending : `${t.auth.sendCode} â†’`}
                  loading={sending}
                  disabled={sending}
                  onPress={handleSubmit(onSubmit)}
                />

                <Text style={styles.legal} maxFontSizeMultiplier={1.4}>
                  {t.auth.legal}
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.light.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexGrow: 1,
  },
  wordmark: {
    width: 104,
    height: Math.round(104 * WORD_ASPECT),
    marginTop: Spacing.three,
    marginBottom: 0,
  },
  hero: { gap: 2 },
  headline: {
    fontFamily: Fonts.display,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: Colors.light.primaryDeep,
    textShadowColor: 'rgba(246,243,236,0.92)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  headlineAccent: { color: Colors.light.primary },
  subline: {
    fontFamily: Fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    color: Colors.light.textSecondary,
    marginTop: Spacing.two,
    textShadowColor: 'rgba(246,243,236,0.92)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
    maxWidth: 320,
  },
  heroGap: { flexGrow: 1, minHeight: 120 },
  card: {
    marginTop: Spacing.four,
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl,
    padding: Spacing.four,
    ...Elevation.card,
  },
  cardHead: { gap: 4 },
  cardTitle: {
    fontFamily: Fonts.display,
    fontSize: 21,
    lineHeight: 26,
    color: Colors.light.text,
  },
  lead: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  field: { gap: 6 },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 58,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    borderRadius: Radius.btn,
    paddingHorizontal: Spacing.three,
    backgroundColor: Colors.light.background,
  },
  fieldBoxFocus: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.card,
  },
  fieldBoxError: {
    borderColor: Colors.light.danger,
    backgroundColor: Colors.light.dangerSoft,
  },
  prefix: {
    fontSize: 17,
    lineHeight: 22,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.textMuted,
  },
  fieldInput: {
    flex: 1,
    ...TypeScale.titleSm,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.text,
    paddingVertical: 0,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  msgText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  legal: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
});

