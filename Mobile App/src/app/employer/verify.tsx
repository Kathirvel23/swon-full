import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import {
  employerVerificationApi,
  type EmployerCheckKind,
  type EmployerCheckStatus,
} from '@/api/employer';
import { SoftSurface } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { TextField } from '@/components/ui';
import { Border, Colors, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';

/**
 * Hirer verification centre — KYC + MSME, both decided by an admin.
 *
 * Signup and browsing stay open (the owner's rule): this screen only explains
 * what is missing and why publishing a job needs both checks. Nothing here can
 * mark a check VERIFIED — the badge comes from the server's decision.
 */

const DARK = { primary: '#10243D', mintSoft: '#75E6C1', accent: '#36D6A5' } as const;

const STATUS_LOOK: Record<
  EmployerCheckStatus,
  { label: string; ink: string; soft: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  NOT_STARTED: { label: 'Not started', ink: '#4A5A6B', soft: '#EDF1F6', icon: 'ellipse-outline' },
  SUBMITTED: { label: 'Submitted', ink: Colors.light.warningInk, soft: Colors.light.warningSoft, icon: 'hourglass-outline' },
  UNDER_REVIEW: { label: 'Under review', ink: Colors.light.warningInk, soft: Colors.light.warningSoft, icon: 'time-outline' },
  VERIFIED: { label: 'Verified', ink: Colors.light.success, soft: Colors.light.successSoft, icon: 'checkmark-circle' },
  REJECTED: { label: 'Action needed', ink: Colors.light.danger, soft: Colors.light.dangerSoft, icon: 'alert-circle' },
};

const CHECK_COPY: Record<EmployerCheckKind, { icon: keyof typeof Ionicons.glyphMap; title: string; blurb: string }> = {
  KYC: {
    icon: 'id-card-outline',
    title: 'Identity (KYC)',
    blurb: 'PAN or Aadhaar of the signer, plus a selfie.',
  },
  MSME: {
    icon: 'briefcase-outline',
    title: 'MSME (Udyam)',
    blurb: 'Udyam number, checked on the government portal.',
  },
};

function StatusPill({ status }: { status: EmployerCheckStatus }) {
  const look = STATUS_LOOK[status];
  return (
    <View style={[s.pill, { backgroundColor: look.soft }]}>
      <Ionicons name={look.icon} size={12} color={look.ink} />
      <Text style={[s.pillText, { color: look.ink }]}>{look.label}</Text>
    </View>
  );
}

export default function EmployerVerifyScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useQuery({
    queryKey: ['employer-verification'],
    queryFn: employerVerificationApi.status,
    retry: 1,
  });

  const [udyam, setUdyam] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: () => employerVerificationApi.submitMsme(udyam.trim().toUpperCase()),
    onSuccess: async () => {
      setUdyam('');
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ['employer-verification'] });
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (e) => setServerError(errorMessage(e)),
  });

  const data = status.data;
  const checks = data?.checks ?? [];
  const done = checks.filter((check) => check.status === 'VERIFIED').length;
  const total = checks.length || 2;
  const pct = Math.round((done / total) * 100);

  const onSend = () => {
    setServerError(null);
    if (!/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/.test(udyam.trim().toUpperCase())) {
      setFormError('Enter the number exactly as printed: UDYAM-TN-01-0012345');
      return;
    }
    setFormError(null);
    submit.mutate();
  };

  return (
    <Screen title="Verification">
      {status.isLoading ? (
        <View style={s.loading}>
          <ActivityIndicator color={Colors.light.primary} />
        </View>
      ) : null}

      {status.isError ? (
        <View style={s.notice}>
          <Ionicons name="alert-circle" size={18} color={Colors.light.danger} />
          <Text style={s.noticeText}>{errorMessage(status.error)}</Text>
        </View>
      ) : null}

      {/* ---------- summary ---------- */}
      <View style={s.heroCard}>
        <LinearGradient
          colors={['#10243D', '#0C3340', '#0E4A47']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={s.heroArc} pointerEvents="none" />
        <Text style={s.heroKicker}>VERIFY TO HIRE</Text>
        <View style={s.heroNumRow}>
          <Text style={s.heroNum}>{`${done} / ${total}`}</Text>
          <Text style={s.heroNumSub}>checks done</Text>
        </View>
        <Text numberOfLines={2} style={s.heroNote}>
          {data?.canHire
            ? 'You are cleared to publish jobs and hire workers.'
            : 'You can browse and sign up freely — both checks are needed before a job goes live.'}
        </Text>
        <View accessibilityLabel={`${done} of ${total} checks verified`} style={s.heroTrack}>
          <View style={[s.heroFill, { width: `${Math.max(0, Math.min(100, pct))}%` as `${number}%` }]} />
        </View>
      </View>

      {/* ---------- checks ---------- */}
      {checks.map((check) => {
        const copy = CHECK_COPY[check.kind];
        const isMsme = check.kind === 'MSME';
        const locked = check.status === 'SUBMITTED' || check.status === 'UNDER_REVIEW';
        return (
          <SoftSurface key={check.kind} padding={Spacing.three}>
            <View style={s.rowHead}>
              <View style={s.iconTile}>
                <Ionicons name={copy.icon} size={18} color={DARK.primary} />
              </View>
              <View style={s.rowCopy}>
                <Text style={s.rowTitle}>{copy.title}</Text>
                <Text numberOfLines={3} style={s.rowBlurb}>
                  {copy.blurb}
                </Text>
              </View>
              <StatusPill status={check.status} />
            </View>

            {check.status === 'REJECTED' && check.rejectionReason ? (
              <View style={s.reason}>
                <Ionicons name="information-circle" size={15} color={Colors.light.danger} />
                <Text style={s.reasonText}>{check.rejectionReason}</Text>
              </View>
            ) : null}

            {check.status === 'VERIFIED' ? (
              <Text style={s.meta}>
                {check.reference ? `Verified · ${check.reference}` : 'Verified by the review team'}
              </Text>
            ) : locked ? (
              <Text style={s.meta}>With the review team — you will get a notification.</Text>
            ) : isMsme ? (
              <View style={s.form}>
                <TextField
                  label="Udyam registration number"
                  value={udyam}
                  onChangeText={(value) => {
                    setUdyam(value.toUpperCase());
                    setFormError(null);
                  }}
                  placeholder="e.g. UDYAM-TN-01-0012345"
                  autoCapitalize="characters"
                  error={formError ?? undefined}
                />
                <Button
                  label={check.status === 'REJECTED' ? 'Resubmit for review' : 'Submit for review'}
                  variant="primary"
                  size="md"
                  loading={submit.isPending}
                  onPress={onSend}
                />
              </View>
            ) : (
              <View style={s.form}>
                <Button
                  label={check.status === 'REJECTED' ? 'Re-do KYC' : 'Start KYC'}
                  variant="primary"
                  size="md"
                  onPress={() => router.push('/verify')}
                />
              </View>
            )}
          </SoftSurface>
        );
      })}

      {serverError ? (
        <View style={s.notice}>
          <Ionicons name="alert-circle" size={18} color={Colors.light.danger} />
          <Text style={s.noticeText}>{serverError}</Text>
        </View>
      ) : null}

      <Text style={s.footnote}>
        Both checks are reviewed by a person, not a script — usually within 24 hours. Hiring stays
        blocked until both show Verified, so workers can trust who is posting.
      </Text>

      <Pressable accessibilityRole="button" onPress={() => router.push('/employer/profile')} style={s.back}>
        <Text style={s.backText}>{'← Back to profile'}</Text>
      </Pressable>
    </Screen>
  );
}

const s = StyleSheet.create({
  loading: { paddingVertical: Spacing.four, alignItems: 'center' },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: Colors.light.dangerSoft,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  noticeText: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.danger, flex: 1 },

  heroCard: {
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
    overflow: 'hidden',
    backgroundColor: DARK.primary,
  },
  heroArc: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: 'rgba(117,230,193,0.14)',
    top: -90,
    right: -50,
  },
  heroKicker: {
    fontFamily: Fonts.bodyExtra,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: DARK.mintSoft,
  },
  heroNumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 },
  heroNum: {
    fontFamily: Fonts.display,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1,
    color: Colors.light.onPrimary,
  },
  heroNumSub: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: 'rgba(255,255,255,0.78)',
  },
  heroNote: {
    fontFamily: Fonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 17,
    marginBottom: 12,
    color: 'rgba(255,255,255,0.72)',
  },
  heroTrack: {
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.24)',
    overflow: 'hidden',
  },
  heroFill: { height: '100%', borderRadius: Radius.pill, backgroundColor: DARK.accent },

  rowHead: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9FBF5',
    borderWidth: Border.hairline,
    borderColor: '#D3F2E7',
  },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontFamily: Fonts.bodyBold, fontSize: 15, color: Colors.light.text },
  rowBlurb: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.textMuted },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  pillText: { fontFamily: Fonts.bodyBold, fontSize: 10.5 },

  reason: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.dangerSoft,
  },
  reasonText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    lineHeight: 16,
    color: Colors.light.danger,
    flex: 1,
  },

  meta: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    marginTop: Spacing.two,
  },
  form: { gap: Spacing.three, marginTop: Spacing.three },

  footnote: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    lineHeight: 17,
  },
  back: { alignSelf: 'flex-start', paddingVertical: Spacing.two },
  backText: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.primary },
});
