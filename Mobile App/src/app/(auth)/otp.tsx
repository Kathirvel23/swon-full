'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes in controlled inputs) — opt this file out.
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import {
  AppState,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorMessage } from '@/api/client';
import { authApi } from '@/api/auth';
import { Enter } from '@/components/motion';
import { Button } from '@/components/screen';
import {
  Colors,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
} from '@/constants/theme';
import { useT } from '@/i18n';
import { establishSession, routeAfterLogin } from '@/lib/authFlow';
import { retryOtpViaMsg91, verifyOtpViaMsg91 } from '@/lib/msg91';

/**
 * H1 — OTP verification (§15): exact 6 digits; wrong code keeps you here with
 * server-side attempt tracking (5 attempts → lockout); cooldown gates resend.
 * Success stores the token pair, mirrors the account summary, and routes:
 *   new account  → /role (one role per account, §11.1)
 *   role worker  → /worker
 *   role employer → /employer
 *
 * DEV builds show the sim code (backend OTP_SIM) — production gets the code
 * over SMS only.
 *
 * V4 auth reskin (owner reference, 2026-10-05) — the OTP screen is the focused
 * utility sibling of the redesigned login. Deep-teal brand field + the SWON
 * wing motif, a small LIGHT wordmark as the brand mark (the dark asset is
 * invisible on teal), the "Verify your phone number" display heading, and the
 * "Enter the 6-digit code sent to +91 …" line — then a single white card
 * (r-xxl, --shadow-pop) holding the dev banner, the six code boxes, resend,
 * the primary CTA and the "Change number" text action.
 *
 * UNCHANGED UNDERNEATH: the six boxes are presentation only, driven by the ONE
 * hidden code input (Controller value + focus state) that covers the row, so a
 * tap anywhere focuses it — this keeps the proven Android/New-Architecture
 * focus behaviour. Validation, verify/resend requests, the countdown, token
 * storage and role routing above are untouched. Only the brand mark, copy,
 * spacing and surfaces changed.
 */

type OtpFormValues = { code: string };

type RouteParams = {
  phone?: string;
  challengeId?: string;
  cooldownSec?: string;
  devCode?: string;
  /** MSG91 widget request id — present on the production widget path. */
  reqId?: string;
  /** OTP digit count (4 for the MSG91 widget, 6 for the simulated backend). */
  len?: string;
};

/** OTP digit counts per path (the widget SecureOTPWidgetT6UF is 4 digits). */
const MSG91_BOXES = 4;
const SIM_BOXES = 6;

/** Light wordmark (white letters + mint "o") — the dark asset is invisible on teal. */
const WORDMARK_LIGHT = require('../../../assets/brand/swon-wordmark-light.png') as ImageSourcePropType;
const WORD_ASPECT = 323 / 1119;

/** Alpha-composited theme token (corner glow). */
function glow(hex: string, alpha: number): string {
  const rgb = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(rgb >> 16) & 255}, ${(rgb >> 8) & 255}, ${rgb & 255}, ${alpha})`;
}

/**
 * Brand pass 2026-11-04: the corner glow is MINT, not the old warm orange — the
 * approved identity has one accent, and orange belongs to warnings only.
 */
const MINT_GLOW = [
  glow(Colors.light.accent, 0.30),
  glow(Colors.light.accent, 0.12),
  glow(Colors.light.accent, 0),
] as const;

/**
 * The real input sits invisibly over the box row (caret + glyphs hidden, the
 * cells below paint the digits).
 *
 * It must NOT be `opacity: 0`: Android's SMS-code suggestion (the chip above the
 * keyboard that Play Services offers when a one-time code arrives) skips fields
 * the user cannot see, so an alpha-0 input silently loses auto-fill. Transparent
 * glyphs + a hidden caret give the same invisibility while staying autofillable.
 */
// Android paints its own EditText chrome (the underlined/boxed field) on top of
// `backgroundColor: 'transparent'`, which is what showed up as a second field
// inside the OTP boxes. `underlineColorAndroid` removes the underline; the tiny
// opacity removes anything else the platform still draws. It is deliberately NOT
// 0: a fully transparent input stops Android offering the SMS-code chip.
const INPUT_HIDDEN = { color: 'transparent', opacity: 0.02 } as const;

/**
 * The CTA watches ONLY the code field, so a keystroke re-renders just this
 * button — never the OTP box row / hidden input (input stability first).
 */
function VerifyButton({
  control,
  verifying,
  length,
  onPress,
}: {
  control: Control<OtpFormValues>;
  verifying: boolean;
  length: number;
  onPress: () => void;
}) {
  const { t } = useT();
  const code = useWatch({ control, name: 'code' }) ?? '';
  const complete = code.length === length;
  return (
    <Button
      variant="mint"
      size="lg"
      label={verifying ? t.auth.otpVerifying : t.auth.otpVerify}
      loading={verifying}
      disabled={verifying || !complete}
      onPress={onPress}
    />
  );
}

export default function OtpScreen() {
  const { t } = useT();
  const router = useRouter();
  const params = useLocalSearchParams<RouteParams>();
  const phone = params.phone ?? '';
  // Which channel proved this OTP: the MSG91 widget (reqId) or the simulated
  // backend challenge (challengeId). The widget is the production path.
  const usingMsg91 = Boolean(params.reqId);
  const otpLength = Number(params.len) || (usingMsg91 ? MSG91_BOXES : SIM_BOXES);
  const [reqId, setReqId] = useState(params.reqId ?? '');
  const [challengeId, setChallengeId] = useState(params.challengeId ?? '');
  const [devCode, setDevCode] = useState(params.devCode);
  const initialCooldown = Number(params.cooldownSec ?? '60') || 60;

  const [cooldown, setCooldown] = useState(initialCooldown);
  const [formError, setFormError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [codeFocused, setCodeFocused] = useState(false);
  // resend confirmation is timed so unmount never fires setState on a dead tree
  const resentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (resentTimer.current) clearTimeout(resentTimer.current);
    },
    [],
  );

  // SMS autofill (owner request, 2026-11-04): Android/iOS only OFFER the code
  // above the keyboard while a field with the one-time-code hint is FOCUSED.
  // Focusing on screen focus is what makes the suggestion appear on arrival —
  // without it the chip only shows after the user taps the boxes, and an SMS
  // that lands before that is never offered.
  const codeInputRef = useRef<TextInput>(null);
  useFocusEffect(
    useCallback(() => {
      const id = setTimeout(() => codeInputRef.current?.focus(), 350);
      return () => clearTimeout(id);
    }, []),
  );

  // The SMS usually arrives while the user is in the Messages app. When they
  // come back, re-focus so the code chip is offered again — otherwise the field
  // stays blurred and the suggestion never surfaces.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTimeout(() => codeInputRef.current?.focus(), 250);
    });
    return () => sub.remove();
  }, []);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<OtpFormValues>({ defaultValues: { code: '' } });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const onVerify = async (values: OtpFormValues) => {
    setFormError(null);
    setVerifying(true);
    try {
      // MSG91 path: verify with the widget → exchange the widget access-token
      // on the backend (server validates it with MSG91) → WorkBridge session.
      // Simulated path: backend challenge verify. Both yield the same result
      // shape, and a session is only created from that backend response.
      const verified = usingMsg91
        ? await authApi.verifyMsg91(
            (await verifyOtpViaMsg91(reqId, values.code)).accessToken,
          )
        : await authApi.verifyOtp(challengeId, values.code);

      await establishSession(verified);
      routeAfterLogin(router, verified.account);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setVerifying(false);
    }
  };

  const onResend = async () => {
    setFormError(null);
    setResending(true);
    try {
      if (usingMsg91) {
        // Widget resend on its default channel; MSG91 returns a fresh reqId.
        const { reqId: nextReqId } = await retryOtpViaMsg91(reqId);
        setReqId(nextReqId);
        setCooldown(initialCooldown);
      } else {
        const otp = await authApi.requestOtp(`+91${phone}`);
        setChallengeId(otp.challengeId);
        setDevCode(otp.devCode);
        setCooldown(otp.cooldownSec);
      }
      setResent(true);
      if (resentTimer.current) clearTimeout(resentTimer.current);
      resentTimer.current = setTimeout(() => setResent(false), 2500);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setResending(false);
    }
  };

  const hasError = errors.code != null || formError != null;

  return (
    <View style={styles.root}>
      {/* premium navy field — approved #0F1E3D, deepening to #0A162D at the base */}
      <LinearGradient
        colors={[Colors.light.primary, Colors.light.primaryDeep]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* mint corner glow — depth from one brand accent, no glass tricks */}
      <LinearGradient
        colors={[...MINT_GLOW]}
        locations={[0, 0.4, 0.78]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.15, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />
      {/* two hairline curves off the top-right corner — decorative only */}
      <View style={styles.ringOuter} pointerEvents="none" />
      <View style={styles.ringInner} pointerEvents="none" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView edges={['top']} style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="always"
          >
            <View style={styles.inner}>
              {/* ---- brand + heading ---- */}
              <Enter style={styles.authTop}>
                <Image
                  source={WORDMARK_LIGHT}
                  resizeMode="contain"
                  style={styles.wordmark}
                  accessibilityRole="image"
                  accessibilityLabel={t.common.appName}
                />
                <Text style={styles.heading} accessibilityRole="header">
                  {t.auth.otpTitle}
                </Text>
                <Text style={styles.tag}>{t.auth.otpSentTo(phone, otpLength)}</Text>
              </Enter>

              {/* ---- verification card ---- */}
              {/* Plain View on purpose: the hidden code input lives here, and an
                  animated wrapper risks the Android focus drop. */}
              <View style={styles.card}>
                {devCode ? (
                  <View style={styles.devBanner}>
                    <Text style={styles.devMode}>{t.auth.otpDevMode}</Text>
                    <Text style={styles.devCode}>{t.auth.otpDevCode(devCode)}</Text>
                  </View>
                ) : null}

                <Controller
                  control={control}
                  name="code"
                  rules={{
                    validate: (value) =>
                      new RegExp(`^\\d{${otpLength}}$`).test(value) ||
                      t.auth.otpCodeRequired(otpLength),
                  }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View style={styles.otpRow}>
                      {Array.from({ length: otpLength }, (_, index) => {
                        const digit = value[index];
                        const filled = digit != null && digit !== '';
                        return (
                          <View
                            key={index}
                            style={[
                              styles.otpBox,
                              hasError && styles.otpBoxError,
                              !hasError && filled && styles.otpBoxFilled,
                              !hasError && !filled && codeFocused && index === value.length
                                ? styles.otpBoxFocused
                                : null,
                            ]}
                          >
                            <Text style={styles.otpDigit}>{digit ?? ''}</Text>
                          </View>
                        );
                      })}
                      {/* the single real input — invisible, covering the row */}
                      <TextInput
                        ref={codeInputRef}
                        accessibilityLabel={t.auth.otpCodeLabel(otpLength)}
                        autoComplete="sms-otp"
                        importantForAutofill="yes"
                        textContentType="oneTimeCode"
                        keyboardType="number-pad"
                        autoCorrect={false}
                        maxLength={otpLength}
                        caretHidden
                        selectionColor="transparent"
                        underlineColorAndroid="transparent"
                        value={value}
                        onChangeText={(text: string) => {
                          const digits = text.replace(/\D/g, '').slice(0, otpLength);
                          onChange(digits);
                          // A keyboard suggestion / clipboard paste drops all six
                          // digits in at once: verify immediately so the tap on
                          // the OTP chip is the only interaction needed.
                          if (digits.length === otpLength && !verifying) {
                            void onVerify({ code: digits });
                          }
                        }}
                        onFocus={() => setCodeFocused(true)}
                        onBlur={() => {
                          setCodeFocused(false);
                          onBlur();
                        }}
                        style={[styles.otpInput, INPUT_HIDDEN]}
                      />
                    </View>
                  )}
                />

                {errors.code ? (
                  <View style={styles.msgRow}>
                    <Ionicons name="alert-circle" size={16} color={Colors.light.danger} />
                    <Text style={styles.msgText}>{errors.code.message}</Text>
                  </View>
                ) : null}
                {formError ? (
                  <View style={styles.msgRow}>
                    <Ionicons name="alert-circle" size={16} color={Colors.light.danger} />
                    <Text style={styles.msgText}>{formError}</Text>
                  </View>
                ) : null}

                <View style={styles.resendRow}>
                  {resent ? (
                    <View style={styles.resentRow} accessibilityRole="alert">
                      <Ionicons name="checkmark-circle" size={16} color={Colors.light.success} />
                      <Text style={styles.resentText}>{t.auth.otpResent}</Text>
                    </View>
                  ) : cooldown > 0 ? (
                    <Text style={styles.resendText}>{t.auth.otpResendIn(cooldown)}</Text>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.auth.otpResend}
                      accessibilityState={{ disabled: resending, busy: resending }}
                      disabled={resending}
                      hitSlop={10}
                      onPress={() => void onResend()}
                      style={styles.resendBtn}
                    >
                      <Text
                        style={[styles.resendAction, resending && styles.resendActionBusy]}
                      >
                        {resending ? t.auth.sending : t.auth.otpResend}
                      </Text>
                    </Pressable>
                  )}
                </View>

                <VerifyButton
                  control={control}
                  verifying={verifying}
                  length={otpLength}
                  onPress={handleSubmit(onVerify)}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.auth.otpChangeNumber}
                  hitSlop={10}
                  onPress={() => router.back()}
                  style={styles.changeBtn}
                >
                  {({ pressed }) => (
                    <Text style={[styles.changeText, pressed && styles.changeTextPressed]}>
                      {'\u2190 '}
                      {t.auth.otpChangeNumber}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.primaryDeep,
  },
  flex: {
    flex: 1,
  },
  // decorative hairline curves, kept off-canvas so only an arc shows
  ringOuter: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    borderWidth: 1,
    borderColor: Colors.light.onBrandSurface,
    right: -150,
    top: -170,
  },
  ringInner: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: Colors.light.onBrandSurface,
    right: -95,
    top: -115,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
    flexGrow: 1,
    justifyContent: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.four,
  },
  // ---- brand + heading ----
  authTop: {
    alignItems: 'center',
  },
  wordmark: {
    width: 112,
    height: Math.round(112 * WORD_ASPECT),
    marginBottom: Spacing.three,
  },
  heading: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    fontFamily: Fonts.display,
    color: Colors.light.onPrimary,
    textAlign: 'center',
  },
  tag: {
    marginTop: 7,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.onBrandMuted,
    textAlign: 'center',
  },
  // ---- card ----
  card: {
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl, // 24 — refined, not a pill
    padding: Spacing.four - 4,
    ...Elevation.lift,
  },
  devBanner: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.warning,
    borderRadius: Radius.md,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: Colors.light.background,
    gap: 1,
  },
  devMode: {
    fontSize: 11,
    lineHeight: 12,
    letterSpacing: 1.4,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.textMuted,
  },
  devCode: {
    fontSize: 13,
    lineHeight: 17,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.warning,
  },
  // ---- OTP boxes ----
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.two,
    marginVertical: Spacing.one,
  },
  // square cells: flex keeps them even, aspectRatio keeps them square at every width
  otpBox: {
    flex: 1,
    maxWidth: 48,
    aspectRatio: 1,
    borderRadius: Radius.md, // 12
    borderWidth: 1.5,
    borderColor: Colors.light.borderStrong,
    backgroundColor: Colors.light.neutralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFocused: {
    borderColor: Colors.light.accent,
    backgroundColor: Colors.light.card,
  },
  otpBoxFilled: {
    borderColor: Colors.light.accent,
    backgroundColor: Colors.light.accentTint,
  },
  otpBoxError: {
    borderColor: Colors.light.danger,
    backgroundColor: Colors.light.dangerSoft,
  },
  otpDigit: {
    fontFamily: Fonts.display, // display face — big numbers per the type scale
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: 0.3,
    color: Colors.light.primary,
  },
  otpInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    color: 'transparent',
    backgroundColor: 'transparent',
    borderWidth: 0,
    includeFontPadding: false,
    fontFamily: Fonts.body,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  // ---- messages ----
  msgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -Spacing.two,
  },
  msgText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 18,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.danger,
  },
  // ---- resend ----
  resendRow: {
    alignItems: 'center',
    marginTop: -2,
  },
  resendText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  resendBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendAction: {
    fontSize: 14,
    lineHeight: 19,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.accentInk, // mint-family ink: 5.47:1 on white
    textAlign: 'center',
  },
  resendActionBusy: {
    opacity: 0.5,
  },
  resentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  resentText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.success,
    textAlign: 'center',
  },
  // ---- change number ----
  changeBtn: {
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  changeText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  changeTextPressed: {
    color: Colors.light.accentInk,
  },
});
