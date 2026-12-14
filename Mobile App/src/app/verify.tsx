'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes) — opt out.
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { kycApi, type KycDocType, type KycIdType, type KycSubmission } from '@/api/kyc';
import { AttentionBanner, WhiteWingBadge } from '@/components/marketplace';
import { BrandHeader } from '@/components/brandHeader';
import { CollapsibleScreen } from '@/components/collapsibleScreen';
import { Button } from '@/components/screen';
import { Colors, Elevation, Fonts, Radius, SoftLine, SoftRadius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en } from '@/i18n';

/**
 * Identity verification (M5) — a two-step flow the worker can actually follow.
 *   1 · ID details — type, number (Aadhaar: all 12 digits typed, only the last 4
 *                    leave the device), consent. Editable while the submission is
 *                    a DRAFT, so a typo is not a dead end.
 *   2 · Photos     — camera or gallery, preview, replace, per-document retry,
 *                    submit behind a confirmation.
 * The server owns every state transition; this screen only renders it.
 */

const CONSENT_VERSION = '2026-09-v1'; // must match backend KYC_CONSENT_VERSION
const ID_TYPES: KycIdType[] = ['AADHAAR', 'PAN', 'VOTER', 'DRIVING', 'PASSPORT'];
const DOC_ORDER: KycDocType[] = ['ID_FRONT', 'ID_BACK', 'SELFIE'];
/** The documented flow: front, back and a selfie — all three are compulsory. */
const REQUIRED_DOCS: KycDocType[] = ['ID_FRONT', 'ID_BACK', 'SELFIE'];

const STATUS_TONE: Record<string, { tone: 'blue' | 'amber' | 'green' | 'coral'; icon: keyof typeof Ionicons.glyphMap }> = {
  DRAFT: { tone: 'blue', icon: 'document-text-outline' },
  SUBMITTED: { tone: 'blue', icon: 'hourglass-outline' },
  UNDER_REVIEW: { tone: 'amber', icon: 'time-outline' },
  VERIFIED: { tone: 'green', icon: 'checkmark-circle-outline' },
  REJECTED: { tone: 'coral', icon: 'close-circle-outline' },
};

type FormValues = { idNumber: string; consent: boolean };

/** Only a document with bytes counts — a ticket-only row must never show a tick. */
function hasFile(d: { uploaded?: boolean; sizeBytes: number }): boolean {
  return d.uploaded ?? d.sizeBytes > 0;
}

/** 123456789012 → "1234 5678 9012" (display only; the form stores digits). */
function groupDigits(v: string): string {
  return v.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 ');
}

export default function VerifyScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const kyc = useQuery({ queryKey: ['kyc'], queryFn: kycApi.active, retry: 1 });

  const [idType, setIdType] = useState<KycIdType>('AADHAAR');
  const isAadhaar = idType === 'AADHAAR';
  const [busyDoc, setBusyDoc] = useState<KycDocType | null>(null);
  const [docError, setDocError] = useState<{ docType: KycDocType; message: string } | null>(null);
  const [previews, setPreviews] = useState<Partial<Record<KycDocType, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [editingDetails, setEditingDetails] = useState(true);

  const loading = kyc.isLoading;
  const submission: KycSubmission | null = kyc.data?.submission ?? null;
  const isDraft = submission?.status === 'DRAFT';
  const isRejected = submission?.status === 'REJECTED';
  const showDetailsForm = !submission || isRejected || (isDraft && editingDetails);
  const showPhotos = Boolean(submission) && (isDraft || isRejected);

  const storedDocs = submission ? submission.documents.filter(hasFile) : [];
  const allDocs = REQUIRED_DOCS.every((docType) => storedDocs.some((d) => d.docType === docType));
  const canSubmit = allDocs && busyDoc === null && !submitting;

  const { control, handleSubmit, formState: { errors }, reset } = useForm<FormValues>({
    defaultValues: { idNumber: '', consent: false },
    mode: 'onTouched',
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['kyc'] });
  };

  const onStart = handleSubmit(async (values) => {
    setStarting(true);
    setServerError(null);
    try {
      await kycApi.create({
        idType,
        // Aadhaar: all 12 digits are typed; only the last 4 ever leave the device.
        idNumber: isAadhaar ? values.idNumber.replace(/\D/g, '').slice(-4) : values.idNumber.trim(),
        consentAccepted: true,
        consentVersion: CONSENT_VERSION,
      });
      setEditingDetails(false);
      reset({ idNumber: '', consent: false });
      await refresh();
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setStarting(false);
    }
  });

  const onUpload = async (docType: KycDocType, fromCamera: boolean) => {
    setServerError(null);
    setDocError(null);
    try {
      const picked = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];

      setBusyDoc(docType);
      const ticket = await kycApi.ticket(docType);
      await kycApi.upload(
        ticket.uploadUrl,
        asset.uri,
        asset.fileName ?? `${docType.toLowerCase()}.jpg`,
        asset.mimeType ?? 'image/jpeg',
      );
      setPreviews((prev) => ({ ...prev, [docType]: asset.uri }));
      await refresh();
    } catch (e) {
      setDocError({ docType, message: errorMessage(e) });
    } finally {
      setBusyDoc(null);
    }
  };

  const offerPhotoSource = (docType: KycDocType) => {
    Alert.alert(en.kyc.photoSourceTitle, en.kyc.photoSourceBody, [
      { text: en.kyc.cancel, style: 'cancel' },
      { text: en.kyc.takePhoto, onPress: () => void onUpload(docType, true) },
      { text: en.kyc.choosePhoto, onPress: () => void onUpload(docType, false) },
    ]);
  };

  const onSubmitDocs = () => {
    Alert.alert(en.kyc.confirmSubmitTitle, en.kyc.confirmSubmitBody, [
      { text: en.kyc.cancel, style: 'cancel' },
      {
        text: en.kyc.confirmSubmitYes,
        onPress: () => {
          void (async () => {
            setSubmitting(true);
            setServerError(null);
            try {
              await kycApi.submit();
              await refresh();
            } catch (e) {
              setServerError(errorMessage(e));
            } finally {
              setSubmitting(false);
            }
          })();
        },
      },
    ]);
  };

  const docLabel = (docType: KycDocType) => (en.kyc.docLabels as Record<string, string>)[docType] ?? docType;
  const tone = STATUS_TONE[submission?.status ?? ''] ?? STATUS_TONE.DRAFT;
  const statusText = submission ? (en.kyc.status as Record<string, string>)[submission.status] ?? submission.status : '';

  return (
    <CollapsibleScreen
      canvas="soft"
      header={
        <BrandHeader
          title={en.kyc.title}
          subtitle={en.kyc.subtitle}
          showBell={false}
        />
      }
    >
      {/* visual step rail — reflects the existing draft/upload/verified state */}
      <View style={styles.steps} accessibilityLabel={en.kyc.stepsLabel}>
        {(
          [
            [en.kyc.stepDetails, showDetailsForm || isDraft],
            [en.kyc.stepUpload, submission != null && submission.status !== 'VERIFIED'],
            [en.kyc.stepVerify, submission?.status === 'VERIFIED'],
          ] as const
        ).map(([label, active], i) => (
          <View key={label} style={styles.step}>
            <View style={[styles.stepDot, active && styles.stepDotOn]}>
              <Text style={[styles.stepNum, active && styles.stepNumOn]}>{i + 1}</Text>
            </View>
            <Text numberOfLines={2} style={[styles.stepText, active && styles.stepTextOn]}>
              {label}
            </Text>
            {i < 2 ? <View style={[styles.stepLine, active && styles.stepLineOn]} /> : null}
          </View>
        ))}
      </View>

      <Text style={styles.intro}>{en.kyc.intro}</Text>

      {loading ? (
        <View style={styles.card}>
          <ActivityIndicator color={Colors.light.primary} />
          <Text style={styles.hint}>{en.kyc.loading}</Text>
        </View>
      ) : null}

      {!loading && submission ? (
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Ionicons name={tone.icon} size={22} color={Colors.light[tone.tone]} />
            <Text style={styles.cardTitle}>{statusText}</Text>
          </View>
          {submission.status === 'VERIFIED' ? <WhiteWingBadge /> : null}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{en.kyc.infoSubmitted}</Text>
            <Text style={styles.infoValue}>{submission.idNumberMasked}</Text>
          </View>
          <Text style={styles.hint}>{en.kyc.maskedExplain}</Text>
          <Text style={styles.hint}>{en.kyc.attempts(submission.attempts, submission.maxAttempts)}</Text>

          {submission.status === 'SUBMITTED' || submission.status === 'UNDER_REVIEW' ? (
            <Text style={styles.hint}>{en.kyc.reviewEta}</Text>
          ) : null}
          {submission.status === 'VERIFIED' ? <Text style={styles.hint}>{en.kyc.verifiedNote}</Text> : null}
          {submission.status === 'REJECTED' && submission.rejectionReason ? (
            <AttentionBanner tone="coral" icon="close-circle" message={en.kyc.rejectReason(submission.rejectionReason)} />
          ) : null}
          {submission.status === 'REJECTED' ? <Text style={styles.hint}>{en.kyc.tryAgainHint}</Text> : null}
        </View>
      ) : null}

      {/* ---------- STEP 1 · ID details ---------- */}
      {!loading && isDraft && !editingDetails ? (
        <View style={styles.card}>
          <Text style={styles.stepTag}>{en.kyc.stepId}</Text>
          <Text style={styles.hint}>{en.kyc.draftSaved}</Text>
          <Button label={en.kyc.changeDetails} variant="secondary" onPress={() => setEditingDetails(true)} />
        </View>
      ) : null}

      {!loading && showDetailsForm ? (
        <View style={styles.card}>
          <Text style={styles.stepTag}>{submission ? en.kyc.stepId : en.kyc.stepIdFirst}</Text>
          <Text style={styles.hint}>{en.kyc.idTypeHint}</Text>

          <Text style={styles.label}>{en.kyc.idType}</Text>
          <View style={styles.tags}>
            {ID_TYPES.map((type) => {
              const on = idType === type;
              return (
                <Pressable
                  key={type}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={(en.kyc.idTypes as Record<string, string>)[type]}
                  onPress={() => setIdType(type)}
                  style={({ pressed }) => [styles.tag, on && styles.tagOn, pressed && styles.pressed]}
                >
                  <Text style={[styles.tagText, on && styles.tagTextOn]}>
                    {(en.kyc.idTypes as Record<string, string>)[type]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{isAadhaar ? en.kyc.idNumberAadhaar : en.kyc.idNumber}</Text>
          <Controller
            control={control}
            name="idNumber"
            rules={{
              required: isAadhaar ? en.kyc.idInvalidAadhaar : en.kyc.idInvalid,
              pattern: isAadhaar
                ? { value: /^\d{12}$/, message: en.kyc.idInvalidAadhaar }
                : { value: /^[A-Za-z0-9]{4,20}$/, message: en.kyc.idInvalid },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                value={isAadhaar ? groupDigits(value) : value}
                onChangeText={(text) => onChange(isAadhaar ? text.replace(/\D/g, '').slice(0, 12) : text)}
                onBlur={onBlur}
                placeholder={isAadhaar ? en.kyc.idNumberPlaceholderAadhaar : en.kyc.idNumberPlaceholder}
                placeholderTextColor={Colors.light.textMuted}
                autoCapitalize={isAadhaar ? 'none' : 'characters'}
                autoCorrect={false}
                keyboardType={isAadhaar ? 'number-pad' : 'default'}
                maxLength={isAadhaar ? 14 : 20}
                accessibilityLabel={isAadhaar ? en.kyc.idNumberAadhaar : en.kyc.idNumber}
                accessibilityHint={isAadhaar ? en.kyc.idHintAadhaar : en.kyc.idHintGeneral}
                style={[styles.input, errors.idNumber ? styles.inputError : null]}
              />
            )}
          />
          {errors.idNumber ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {errors.idNumber.message}
            </Text>
          ) : null}
          <Text style={styles.hint}>{isAadhaar ? en.kyc.idHintAadhaar : en.kyc.idHintGeneral}</Text>

          <Text style={styles.consentText}>{en.kyc.consentTerms}</Text>
          <Controller
            control={control}
            name="consent"
            rules={{ required: en.kyc.consentRequired }}
            render={({ field: { onChange, value } }) => (
              <View style={styles.checkRow}>
                <Switch
                  value={value}
                  onValueChange={onChange}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: value }}
                  accessibilityLabel={en.kyc.consentLabel}
                  trackColor={{ false: Colors.light.border, true: Colors.light.primary }}
                />
                <Text style={styles.checkLabel}>{en.kyc.consentLabel}</Text>
              </View>
            )}
          />
          {errors.consent ? <Text style={styles.error}>{en.kyc.consentRequired}</Text> : null}

          {serverError ? <AttentionBanner tone="coral" icon="alert-circle" message={serverError} /> : null}

          <Button
            label={starting ? en.kyc.starting : submission ? en.kyc.saveDetails : en.kyc.start}
            variant="primary"
            size="lg"
            onPress={() => void onStart()}
            disabled={starting}
          />
          {isDraft && editingDetails ? (
            <Pressable accessibilityRole="button" onPress={() => setEditingDetails(false)} style={styles.linkRow}>
              <Text style={styles.link}>{en.kyc.cancel}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* ---------- STEP 2 · Photos ---------- */}
      {!loading && showPhotos ? (
        <View style={styles.card}>
          <Text style={styles.stepTag}>{en.kyc.stepPhotos}</Text>
          <Text style={styles.hint}>{isAadhaar ? en.kyc.uploadHintAadhaar : en.kyc.uploadHintOther}</Text>

          {DOC_ORDER.map((docType) => {
            const stored = storedDocs.some((d) => d.docType === docType);
            const preview = previews[docType];
            const busy = busyDoc === docType;
            const failed = docError?.docType === docType;
            return (
              <View key={docType} style={styles.docRow}>
                <View style={styles.docThumb}>
                  {preview ? (
                    <Image source={{ uri: preview }} style={styles.thumbImg} accessibilityLabel={docLabel(docType)} />
                  ) : stored ? (
                    <Ionicons name="checkmark-circle" size={26} color={Colors.light.primary} />
                  ) : (
                    <Ionicons name="image-outline" size={24} color={Colors.light.textMuted} />
                  )}
                </View>
                <View style={styles.docBody}>
                  <Text style={styles.docName}>{docLabel(docType)}</Text>
                  <Text style={[styles.hint, failed ? styles.error : null]}>
                    {busy
                      ? en.kyc.uploadingDoc
                      : failed
                        ? docError?.message
                        : stored
                          ? en.kyc.docSaved
                          : en.kyc.docRequired}
                  </Text>
                </View>
                {busy ? (
                  <ActivityIndicator color={Colors.light.primary} />
                ) : (
                  <Button
                    label={failed ? en.kyc.retryUpload : stored ? en.kyc.replaceDoc : en.kyc.addDoc(docLabel(docType))}
                    variant={stored ? 'secondary' : 'primary'}
                    onPress={() => offerPhotoSource(docType)}
                    disabled={busyDoc !== null || submitting}
                  />
                )}
              </View>
            );
          })}

          {!allDocs ? <Text style={styles.hint}>{en.kyc.photosRequired}</Text> : null}
          {serverError ? <AttentionBanner tone="coral" icon="alert-circle" message={serverError} /> : null}

          <Button
            label={submitting ? en.kyc.submitting : en.kyc.submitReview}
            variant="primary"
            size="lg"
            onPress={onSubmitDocs}
            disabled={!canSubmit}
          />
          {!allDocs ? <Text style={styles.hint}>{en.kyc.submitBlocked}</Text> : null}
        </View>
      ) : null}

      <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.linkRow}>
        <Ionicons name="chevron-back" size={16} color={Colors.light.textMuted} />
        <Text style={styles.link}>{en.common.back}</Text>
      </Pressable>
    </CollapsibleScreen>
  );
}

const styles = StyleSheet.create({
  steps: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 10,
  },
  step: { flex: 1, alignItems: 'center', gap: 5, position: 'relative' },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: SoftLine.rule,
  },
  stepDotOn: { backgroundColor: Colors.light.accent, borderColor: Colors.light.accent },
  stepNum: { fontFamily: Fonts.bodyBold, fontSize: 12, color: Colors.light.textMuted },
  stepNumOn: { color: Colors.light.primaryDeep },
  stepText: {
    fontFamily: Fonts.bodySemi,
    fontSize: 10.5,
    lineHeight: 13,
    textAlign: 'center',
    color: Colors.light.textMuted,
  },
  stepTextOn: { color: Colors.light.primaryDeep, fontFamily: Fonts.bodyBold },
  stepLine: {
    position: 'absolute',
    top: 13,
    left: '62%',
    right: '-38%',
    height: 1,
    backgroundColor: SoftLine.rule,
  },
  stepLineOn: { backgroundColor: Colors.light.accentSoft },

  pressed: { opacity: 0.85 },
  intro: { ...TypeScale.body, fontSize: 12.5, lineHeight: 19, color: Colors.light.textMuted },
  /** Soft surface: white face, light rim, 3/4 navy lift. */
  card: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.surface,
    borderColor: Colors.light.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  cardTitle: {
    ...TypeScale.cardTitle,
    fontSize: 13.5,
    fontFamily: Fonts.bodySemi,
    letterSpacing: -0.1,
    color: Colors.light.text,
    flexShrink: 1,
  },
  stepTag: {
    ...TypeScale.caption,
    fontSize: 9.5,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.accentInk,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.22)',
    borderRadius: 10,
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.two,
  },
  infoLabel: { ...TypeScale.caption, color: Colors.light.textMuted },
  infoValue: { ...TypeScale.bodySm, fontFamily: Fonts.bodyBold, color: Colors.light.text },
  hint: { ...TypeScale.caption, color: Colors.light.textMuted },
  label: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  tag: {
    borderWidth: 1,
    borderColor: SoftLine.rule,
    borderRadius: Radius.pill,
    paddingVertical: 7,
    paddingHorizontal: Spacing.mid,
    minHeight: 36,
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
  },
  tagOn: { backgroundColor: Colors.light.accentSoft, borderColor: 'rgba(20,184,166,0.45)' },
  tagText: { ...TypeScale.label, fontSize: 11.5, fontFamily: Fonts.bodySemi, color: Colors.light.textMuted },
  tagTextOn: { color: Colors.light.accentInk, fontFamily: Fonts.bodyBold },
  /** Pressed field — soft-UI input. */
  input: {
    borderWidth: 1,
    borderColor: SoftLine.rule,
    borderRadius: SoftRadius.control,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.two,
    minHeight: 48,
    backgroundColor: '#F1F4F9',
    ...TypeScale.body,
    color: Colors.light.text,
  },
  inputError: { borderColor: Colors.light.danger },
  consentText: { ...TypeScale.caption, fontSize: 11.5, lineHeight: 18, color: Colors.light.textMuted },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 48 },
  checkLabel: { ...TypeScale.bodySm, color: Colors.light.text, flexShrink: 1 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.mid, minHeight: 56 },
  docThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.light.accentTint,
  },
  thumbImg: { width: 48, height: 48 },
  docBody: { flex: 1, minWidth: 0, gap: 2 },
  docName: { ...TypeScale.label, fontFamily: Fonts.bodyBold, color: Colors.light.text },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'center', paddingVertical: Spacing.one },
  link: { ...TypeScale.bodySm, color: Colors.light.textMuted },
  error: { ...TypeScale.bodySm, color: Colors.light.danger },
});
