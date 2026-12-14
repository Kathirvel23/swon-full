import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DevCredits } from '@/components/DevCredits';
import { errorMessage } from '@/api/client';
import { authApi } from '@/api/auth';
import { notificationsApi } from '@/api/kyc';
import { roleChangeApi } from '@/api/roleChange';
import { resetGuide } from '@/lib/guide';
import { employerVerificationApi } from '@/api/employer';
import { VerificationBadge } from '@/components/verification-badge';
import { Sheet } from '@/components/feedback';
import { SectionHeading, SoftSurface } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Chip, TextField } from '@/components/ui';
import { Border, Colors, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, LOCALES, useT } from '@/i18n';
import { useSession } from '@/store/session';

/**
 * V3 host "Me": identity card (navy initials disc, name, org KYC), the
 * TrustScore panel (ring + three stat tiles + mint progress bars), the ACCOUNT
 * rows as one grouped list, the org profile form, the active sessions and the
 * danger sign-out.
 *
 * Presentation pass (Navy + Mint): the four account rows were four separate
 * floating cards and now share one grouped card with hairline dividers; the
 * profile bars moved from the navy gradient to the mint accent (progress is the
 * one place mint earns its keep); KYC state reads as a tinted pill instead of a
 * bare glyph. PATCH /me/org, the field values, area filtering, locale switch,
 * sessions and logout are unchanged.
 */

type SessionRow = {
  publicId: string;
  userAgent?: string | null;
  issuedAt: string;
  lastUsedAt?: string | null;
  current: boolean;
};

const shortAgent = (ua?: string | null): string => {
  if (!ua) return 'Another device';
  const trimmed = ua.length > 40 ? `${ua.slice(0, 40)}…` : ua;
  return trimmed;
};

/** Grouped list row — 36dp mint tile, title/sub, trailing chevron. */
function SettingsRow({
  icon,
  title,
  sub,
  onPress,
  open,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub?: string;
  onPress: () => void;
  open?: boolean;
  /** last row in the group: no divider */
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      onPress={onPress}
      style={({ pressed }) => [s.listRow, last === true && s.listRowLast, pressed && s.pressed]}
    >
      <View style={s.lrIcon}>
        <Ionicons name={icon} size={18} color={Colors.light.primary} />
      </View>
      <View style={s.lrMain}>
        <Text numberOfLines={1} style={s.lrTitle}>
          {title}
        </Text>
        {sub ? (
          <Text numberOfLines={1} style={s.lrSub}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Ionicons
        name={open === undefined ? 'chevron-forward' : open ? 'chevron-down' : 'chevron-forward'}
        size={18}
        color={Colors.light.textMuted}
      />
    </Pressable>
  );
}

const WORDMARK_LIGHT = require('../../../assets/brand/swon-wordmark-light.png') as ImageSourcePropType;

/** The dashboard's dark surface — the profile hero must read as the same card. */
const DARK = {
  primary: '#10243D',
  mintSoft: '#75E6C1',
  accent: '#36D6A5',
} as const;

export default function EmployerProfileScreen() {
  const { t, locale, setLocale } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();

  const me = useQuery({ queryKey: ['me'], queryFn: authApi.me, retry: 1 });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: authApi.sessions, retry: 1 });
  const unread = useQuery({ queryKey: ['inbox-unread'], queryFn: notificationsApi.unreadCount, retry: 1 });
  const verification = useQuery({
    queryKey: ['employer-verification'],
    queryFn: employerVerificationApi.status,
    retry: 1,
  });

  const [languageOpen, setLanguageOpen] = useState(false);

  // Switch role (employer → worker): ask WHY, then the server switches right
  // away — no approval queue. The reason is kept for support.
  const [roleAsk, setRoleAsk] = useState(false);
  const [roleReason, setRoleReason] = useState('');
  const [roleErr, setRoleErr] = useState<string | null>(null);
  // Only asked when the target is the worker role: temporary/weekly vs contract.
  const [roleWorkType, setRoleWorkType] = useState<'DAILY' | 'CONTRACT'>('DAILY');
  const askSwitch = useMutation({
    mutationFn: () =>
      roleChangeApi.request({
        toRole: 'worker',
        reason: roleReason.trim(),
        workType: roleWorkType,
      }),
    onSuccess: () => {
      setRoleAsk(false);
      setRoleReason('');
      setRoleErr(null);
      const acc = useSession.getState().account;
      if (acc) session.setAccount({ ...acc, role: 'worker' });
      queryClient.clear();
      router.replace('/worker');
    },
    onError: (e) => setRoleErr(errorMessage(e)),
  });

  const org = me.data?.org;
  const orgNameValue = org?.orgName ?? '';
  const orgTypeValue = org?.orgType ?? 'FIRM';
  const cityValue = org?.city ?? '';
  // The badge must not lie: the server's verify-to-hire verdict (both checks
  // VERIFIED) wins over the legacy org flag when we have it.
  const verified =
    verification.data !== undefined
      ? verification.data.canHire
      : org?.verificationStatus === 'VERIFIED';
  const ratingMilli = org?.avgRatingMilli ?? 0;
  const ratingsCount = org?.ratingsCount ?? 0;
  const pct = org?.completenessPct ?? 0;
  const rating = ratingMilli / 1000;
  // What actually keeps a hirer below 100%: details typed (45) + MSME (25) +
  // signer KYC (30). The card below names those three in plain words.
  const checkStatus = (kind: 'KYC' | 'MSME') =>
    verification.data?.checks.find((c) => c.kind === kind)?.status ?? null;
  const msmeVerified = checkStatus('MSME') === 'VERIFIED';
  const kycVerified = checkStatus('KYC') === 'VERIFIED';
  const businessDone = Boolean(org?.orgName && org.city && org.area && org.addressLine);

  const logout = async () => {
    try {
      if (session.refreshToken) await authApi.logout(session.refreshToken);
    } catch {
      // server-side logout is best-effort; local clear always happens
    }
    await session.clearSession();
    queryClient.clear();
    router.replace('/login');
  };

  const ratingLine = org
    ? en.ratings.summary(org.avgRatingMilli, org.ratingsCount)
    : '';

  const initials =
    (org?.orgName ?? '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0))
      .join('')
      .toUpperCase() || 'H';

  const sessionRows = (sessions.data?.sessions ?? []) as SessionRow[];

  return (
    <Screen title={en.nav.host.profile} tab="profile" hideHeader>
      {/* ---------- navy brand field (same header as the employer dashboard) ---------- */}
      <View style={s.headerWrap}>
        <View style={s.header}>
          <LinearGradient
            colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={['top']}>
            <View style={s.brandRow}>
              <Image
                source={WORDMARK_LIGHT}
                resizeMode="contain"
                style={s.brandLogo}
                accessibilityLabel="SWON"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={en.inbox.title}
                onPress={() => router.push('/inbox')}
                style={({ pressed }) => [s.bell, pressed && s.pressed]}
              >
                <Ionicons name="notifications-outline" size={22} color={Colors.light.onPrimary} />
                {(unread.data?.unread ?? 0) > 0 ? <View style={s.bellNub} /> : null}
              </Pressable>
            </View>
            <View style={s.idRow}>
              <View style={s.avatar}>
                <Text style={s.avatarInitials}>{initials}</Text>
              </View>
              <View style={s.idCopy}>
                <Text numberOfLines={1} style={s.eyebrow}>
                  {`${orgTypeValue} HOST · ${cityValue || '—'}`}
                </Text>
                <Text numberOfLines={1} accessibilityRole="header" style={s.idName}>
                  {orgNameValue || en.auth.homeNoName}
                </Text>
                <VerificationBadge
                  state={verified ? 'verified' : 'pending'}
                  label={verified ? en.verify.verifiedHirer : en.verify.pending}
                  onPress={() => router.push('/employer/verify')}
                />
              </View>
            </View>
          </SafeAreaView>
        </View>
      </View>

      {me.isError ? (
        <View style={s.alert} accessibilityRole="alert">
          <Text style={s.alertText}>{errorMessage(me.error)}</Text>
        </View>
      ) : null}

      {/* ---------- trust hero (card language borrowed from Workforce Today) ---------- */}
      <View style={s.heroCard}>
        <LinearGradient
          colors={['#10243D', '#0C3340', '#0E4A47']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={s.heroArcLg} pointerEvents="none" />
        <View style={s.heroArcSm} pointerEvents="none" />
        <View style={s.heroTop}>
          <Text style={s.heroKicker}>{t.profileUi.trustLabel}</Text>
          <View style={s.heroPill}>
            <Ionicons name="star" size={11} color={DARK.mintSoft} />
            <Text style={s.heroPillText}>{`${ratingsCount} RATINGS`}</Text>
          </View>
        </View>
        <Text
          accessibilityLabel={
            ratingsCount > 0
              ? `Trust score ${rating.toFixed(1)} out of 5 from ${ratingsCount} ratings`
              : `Profile ${pct} percent complete`
          }
          style={s.heroNum}
        >
          {ratingsCount > 0 ? rating.toFixed(1) : `${pct}%`}
          <Text style={s.heroNumSub}>{ratingsCount > 0 ? ' / 5' : ' complete'}</Text>
        </Text>
        <Text numberOfLines={2} style={s.heroNote}>
          {ratingLine}
        </Text>
        <View style={s.heroBarHead}>
          <Text style={s.heroBarLabel}>{`${t.profileUi.barProfile} complete`}</Text>
          <Text style={s.heroBarValue}>{`${pct}%`}</Text>
        </View>
        <View accessibilityLabel={`Profile ${pct} percent complete`} style={s.heroTrack}>
          <View
            style={[s.heroFill, { width: `${Math.max(0, Math.min(100, pct))}%` as `${number}%` }]}
          />
        </View>
        <View style={s.heroCta}>
          <Button
            label={verified ? 'Edit company profile' : 'Verify business'}
            variant="mint"
            size="lg"
            onPress={() => router.push(verified ? '/employer/business' : '/employer/verify')}
          />
        </View>
      </View>

      {/* ---------- what is still missing, named in plain words ---------- */}
      {pct < 100 ? (
        <>
          <SectionHeading icon="checkmark-done-outline" title="TO FINISH" />
          <SoftSurface>
            <SettingsRow
              icon="briefcase-outline"
              title="Company details"
              sub={businessDone ? 'Added' : 'Name, city, area and address'}
              onPress={() => router.push('/employer/business')}
            />
            <SettingsRow
              icon="document-text-outline"
              title="Udyam (MSME) number"
              sub={msmeVerified ? 'Verified' : 'Unlocks the MSME badge and 25%'}
              onPress={() => router.push('/employer/verify')}
            />
            <SettingsRow
              icon="shield-checkmark-outline"
              title="Signer KYC"
              sub={kycVerified ? 'Verified' : 'PAN + Aadhaar of the person who signs'}
              onPress={() => router.push('/employer/verify')}
              last
            />
          </SoftSurface>
        </>
      ) : null}

      {/* ---------- business profile: one tap instead of a form in the tab ---------- */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.profileUi.businessCard}
        onPress={() => router.push('/employer/business')}
        style={({ pressed }) => pressed && s.pressed}
      >
        <SoftSurface padding={Spacing.three} style={s.bizCard}>
          <View style={s.bizIcon}>
            <Ionicons name="briefcase-outline" size={18} color={Colors.light.primary} />
          </View>
          <View style={s.bizCopy}>
            <Text style={s.bizKicker}>{t.profileUi.businessCard}</Text>
            <Text numberOfLines={1} style={s.bizName}>
              {org?.orgName ?? t.profileUi.businessCardEmpty}
            </Text>
            <Text numberOfLines={1} style={s.bizSub}>
              {orgTypeValue} · {cityValue || t.profileUi.businessCardSub}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.textMuted} />
        </SoftSurface>
      </Pressable>

      {/* ---------- stat strip (white card, dashboard rhythm) ---------- */}
      <SoftSurface padding={Spacing.three}>
        <View style={s.trustStats}>
          <View style={s.ts}>
            <Text style={s.tsValue}>{org?.jobsPostedCount ?? 0}</Text>
            <Text style={s.tsLabel}>POSTED</Text>
          </View>
          <View style={s.ts}>
            <Text style={s.tsValue}>{ratingsCount}</Text>
            <Text style={s.tsLabel}>RATINGS</Text>
          </View>
          <View style={s.ts}>
            <Text style={s.tsValue}>{`${pct}%`}</Text>
            <Text style={s.tsLabel}>PROFILE</Text>
          </View>
        </View>
      </SoftSurface>

      {/* --- business: who you are and what lets you hire --- */}
      <SectionHeading icon="business-outline" title="BUSINESS" />
      <SoftSurface>
        <SettingsRow
          icon="shield-checkmark-outline"
          title="Business verification"
          sub={
            verification.data?.canHire
              ? 'KYC and MSME verified — you can hire'
              : 'KYC and MSME needed to hire · tap to verify'
          }
          onPress={() => router.push('/employer/verify')}
        />
        <SettingsRow
          icon="business-outline"
          title={t.profileUi.rowProfile}
          sub={org ? `${orgTypeValue} · ${cityValue}` : t.profileUi.rowProfileSub}
          onPress={() => router.push('/employer/business')}
        />
      </SoftSurface>

      {/* --- workforce: the people and the money, in one place --- */}
      <SectionHeading icon="people-outline" title="WORKFORCE" />
      <SoftSurface>
        <SettingsRow
          icon="people-outline"
          title={en.shell.workersTitle}
          sub={en.shell.workersEmpty}
          onPress={() => router.push('/employer/workers')}
        />
        <SettingsRow
          icon="cash-outline"
          title={t.profileUi.rowPayments}
          sub="Pending, paid and failed payments"
          onPress={() => router.push('/employer/payments')}
        />
      </SoftSurface>

      <SectionHeading icon="options-outline" title="ACCOUNT" />
      <SoftSurface>
        <SettingsRow
          icon="notifications-outline"
          title={t.profileUi.rowNotifications}
          sub={t.profileUi.rowNotificationsSub}
          onPress={() => router.push('/prefs')}
        />
        <SettingsRow
          icon="refresh-outline"
          title={t.profileUi.switchRole}
          sub={`${t.profileUi.roleNow}: ${t.common.roleEmployer}`}
          onPress={() => (setRoleErr(null), setRoleAsk(true))}
        />
        <SettingsRow
          icon="play-circle-outline"
          title={t.hirer.replayGuide}
          sub={t.hirer.replayGuideSub}
          onPress={() => {
            void resetGuide('employer');
            Alert.alert(t.hirer.replayGuide, t.hirer.replayDone);
          }}
        />
        <SettingsRow
          icon="language-outline"
          title={en.profileUi.language}
          sub={LOCALES.find((l) => l.code === locale)?.label ?? LOCALES[0].label}
          onPress={() => setLanguageOpen(true)}
          last
        />
      </SoftSurface>

      {/* Switch role — collect the "why" here, before the conversion screen */}
      <Sheet visible={roleAsk} onClose={() => setRoleAsk(false)} title={t.profileUi.switchRoleAsk}>
        <Text style={s.lrSub}>{t.profileUi.switchRoleAskBody}</Text>
        <TextField
          label={t.profileUi.switchRoleReasonLabel}
          value={roleReason}
          onChangeText={setRoleReason}
          placeholder={t.profileUi.switchRoleReasonPlaceholder}
          multiline
          maxLength={500}
          error={
            roleErr ??
            (roleReason.trim().length > 0 && roleReason.trim().length < 10
              ? t.profileUi.switchRoleReasonShort
              : undefined)
          }
        />
        <Text style={s.roleTypeLabel}>{t.auth.workTypeLabel}</Text>
        <View style={s.roleTypeRow}>
          {(['DAILY', 'CONTRACT'] as const).map((k) => {
            const picked = roleWorkType === k;
            return (
              <Pressable
                key={k}
                accessibilityRole="radio"
                accessibilityState={{ selected: picked }}
                onPress={() => setRoleWorkType(k)}
                style={[s.roleType, picked && s.roleTypeOn]}
              >
                <Ionicons
                  name={k === 'DAILY' ? 'sunny-outline' : 'calendar-outline'}
                  size={15}
                  color={picked ? Colors.light.primary : Colors.light.textMuted}
                />
                <Text style={[s.roleTypeText, picked && s.roleTypeTextOn]}>
                  {k === 'DAILY' ? t.auth.workTypeDaily : t.auth.workTypeContract}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Button
          label={askSwitch.isPending ? t.profileUi.switchRoleSending : t.profileUi.switchRoleSend}
          primary
          disabled={roleReason.trim().length < 10}
          loading={askSwitch.isPending}
          onPress={() => askSwitch.mutate()}
        />
      </Sheet>

      <Sheet
        visible={languageOpen}
        onClose={() => setLanguageOpen(false)}
        title={en.profileUi.language}
      >
        {LOCALES.map((option) => {
          const active = option.code === locale;
          return (
            <Pressable
              key={option.code}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={option.label}
              onPress={() => {
                setLocale(option.code);
                setLanguageOpen(false);
              }}
              style={s.langRow}
            >
              <View style={s.langText}>
                <Text style={s.lrTitle}>{option.label}</Text>
                <Text style={s.lrSub}>{option.english}</Text>
              </View>
              {active ? <Ionicons name="checkmark-circle" size={22} color={Colors.light.success} /> : null}
            </Pressable>
          );
        })}
      </Sheet>

      {/* --- sessions --- */}
      <SectionHeading icon="phone-portrait-outline" title="SESSIONS" />
      <SoftSurface>
        {sessions.isError ? (
          <View style={s.statePane}>
            <Text style={s.error}>{errorMessage(sessions.error)}</Text>
          </View>
        ) : null}
        {!sessions.isError && sessions.isPending ? (
          <View style={s.statePane}>
            <Text style={s.muted}>{en.common.loading}</Text>
          </View>
        ) : null}
        {sessionRows.length === 0 && !sessions.isPending && !sessions.isError ? (
          <View style={s.statePane}>
            <Text style={s.muted}>{en.common.signedInAs(en.common.roleEmployer)}</Text>
          </View>
        ) : null}
        {sessionRows.map((row, i) => (
          <View
            key={row.publicId}
            style={[s.listRow, i === sessionRows.length - 1 && s.listRowLast]}
          >
            <View style={s.lrIcon}>
              <Ionicons name="phone-portrait-outline" size={18} color={Colors.light.primary} />
            </View>
            <View style={s.lrMain}>
              <Text numberOfLines={1} style={s.lrTitle}>
                {row.current ? 'This device' : shortAgent(row.userAgent)}
              </Text>
            </View>
            <Chip label="Current" size="sm" selected={row.current} />
          </View>
        ))}
      </SoftSurface>

      {/* --- sign-out --- */}
      <Button label={en.common.logout} variant="danger" onPress={() => void logout()} />

      <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />

      <DevCredits />
    </Screen>
  );
}

const s = StyleSheet.create({
  pressed: {
    opacity: 0.85,
  },
  error: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  saved: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.success,
    flexShrink: 1,
  },
  muted: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  alert: {
    backgroundColor: Colors.light.dangerSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },
  alertText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  noteOk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.successSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },

  // --- navy header (same field as the employer dashboard) ---
  headerWrap: {
    marginHorizontal: -Spacing.three,
    marginTop: -Spacing.three,
  },
  header: {
    backgroundColor: DARK.primary,
    paddingHorizontal: Spacing.three,
    paddingTop: 12,
    paddingBottom: 18,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    overflow: 'hidden',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandLogo: { width: 88, height: 26 },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bellNub: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DARK.accent,
    borderWidth: 2,
    borderColor: DARK.primary,
  },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.mid },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarInitials: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: Colors.light.onPrimary,
  },
  idCopy: { flex: 1, minWidth: 0, gap: 1 },
  eyebrow: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.55)',
  },
  idName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: Colors.light.onPrimary,
  },

  // --- trust hero ---
  heroCard: {
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
    overflow: 'hidden',
    backgroundColor: DARK.primary,
  },
  heroArcLg: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 1,
    borderColor: 'rgba(117,230,193,0.14)',
    top: -96,
    right: -54,
  },
  heroArcSm: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    bottom: -48,
    right: 38,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  heroKicker: {
    fontFamily: Fonts.bodyExtra,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: DARK.mintSoft,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: Border.thin,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  heroPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    lineHeight: 15,
    color: Colors.light.onPrimary,
  },
  heroNum: {
    fontFamily: Fonts.display,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1,
    marginTop: 10,
    color: Colors.light.onPrimary,
  },
  heroNumSub: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    color: 'rgba(255,255,255,0.72)',
  },
  heroNote: {
    fontFamily: Fonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.72)',
  },
  heroBarHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 6,
  },
  heroBarLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.62)',
  },
  heroBarValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: DARK.mintSoft,
    fontVariant: ['tabular-nums'],
  },
  heroTrack: {
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  heroFill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: DARK.accent,
  },
  heroCta: { marginTop: 16, alignSelf: 'flex-start' },
  bizCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  bizIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentSoft,
  },
  bizCopy: {
    flex: 1,
    gap: 1,
  },
  bizKicker: {
    fontSize: 9.5,
    lineHeight: 13,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.4,
    color: Colors.light.textMuted,
  },
  bizName: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  bizSub: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  trustStats: {
    flexDirection: 'row',
    gap: Spacing.half + 2,
  },
  ts: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 1,
    backgroundColor: Colors.light.background,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  tsValue: {
    fontFamily: Fonts.display,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.light.text,
  },
  tsLabel: {
    fontSize: 9.5,
    lineHeight: 13,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.4,
    color: Colors.light.textMuted,
  },
  // --- grouped rows ---
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    minHeight: 56,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  listRowLast: {
    borderBottomWidth: 0,
  },
  statePane: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    minHeight: 56,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  langText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  lrIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  lrMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  lrTitle: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  lrSub: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },

  // --- form ---
  formBody: {
    gap: Spacing.three,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    ...TypeScale.label,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  areaBox: {
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.background,
    padding: Spacing.two,
  },
  areaScroll: {
    maxHeight: 180,
  },
  areaScrollInner: {
    paddingVertical: Spacing.one,
  },

  // ---- switch role: work type pills (temporary vs contract basis) ----
  roleTypeLabel: {
    marginTop: Spacing.two,
    marginBottom: Spacing.one,
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
  },
  roleTypeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  roleType: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  roleTypeOn: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.accentTint,
  },
  roleTypeText: {
    fontSize: 12.5,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textSecondary,
  },
  roleTypeTextOn: {
    color: Colors.light.primary,
  },
});
