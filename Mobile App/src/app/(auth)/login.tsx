'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes in controlled inputs) — opt this file out.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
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
import { DevCredits } from '@/components/DevCredits';
import { Enter } from '@/components/motion';
import { Button } from '@/components/screen';
import { isMsg91Configured } from '@/config/env';
import { Colors, Elevation, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/i18n';
import { establishSession, routeAfterLogin } from '@/lib/authFlow';
import { sendOtpViaMsg91 } from '@/lib/msg91';

/**
 * H1 — real sign-in (§15): phone → POST /auth/otp/request → OTP screen.
 * Phone regex = Indian mobile (6-9 start, 10 digits). The challengeId (not the
 * phone) travels to the next screen; devCode rides along only in DEV builds
 * where the backend simulates SMS.
 *
 * Presentation (brand pass, 2026-11-03): client-approved lockup + worker hero,
 * navy headline, three benefit highlights, one focused card holding the form.
 * The form logic, schema, RHF controller, MSG91/simulated hand-off, session and
 * routing are unchanged — only surfaces moved.
 *
 * Keyboard: the card sits low, so focus scrolls it above the keyboard (Android
 * adjustResize + explicit scrollToEnd). A Done key submits.
 */

type LoginFormValues = { phone: string };

/** Client-supplied brand artwork (see Documentation/UI-FINAL-RELEASE-REPORT.md). */
const LOGO = require('../../../assets/assets/brand/swon-primary-logo.png');
const WORKER = require('../../../assets/assets/brand/swon-login-worker.png');
const LOGO_ASPECT = 724 / 2172; // supplied file is 2172 × 724

/** Approved identity: Mint Light #D1FAE5 is the hero stage fill. */
const MINT_LIGHT = '#D1FAE5';

const BENEFITS = [
  { key: 'flexible', icon: 'time-outline' as const },
  { key: 'quick', icon: 'flash-outline' as const },
  { key: 'secure', icon: 'shield-checkmark-outline' as const },
];

/** Keep only an Indian 10-digit mobile; tolerate pasted +91 / spaces / dashes. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const national = digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits;
  return national.slice(0, 10);
}

/** Phone input: +91 prefix, 56dp target, navy focus ring, inline error. */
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
      <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
      <View
        style={[
          styles.fieldBox,
          focused && styles.fieldBoxFocus,
          error != null && styles.fieldBoxError,
        ]}
      >
        {prefix ? (
          <View style={styles.prefixBox}>
            <Text style={styles.prefix}>{prefix}</Text>
          </View>
        ) : null}
        {prefix ? <View style={styles.fieldDivider} /> : null}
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
              {/* ---- brand lockup (supplied primary logo, light surface) ---- */}
              <Image
                source={LOGO}
                contentFit="contain"
                style={styles.logo}
                alt={t.common.appName}
              />

              {/* ---- worker hero ---- */}
              <View style={styles.heroPanel}>
                <Image source={WORKER} contentFit="contain" style={styles.heroImage} alt="" />
              </View>

              {/* ---- headline ---- */}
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

              {/* ---- three platform benefits (visual highlights only) ---- */}
              <View style={styles.benefits}>
                {BENEFITS.map((benefit, index) => (
                  <View key={benefit.key} style={styles.benefit}>
                    <View style={styles.benefitTile}>
                      <Ionicons name={benefit.icon} size={18} color={Colors.light.accentInk} />
                    </View>
                    <Text style={styles.benefitLabel} maxFontSizeMultiplier={1.2}>
                      {t.auth.loginBenefits[index]}
                    </Text>
                  </View>
                ))}
              </View>

              {/* ---- the form ---- */}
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
                  label={sending ? t.auth.sending : t.auth.sendCode}
                  loading={sending}
                  disabled={sending}
                  onPress={handleSubmit(onSubmit)}
                />

                <Text style={styles.legal} maxFontSizeMultiplier={1.4}>
                  {t.auth.legal}
                </Text>

                <DevCredits />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  inner: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flexGrow: 1,
  },

  // brand
  logo: {
    width: 138,
    height: Math.round(138 * LOGO_ASPECT),
    marginTop: Spacing.two,
    marginBottom: Spacing.three,
  },

  // hero — supplied worker portrait on the approved Mint Light stage
  heroPanel: {
    height: 200,
    borderRadius: 28,
    backgroundColor: MINT_LIGHT,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  heroImage: {
    width: '100%',
    height: 192,
  },

  // headline
  hero: { marginTop: Spacing.three, gap: 1 },
  headline: {
    fontFamily: Fonts.display,
    fontSize: 31,
    lineHeight: 37,
    letterSpacing: -0.6,
    color: Colors.light.primary,
  },
  headlineAccent: { color: Colors.light.accentInk },
  subline: {
    fontFamily: Fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    color: Colors.light.textMuted,
    marginTop: Spacing.two,
    maxWidth: 330,
  },

  // benefits
  benefits: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  benefit: { flex: 1, alignItems: 'center' },
  benefitTile: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  benefitLabel: {
    fontFamily: Fonts.bodySemi,
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.light.primary,
    textAlign: 'center',
  },

  // form card
  card: {
    marginTop: Spacing.three,
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    ...Elevation.card,
  },
  cardHead: { gap: 3 },
  cardTitle: {
    fontFamily: Fonts.bodySemi,
    fontSize: 17,
    lineHeight: 23,
    color: Colors.light.text,
  },
  lead: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.light.textMuted,
  },
  field: { gap: 6 },
  fieldLabel: {
    fontFamily: Fonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 16,
    color: Colors.light.text,
  },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 56,
    borderWidth: 1.5,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.btn,
    paddingHorizontal: Spacing.mid,
    backgroundColor: Colors.light.surface,
  },
  fieldBoxFocus: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.surface,
  },
  fieldBoxError: {
    borderColor: Colors.light.danger,
    backgroundColor: Colors.light.dangerSoft,
  },
  prefixBox: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.light.neutralSoft,
  },
  prefix: {
    fontSize: 15,
    lineHeight: 19,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.primary,
  },
  fieldDivider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.light.border,
  },
  fieldInput: {
    flex: 1,
    fontSize: 17,
    lineHeight: 22,
    fontFamily: Fonts.bodySemi,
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
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'center',
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
});
