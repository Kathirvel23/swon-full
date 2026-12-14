import { SectionHeading } from '@/components/patterns';
import { photoSourceForCategory } from '@/constants/jobPhotos';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { applicationsApi } from '@/api/applications';
import { pageRows, paymentsApi, type EarningRow } from '@/api/attendance';
import { authApi } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { jobsApi, type JobCard } from '@/api/jobs';
import { notificationsApi } from '@/api/kyc';
import { matchingApi } from '@/api/matching';
import { AttentionBanner } from '@/components/marketplace';
import { GuideTour } from '@/components/guideTour';
import { hasSeenGuide, markGuideSeen } from '@/lib/guide';
import { Enter, Skeleton, useScreenEnter } from '@/components/motion';
import { TabBar } from '@/components/TabBar';
import { StatusChip } from '@/components/ui';
import { VerificationBadge } from '@/components/verification-badge';
import {
  Border,
  Colors,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
  TypeScale,
} from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { rupees } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { LinearGradient } from 'expo-linear-gradient';
import * as SecureStore from 'expo-secure-store';
import Svg, { Circle } from 'react-native-svg';

const WORDMARK_LIGHT = require('../../../assets/brand/swon-wordmark-light.png') as ImageSourcePropType;

/**
 * Worker home (UI brief 2026-11-09 — navy/mint marketplace dashboard).
 *
 * Visual journey: header → floating search → Find Nearby Jobs banner → four
 * shortcuts → My Overview → Complete your profile → live work + recommended.
 *
 * Every number on this screen is an existing API value or a straight sum of
 * one (same queries and cache keys as before). No backend calls were added or
 * changed; the curved TabBar is untouched and stays in normal flow, so the
 * scroll content can never slide under it.
 */

const DASH = {
  forest: '#09182B',
  primary: '#10243D',
  ink: '#10243D',
  /** page canvas */
  canvas: '#F4F7F8',
  card: '#FFFFFF',
  /** pale mint surface for icon tiles and tints */
  mint: '#E9FBF5',
  mintBorder: '#D3F2E7',
  /** soft mint typography on dark navy */
  mintSoft: '#75E6C1',
  /** accent mint for fills and progress */
  accent: '#36D6A5',
  /** readable mint for text on pale surfaces */
  accentInk: '#0B6E57',
  border: '#E6EBEF',
  muted: Colors.light.textMuted,
} as const;

/** Prototype hero greeting line — i18n by time of day. */
function greetingFor(hour: number): string {
  if (hour < 12) return en.worker.greetMorning;
  if (hour < 17) return en.worker.greetAfternoon;
  return en.worker.greetEvening;
}

const paySuffixFor = (payType: JobCard['payType']): string =>
  payType === 'HOUR' ? en.jobs.perHour : payType === 'DAY' ? en.jobs.perDay : en.jobs.perTotal;

/** Glass bell — 42dp, coral unread nub with a deep-navy ring. */
function HeroBell({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={en.inbox.title}
      onPress={onPress}
      style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
    >
      <Ionicons name="notifications-outline" size={22} color={Colors.light.onPrimary} />
      {count > 0 ? (
        <View style={styles.bellBadge}>
          <Text style={styles.bellBadgeText}>{count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Compact FlashMatch offers card — white surface, mint accent, real state only. */
function OffersCard({ pending, onPress }: { pending: number; onPress: () => void }) {
  const has = pending > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={en.quickmatch.offersTitle}
      onPress={onPress}
      style={({ pressed }) => [styles.offerCard, pressed && styles.cardPressed]}
    >
      <View style={styles.offerIcon}>
        <Ionicons name={has ? 'flash' : 'flash-outline'} size={18} color={DASH.primary} />
      </View>
      <View style={styles.offerText}>
        <Text numberOfLines={2} style={styles.offerTitle}>
          {has ? en.quickmatch.offersWaiting(pending) : en.quickmatch.offersTitle}
        </Text>
        <Text numberOfLines={1} style={styles.offerSub}>
          {has ? en.quickmatch.offersTitle : en.quickmatch.offersEmpty}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={DASH.muted} />
    </Pressable>
  );
}

/** Circular completion ring — actual server percentage, nothing derived. */
function ProfileRing({ pct }: { pct: number }) {
  const size = 54;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#CFEFE4" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={DASH.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={styles.ringPct}>{Math.round(clamped)}%</Text>
    </View>
  );
}

/** Fallback glyph for a job card without a photo. */
function iconForCategory(name: string): keyof typeof Ionicons.glyphMap {
  const n = name.toLowerCase();
  if (n.includes('construc')) return 'construct';
  if (n.includes('warehou') || n.includes('logistic') || n.includes('load')) return 'cube';
  if (n.includes('deliver')) return 'bicycle';
  if (n.includes('event')) return 'sparkles';
  if (n.includes('clean') || n.includes('housekeep')) return 'brush';
  if (n.includes('kitchen') || n.includes('cater') || n.includes('food')) return 'restaurant';
  if (n.includes('drive') || n.includes('transport')) return 'car-sport';
  if (n.includes('sale') || n.includes('retail') || n.includes('shop')) return 'cart';
  return 'briefcase';
}

export default function WorkerHomeScreen() {
  const { t } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [homeQ, setHomeQ] = useState('');
  const [availBusy, setAvailBusy] = useState(false);

  const me = useQuery({ queryKey: ['me'], queryFn: authApi.me, retry: 1 });
  // same key as the Explore feed → shared cache, no extra backend load
  const feed = useQuery({
    queryKey: ['jobs-feed', '', 'DATE_DESC'],
    queryFn: () => jobsApi.feed({ sort: 'DATE_DESC' }),
    retry: 1,
  });
  const offers = useQuery({
    queryKey: ['my-offers'],
    queryFn: () => matchingApi.myOffers(),
    retry: 0,
  });
  const earnings = useQuery({
    queryKey: ['my-earnings', 'ALL'],
    queryFn: () => paymentsApi.myEarnings(),
    retry: 0,
  });
  // shared cache with the Applications screen — the server decides "active"
  const activeApps = useQuery({
    queryKey: ['my-apps-active'],
    queryFn: () => applicationsApi.mine({ active: true }),
    retry: 0,
  });
  const unread = useQuery({
    queryKey: ['inbox-unread'],
    queryFn: () => notificationsApi.unreadCount(),
    retry: 1,
  });

  const name = me.data?.workerProfile?.fullName;
  const initial = name?.trim().charAt(0).toUpperCase() ?? '';
  const photoUrl = mediaUrl(me.data?.workerProfile?.photoUrl ?? null);
  const [photoBroken, setPhotoBroken] = useState(false);
  const pct = me.data?.workerProfile?.profileCompletePct ?? 0;

  // ---- availability: one-tap check-in / check-out -------------------------
  // `openToWork` is the flag the matching pool, quick-match and employer crew
  // lists already read. Check-in also writes today's slot so the date-window
  // matching and the profile-strength score keep working.
  const wp = me.data?.workerProfile ?? null;
  const availableNow = wp?.openToWork ?? false;
  const nowAtMount = new Date();
  const todayKey = `${nowAtMount.getFullYear()}-${String(nowAtMount.getMonth() + 1).padStart(2, '0')}-${String(nowAtMount.getDate()).padStart(2, '0')}`;
  const todaySlot = wp?.availability?.find((s) => s.date === todayKey) ?? null;

  const toggleAvailability = async () => {
    if (!wp || availBusy) return;
    setAvailBusy(true);
    try {
      const next = !availableNow;
      await authApi.patchWorker({ openToWork: next });
      if (next) {
        const d = new Date();
        let hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        // the server requires from < to; at 23:59 keep the slot valid
        if (hhmm >= '23:59') hhmm = '23:00';
        const future = (wp.availability ?? []).filter((s) => s.date > todayKey);
        await authApi.putAvailability([
          { date: todayKey, fromTime: hhmm, toTime: '23:59', areaId: wp.area?.publicId ?? undefined },
          ...future.map((s) => ({
            date: s.date,
            fromTime: s.fromTime,
            toTime: s.toTime,
            areaId: s.areaId ?? undefined,
          })),
        ]);
      }
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    } catch (e) {
      showAlert(t.availabilityUi.title, errorMessage(e));
    } finally {
      setAvailBusy(false);
    }
  };

  // ---- one-time "ID verified" notice --------------------------------------
  // The backend already files an inbox notification on the KYC decision; this
  // shows the decision the moment the worker opens the app.
  const kycBadge = wp?.kycBadge ?? false;
  useEffect(() => {
    if (!kycBadge) return;
    let alive = true;
    void (async () => {
      const seen = await SecureStore.getItemAsync('kyc-verified-seen').catch(() => null);
      if (!alive || seen === '1') return;
      await SecureStore.setItemAsync('kyc-verified-seen', '1').catch(() => undefined);
      showAlert(t.kyc.verifiedAlertTitle, t.kyc.verifiedAlertBody);
    })();
    return () => {
      alive = false;
    };
  }, [kycBadge, t.kyc.verifiedAlertTitle, t.kyc.verifiedAlertBody]);

  const jobs = feed.data ?? [];

  // "Recommended" has to mean something. Ranking the loaded page by what the
  // cards actually know — nearest first, then better pay, then the soonest
  // start — is honest; slicing feed order and calling it recommended is not.
  const recommended = [...jobs]
    .sort(
      (a, b) =>
        (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY) ||
        b.payAmountPaise - a.payAmountPaise ||
        new Date(a.startsOn).getTime() - new Date(b.startsOn).getTime(),
    )
    .slice(0, 4);
  const pendingOffers = (offers.data ?? []).filter((o) => o.status === 'PENDING').length;
  const activeWork = activeApps.data ?? [];

  // "This week" = money APPROVED this week (the day the work was accepted),
  // falling back to the paid stamp, then the job's end date. Same definition
  // the previous wallet card used — the overview below only regroups it.
  const moneyDate = (r: EarningRow): string | null => r.approvedAt ?? r.paidAt ?? r.job.endsOn ?? null;
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);
  const DAY_MS = 24 * 60 * 60 * 1000;
  const dayIndexFor = (iso: string | null): number | null => {
    if (iso == null) return null;
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return null;
    if (t < weekStart.getTime() || t >= weekEnd.getTime()) return null;
    return Math.floor((t - weekStart.getTime()) / DAY_MS);
  };
  const weekRows = pageRows(earnings.data).filter((r) => {
    if (r.status === 'CANCELLED' || r.status === 'FAILED') return false;
    return dayIndexFor(moneyDate(r)) != null;
  });
  const weekPaise = weekRows.reduce((sum, r) => sum + r.amountPaise + r.adjustmentPaise, 0);
  // The two numbers a worker actually asks about: money already approved but not
  // in hand, and money that has landed. Both are straight sums of real rows.
  const waitingPaise = weekRows
    .filter((r) => r.status !== 'PAID')
    .reduce((sum, r) => sum + r.amountPaise + r.adjustmentPaise, 0);
  const paidPaise = weekRows
    .filter((r) => r.status === 'PAID')
    .reduce((sum, r) => sum + r.amountPaise + r.adjustmentPaise, 0);

  // Jobs = distinct jobs with an attendance-backed earning this week; Worked =
  // the attendance minutes those same rows already carry. Shell rows created at
  // hire (0 minutes) are excluded so neither number is padded by unworked jobs.
  const workedRows = weekRows.filter((r) => r.attendanceMinutes > 0);
  const weekJobs = new Set(workedRows.map((r) => r.job.publicId)).size;
  const weekMinutes = workedRows.reduce((sum, r) => sum + r.attendanceMinutes, 0);
  const hours = weekMinutes / 60;
  const workedLabel =
    weekMinutes <= 0 ? '0h' : hours >= 10 ? `${Math.round(hours)}h` : `${hours.toFixed(1).replace(/\.0$/, '')}h`;

  const quickActions: {
    key: string;
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
  }[] = [
    { key: 'today', icon: 'today-outline', label: en.worker.homeQuickToday, onPress: () => router.push('/jobs') },
    {
      key: 'my-jobs',
      icon: 'briefcase-outline',
      label: t.nav.worker.work,
      onPress: () => router.push('/applications'),
    },
    {
      key: 'earnings',
      icon: 'wallet-outline',
      label: t.nav.worker.earnings,
      onPress: () => router.push('/earnings'),
    },
    {
      key: 'profile',
      icon: 'person-add-outline',
      label: en.worker.homeQuickProfile,
      onPress: () => router.push('/worker/profile'),
    },
  ];

  // Home is the first tab: its content settles in from the right while the
  // stack cross-fades. The ScrollView moves; the tab bar stays put.
  const homeEnter = useScreenEnter(1, true);

  // ---- first-run guide ("this area is your profile, …") -------------------
  const heroRef = useRef<View>(null);
  const promoRef = useRef<View>(null);
  const quickRef = useRef<View>(null);
  const overviewRef = useRef<View>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void hasSeenGuide('worker').then((seen) => {
      if (!alive || seen) return;
      // let the skeleton settle so the spotlight lands on real content
      setTimeout(() => {
        if (alive) setGuideOpen(true);
      }, 700);
    });
    return () => {
      alive = false;
    };
  }, []);

  const guideSteps = [
    { target: heroRef, title: en.guide.profileTitle, body: en.guide.profileBody },
    { target: promoRef, title: en.guide.nearbyTitle, body: en.guide.nearbyBody },
    { target: quickRef, title: en.guide.quickTitle, body: en.guide.quickBody },
    { target: overviewRef, title: en.guide.overviewTitle, body: en.guide.overviewBody },
  ];

  // Skip and "Got it" both count as seen — the tour never nags twice.
  const closeGuide = () => {
    setGuideOpen(false);
    void markGuideSeen('worker');
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safeTop} />
      <Animated.View style={[styles.scrollWrap, homeEnter]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          {/* ---------- navy header + floating search ---------- */}
          <View ref={heroRef} style={styles.heroWrap}>
            <View style={styles.hero}>
              <LinearGradient
                colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.7, y: 1 }}
                pointerEvents="none"
                style={styles.heroSheen}
              />
              <View style={styles.brandRow}>
                <Image
                  source={WORDMARK_LIGHT}
                  resizeMode="contain"
                  style={styles.brandLogo}
                  accessibilityLabel="SWON"
                />
                <HeroBell
                  count={unread.data?.unread ?? 0}
                  onPress={() => router.push('/inbox')}
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={en.worker.homeQuickProfile}
                onPress={() => router.push('/worker/profile')}
                style={({ pressed }) => [styles.hhRow, pressed && styles.cardPressed]}
              >
                <View style={styles.avatarRing}>
                  <View style={styles.avatar}>
                    {photoUrl && !photoBroken ? (
                      <Image
                        source={{ uri: photoUrl }}
                        style={styles.avatarImg}
                        onError={() => setPhotoBroken(true)}
                      />
                    ) : initial ? (
                      <Text style={styles.avatarText}>{initial}</Text>
                    ) : (
                      <Ionicons name="person" size={20} color={Colors.light.onPrimary} />
                    )}
                  </View>
                  <View
                    style={[styles.avatarStatus, availableNow && styles.avatarStatusOn]}
                    accessibilityLabel={availableNow ? t.availabilityUi.on : t.availabilityUi.off}
                  />
                </View>
                <Enter delay={60} style={styles.hhGreet}>
                  <Text style={styles.hhHi}>{greetingFor(new Date().getHours())}</Text>
                  <Text numberOfLines={1} accessibilityRole="header" style={styles.hhName}>
                    {name ? en.auth.homeHello(name) : en.auth.homeNoName}
                  </Text>
                  {me.data ? (
                    <VerificationBadge
                      state={me.data.workerProfile?.kycBadge ? 'verified' : 'pending'}
                      label={me.data.workerProfile?.kycBadge ? en.verify.verifiedWorker : en.verify.pending}
                      onPress={() => router.push('/verify')}
                    />
                  ) : null}
                </Enter>
              </Pressable>
            </View>

            <View style={styles.searchRow}>
              <View style={styles.searchCard}>
                <Ionicons name="search-outline" size={19} color={DASH.muted} />
                <TextInput
                  accessibilityLabel={en.common.search}
                  placeholder={en.jobs.searchPlaceholder}
                  placeholderTextColor={DASH.muted}
                  value={homeQ}
                  onChangeText={setHomeQ}
                  onSubmitEditing={() => router.push({ pathname: '/jobs', params: { q: homeQ.trim() } })}
                  returnKeyType="search"
                  style={styles.searchInput}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={en.common.filters}
                onPress={() => router.push('/jobs')}
                style={({ pressed }) => [styles.filterBtn, pressed && styles.cardPressed]}
              >
                <Ionicons name="options-outline" size={20} color={DASH.primary} />
              </Pressable>
            </View>
          </View>

          {/* ---------- availability: one-tap check-in / check-out ---------- */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={availableNow ? t.availabilityUi.on : t.availabilityUi.off}
            onPress={() => void toggleAvailability()}
            disabled={availBusy || !wp}
            style={({ pressed }) => [
              styles.availCard,
              availableNow && styles.availCardOn,
              pressed && styles.cardPressed,
            ]}
          >
            {availableNow ? (
              <LinearGradient
                colors={['#0F4C46', '#0D3A44', '#10243D']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <View style={styles.availTop}>
              <View style={[styles.availPill, availableNow && styles.availPillOn]}>
                <View style={[styles.availDot, availableNow && styles.availDotOn]} />
                <Text style={[styles.availPillText, availableNow && styles.availPillTextOn]}>
                  {availableNow ? t.availabilityUi.on : t.availabilityUi.off}
                </Text>
              </View>
              {availableNow && todaySlot ? (
                <Text style={styles.availClock}>{todaySlot.fromTime}</Text>
              ) : null}
            </View>
            <View style={styles.availBottom}>
              <Text style={[styles.availSub, availableNow && styles.availSubOn]}>
                {availableNow
                  ? todaySlot
                    ? t.availabilityUi.since(todaySlot.fromTime)
                    : t.availabilityUi.onSub
                  : t.availabilityUi.offSub}
              </Text>
              <View style={[styles.availBtn, availableNow && styles.availBtnOn]}>
                <Text style={[styles.availBtnText, availableNow && styles.availBtnTextOn]}>
                  {availableNow ? t.availabilityUi.checkOut : t.availabilityUi.checkIn}
                </Text>
                <Ionicons
                  name={availableNow ? 'log-out-outline' : 'log-in-outline'}
                  size={14}
                  color={availableNow ? DASH.primary : Colors.light.onPrimary}
                />
              </View>
            </View>
          </Pressable>

          {/* ---------- Find Nearby Jobs banner ---------- */}
          <View ref={promoRef} style={styles.promo}>
            <LinearGradient
              colors={['#10243D', '#0D3A44', '#0E4A47']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.promoCopy}>
              <Text style={styles.promoTitle}>{en.worker.homeFindNearby}</Text>
              <Text numberOfLines={2} style={styles.promoSub}>
                {en.worker.homeFindNearbySub}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={en.jobs.exploreTitle}
                onPress={() => router.push('/jobs')}
                style={({ pressed }) => [styles.promoBtn, pressed && styles.pressed]}
              >
                <Text style={styles.promoBtnText}>{en.jobs.exploreTitle}</Text>
                <Ionicons name="arrow-forward" size={14} color={DASH.primary} />
              </Pressable>
            </View>
            <View pointerEvents="none" style={styles.promoArt}>
              <View style={styles.promoHalo} />
              <View style={styles.promoRing} />
              <View style={styles.promoPin}>
                <Ionicons name="location" size={24} color={DASH.primary} />
              </View>
              <View style={[styles.promoDot, styles.promoDotA]} />
              <View style={[styles.promoDot, styles.promoDotB]} />
            </View>
          </View>

          {/* ---------- four quick actions ---------- */}
          <View ref={quickRef} style={styles.quickRow}>
            {quickActions.map((action) => (
              <Pressable
                key={action.key}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                onPress={action.onPress}
                style={({ pressed }) => [styles.quickCard, pressed && styles.quickPressed]}
              >
                <View style={styles.quickTile}>
                  <Ionicons name={action.icon} size={19} color={DASH.primary} />
                </View>
                <Text numberOfLines={2} style={styles.quickLabel}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* ---------- My Overview (jobs / earned / worked + wallet rows) ---------- */}
          <View ref={overviewRef} style={styles.overviewHead}>
            <Text accessibilityRole="header" style={styles.overviewTitle}>
              {en.worker.homeOverview}
            </Text>
            <View style={styles.periodChip}>
              <Ionicons name="calendar-outline" size={12} color={DASH.accentInk} />
              <Text style={styles.periodText}>{en.worker.homeThisWeek}</Text>
            </View>
          </View>

          {earnings.isError ? (
            <AttentionBanner
              tone="coral"
              icon="cloud-offline"
              message={errorMessage(earnings.error)}
              actionLabel={en.common.retry}
              onAction={() => void earnings.refetch()}
            />
          ) : null}

          {earnings.isLoading ? (
            <View accessibilityLabel={en.worker.homeOverview} style={styles.statsCard}>
              <View style={styles.statsSkeleton}>
                <Skeleton width="100%" height={54} radius={Radius.md} />
              </View>
            </View>
          ) : null}

          {earnings.data != null ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={en.payments.myEarnings}
              onPress={() => router.push('/earnings')}
              style={({ pressed }) => [styles.statsCard, pressed && styles.cardPressed]}
            >
              <View style={styles.statsRow}>
                <View style={styles.statCol}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.statValue}>
                    {weekJobs}
                  </Text>
                  <Text style={styles.statLabel}>{en.worker.homeStatJobs}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statCol}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.statValue}>
                    {rupees(weekPaise)}
                  </Text>
                  <Text style={styles.statLabel}>{en.worker.homeStatEarned}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statCol}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.statValue}>
                    {workedLabel}
                  </Text>
                  <Text style={styles.statLabel}>{en.worker.homeStatWorked}</Text>
                </View>
              </View>
              <View style={styles.walletStrip}>
                <View style={styles.walletPair}>
                  <Text style={styles.walletKicker}>{en.verify.paidSoFar}</Text>
                  <Text numberOfLines={1} style={styles.walletValue}>
                    {rupees(paidPaise)}
                  </Text>
                </View>
                <View style={styles.walletPair}>
                  <Text style={styles.walletKicker}>{en.verify.waitingApproval}</Text>
                  <Text numberOfLines={1} style={styles.walletValue}>
                    {rupees(waitingPaise)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={DASH.muted} />
              </View>
            </Pressable>
          ) : null}

          {/* ---------- profile completion (hidden once complete) ---------- */}
          {pct < 100 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={en.common.profilePct(pct)}
              onPress={() => router.push('/worker/profile')}
              style={({ pressed }) => [styles.profileCard, pressed && styles.cardPressed]}
            >
              <ProfileRing pct={pct} />
              <View style={styles.profileCopy}>
                <Text style={styles.profileTitle}>{en.worker.homeProfileTitle}</Text>
                <Text numberOfLines={2} style={styles.profileHint}>
                  {en.worker.homeProfileHint}
                </Text>
              </View>
              <View style={styles.profileArrow}>
                <Ionicons name="arrow-forward" size={15} color={DASH.primary} />
              </View>
            </Pressable>
          ) : null}

          {offers.isError ? (
            <AttentionBanner
              tone="coral"
              icon="cloud-offline"
              message={errorMessage(offers.error)}
              actionLabel={en.common.retry}
              onAction={() => void offers.refetch()}
            />
          ) : null}

          {offers.data != null ? (
            <OffersCard pending={pendingOffers} onPress={() => router.push('/offers')} />
          ) : null}

          {/* ---------- Active work ---------- */}
          {activeWork.length > 0 ? (
            <>
              <SectionHeading
                title={en.worker.homeActiveWork}
                actionLabel={en.worker.homeSeeAll}
                onAction={() => router.push('/applications')}
              />
              {activeWork.slice(0, 2).map((app) => (
                <Pressable
                  key={app.publicId}
                  accessibilityRole="button"
                  accessibilityLabel={app.job.title}
                  onPress={() =>
                    router.push({ pathname: '/job/[publicId]', params: { publicId: app.job.publicId } })
                  }
                  style={({ pressed }) => [styles.rowCard, pressed && styles.cardPressed]}
                >
                  <View style={styles.rowTile}>
                    <Ionicons name="calendar-outline" size={19} color={DASH.primary} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text numberOfLines={1} style={styles.rowTitle}>
                      {app.job.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="location-outline" size={13} color={DASH.muted} />
                      <Text numberOfLines={1} style={styles.meta}>
                        {app.job.areaName} · {app.job.startsOn}
                      </Text>
                    </View>
                  </View>
                  <StatusChip status={app.status} size="sm" />
                </Pressable>
              ))}
            </>
          ) : null}

          {/* ---------- Recommended for you ---------- */}
          {feed.isError ? (
            <AttentionBanner
              tone="coral"
              icon="cloud-offline"
              message={errorMessage(feed.error)}
              actionLabel={en.common.retry}
              onAction={() => void feed.refetch()}
            />
          ) : null}

          {feed.isLoading ? (
            <View accessibilityLabel={en.worker.homeRecommended} style={styles.skelList}>
              <Skeleton width="100%" height={78} radius={Radius.lg} />
              <Skeleton width="100%" height={78} radius={Radius.lg} />
            </View>
          ) : null}

          {recommended.length > 0 ? (
            <>
              <SectionHeading
                title={en.worker.homeRecommended}
                actionLabel={en.worker.homeSeeAll}
                onAction={() => router.push('/jobs')}
              />
              {recommended.map((job) => {
                const photo = photoSourceForCategory(job.category.name);
                const icon = iconForCategory(job.category.name);
                return (
                  <Pressable
                    key={job.publicId}
                    accessibilityRole="button"
                    accessibilityLabel={job.title}
                    onPress={() =>
                      router.push({ pathname: '/job/[publicId]', params: { publicId: job.publicId } })
                    }
                    style={({ pressed }) => [styles.rowCard, pressed && styles.cardPressed]}
                  >
                    {photo != null ? (
                      <Image source={photo} style={styles.recThumb} resizeMode="cover" />
                    ) : (
                      <View style={[styles.recThumb, styles.recThumbEmpty]}>
                        <Ionicons name={icon} size={21} color={DASH.primary} />
                      </View>
                    )}
                    <View style={styles.rowCopy}>
                      <Text numberOfLines={2} style={styles.rowTitle}>
                        {job.title}
                      </Text>
                      <View style={styles.metaRow}>
                        <Ionicons name="location-outline" size={13} color={DASH.muted} />
                        <Text numberOfLines={1} style={styles.meta}>
                          {job.distanceKm != null
                            ? `${job.area.name} · ${job.distanceKm.toFixed(1)} km`
                            : job.area.name}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.recPayCol}>
                      <Text style={styles.recPay}>{rupees(job.payAmountPaise)}</Text>
                      <Text style={styles.recPayUnit}>{paySuffixFor(job.payType).trim()}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={17} color={DASH.muted} />
                  </Pressable>
                );
              })}
            </>
          ) : null}
        </View>
      </ScrollView>
      </Animated.View>
      <TabBar role="worker" active="home" />
      {guideOpen ? (
        <GuideTour
          steps={guideSteps}
          stepLabel={en.guide.stepLabel}
          nextLabel={en.guide.next}
          skipLabel={en.guide.skip}
          doneLabel={en.guide.done}
          onClose={closeGuide}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DASH.canvas,
  },
  safeTop: {
    backgroundColor: DASH.primary,
  },
  /** wrapper that carries the tab entrance, so the ScrollView keeps its layout */
  scrollWrap: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: DASH.canvas,
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: 24,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 14,
  },
  pressed: {
    opacity: 0.72,
  },
  cardPressed: {
    opacity: 0.86,
  },

  /* ---------- header ---------- */
  heroWrap: {
    marginHorizontal: -Spacing.three,
    marginTop: -Spacing.three,
  },
  hero: {
    backgroundColor: DASH.primary,
    paddingHorizontal: Spacing.three,
    paddingTop: 12,
    paddingBottom: 30,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    overflow: 'hidden',
  },
  heroSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 3,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.coral,
    borderWidth: 2,
    borderColor: DASH.primary,
  },
  bellBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    lineHeight: 11,
    color: '#FFFFFF',
  },
  hhRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarRing: { width: 48, height: 48, flexShrink: 0 },
  avatarStatus: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 2.5,
    borderColor: DASH.primary,
  },
  avatarStatusOn: { backgroundColor: DASH.accent },
  avatarText: {
    fontFamily: Fonts.display,
    fontSize: 20,
    lineHeight: 24,
    color: Colors.light.onPrimary,
  },
  hhGreet: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  hhHi: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.55)',
  },
  hhName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: Colors.light.onPrimary,
  },

  /* ---------- floating search ---------- */
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -24,
    paddingHorizontal: Spacing.three,
    zIndex: 2,
  },
  searchCard: {
    flex: 1,
    minWidth: 0,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    ...Elevation.lift,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontFamily: Fonts.bodySemi,
    fontSize: 13.5,
    color: DASH.ink,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    ...Elevation.lift,
  },

  /* ---------- availability check-in ---------- */
  availCard: {
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 10,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    overflow: 'hidden',
    ...Elevation.lift,
  },
  availCardOn: {
    backgroundColor: DASH.primary,
    borderColor: 'rgba(117,230,193,0.30)',
  },
  availTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  availPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    backgroundColor: DASH.canvas,
  },
  availPillOn: {
    backgroundColor: 'rgba(117,230,193,0.14)',
  },
  availPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.1,
    color: DASH.muted,
  },
  availPillTextOn: {
    color: DASH.mintSoft,
  },
  availDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DASH.border,
  },
  availDotOn: {
    backgroundColor: DASH.accent,
  },
  availClock: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    letterSpacing: 0.4,
    color: DASH.mintSoft,
  },
  availBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  availSub: {
    flex: 1,
    minWidth: 0,
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: DASH.muted,
  },
  availSubOn: {
    color: 'rgba(255,255,255,0.72)',
  },
  availBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: Radius.pill,
    backgroundColor: DASH.primary,
  },
  availBtnOn: {
    backgroundColor: DASH.mintSoft,
  },
  availBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.onPrimary,
  },
  availBtnTextOn: {
    color: DASH.primary,
  },

  /* ---------- Find Nearby Jobs banner ---------- */
  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 136,
    borderRadius: 20,
    paddingVertical: 18,
    paddingLeft: 18,
    paddingRight: 12,
    overflow: 'hidden',
    backgroundColor: DASH.primary,
  },
  promoCopy: {
    flex: 1,
    minWidth: 0,
    zIndex: 1,
  },
  promoTitle: {
    fontFamily: Fonts.display,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.3,
    color: Colors.light.onPrimary,
  },
  promoSub: {
    marginTop: 3,
    marginBottom: 12,
    fontFamily: Fonts.bodySemi,
    fontSize: 12,
    lineHeight: 16,
    color: DASH.mintSoft,
  },
  promoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: DASH.mintSoft,
  },
  promoBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    lineHeight: 16,
    color: DASH.primary,
  },
  promoArt: {
    width: 92,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  promoHalo: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(117,230,193,0.08)',
  },
  promoRing: {
    position: 'absolute',
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 1,
    borderColor: 'rgba(117,230,193,0.28)',
  },
  promoPin: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DASH.mintSoft,
  },
  promoDot: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: DASH.accent,
  },
  promoDotA: { width: 7, height: 7, top: 14, right: 16, opacity: 0.9 },
  promoDotB: { width: 4, height: 4, bottom: 18, left: 10, opacity: 0.6 },

  /* ---------- quick actions ---------- */
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickCard: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    ...Elevation.card,
  },
  quickPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  quickTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DASH.mint,
  },
  quickLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    lineHeight: 13.5,
    color: DASH.ink,
    textAlign: 'center',
    minHeight: 27,
  },

  /* ---------- My Overview ---------- */
  overviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  overviewTitle: {
    ...TypeScale.section,
    fontFamily: Fonts.bodyBold,
    letterSpacing: -0.2,
    color: DASH.ink,
    flexShrink: 1,
  },
  periodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    backgroundColor: DASH.mint,
  },
  periodText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    lineHeight: 15,
    color: DASH.accentInk,
  },
  statsCard: {
    borderRadius: Radius.lg,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    overflow: 'hidden',
    ...Elevation.card,
  },
  statsSkeleton: {
    padding: 14,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: 16,
    paddingHorizontal: 6,
  },
  statCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 4,
  },
  statValue: {
    fontFamily: Fonts.display,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: DASH.ink,
    textAlign: 'center',
  },
  statLabel: {
    fontFamily: Fonts.bodySemi,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2,
    color: DASH.muted,
  },
  statDivider: {
    width: 1,
    marginVertical: 4,
    backgroundColor: '#EDF1F4',
  },
  walletStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: Border.hairline,
    borderTopColor: '#EDF1F4',
    backgroundColor: '#FBFDFC',
  },
  walletPair: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  walletKicker: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: DASH.muted,
  },
  walletValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    lineHeight: 18,
    color: DASH.ink,
  },

  /* ---------- profile completion ---------- */
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    padding: 14,
    borderRadius: Radius.lg,
    backgroundColor: DASH.mint,
    borderWidth: Border.hairline,
    borderColor: DASH.mintBorder,
  },
  ringPct: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: DASH.ink,
  },
  profileCopy: { flex: 1, minWidth: 0, gap: 2 },
  profileTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    lineHeight: 18,
    color: DASH.ink,
  },
  profileHint: {
    fontFamily: Fonts.bodySemi,
    fontSize: 11.5,
    lineHeight: 15,
    color: '#4C5C68',
  },
  profileArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.75)',
    flexShrink: 0,
  },

  /* ---------- offers ---------- */
  offerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.lg,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    ...Elevation.card,
  },
  offerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: DASH.mint,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  offerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  offerTitle: {
    fontSize: 13.5,
    lineHeight: 18,
    fontFamily: Fonts.bodyBold,
    color: DASH.ink,
  },
  offerSub: {
    fontSize: 11.5,
    lineHeight: 15,
    fontFamily: Fonts.bodySemi,
    color: DASH.muted,
  },

  /* ---------- active work + recommended rows ---------- */
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    padding: 14,
    borderRadius: Radius.lg,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    ...Elevation.card,
  },
  rowTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DASH.mint,
    flexShrink: 0,
  },
  rowCopy: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14.5,
    lineHeight: 19,
    color: DASH.ink,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { ...TypeScale.caption, color: DASH.muted, flexShrink: 1 },
  recThumb: { width: 56, height: 56, borderRadius: 12 },
  recThumbEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DASH.mint,
  },
  recPayCol: { alignItems: 'flex-end', flexShrink: 0 },
  recPay: { fontFamily: Fonts.bodyBold, fontSize: 14.5, color: Colors.light.success },
  recPayUnit: { ...TypeScale.caption, color: DASH.muted },

  skelList: { gap: 10 },
});
