import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authApi } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { employerApi } from '@/api/employer';
import { jobsApi, type JobCard } from '@/api/jobs';
import { notificationsApi } from '@/api/kyc';
import { GuideTour } from '@/components/guideTour';
import { Button } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { TabBar } from '@/components/TabBar';
import { photoSourceForCategory } from '@/constants/jobPhotos';
import { Border, Colors, Elevation, Fonts, MaxContentWidth, Radius, Spacing, State, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { formatDayLabel, rupees } from '@/lib/format';
import { hasSeenGuide, markGuideSeen } from '@/lib/guide';

/**
 * Hiring partner home.
 *
 * A face first: the job that needs you today, with its photo, its progress and
 * one button. Everything else is support — four quiet numbers, small alert
 * chips, and one way to start more work. No job list here; that is Jobs.
 */

const WORDMARK_LIGHT = require('../../../assets/brand/swon-wordmark-light.png') as ImageSourcePropType;

const LIVE_STATUSES = new Set(['OPEN', 'HIRING', 'FILLED', 'IN_PROGRESS']);

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DASH = {
  primary: '#10243D',
  ink: '#10243D',
  canvas: '#F4F7F8',
  card: '#FFFFFF',
  mint: '#E9FBF5',
  mintBorder: '#D3F2E7',
  mintSoft: '#75E6C1',
  accent: '#36D6A5',
  accentInk: '#0B6E57',
  border: '#E6EBEF',
  muted: Colors.light.textMuted,
} as const;

type Tone = 'blue' | 'green' | 'amber' | 'coral';

const TONE: Record<Tone, { ink: string; soft: string }> = {
  blue: { ink: Colors.light.info, soft: Colors.light.infoSoft },
  green: { ink: Colors.light.success, soft: Colors.light.successSoft },
  amber: { ink: Colors.light.warning, soft: Colors.light.warningSoft },
  coral: { ink: Colors.light.danger, soft: Colors.light.dangerSoft },
};

function Bell({ badge, onPress }: { badge: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={en.inbox.title}
      onPress={onPress}
      style={({ pressed }) => [s.bell, pressed && s.pressed]}
    >
      <Ionicons name="notifications-outline" size={20} color={Colors.light.onPrimary} />
      {badge ? <View style={s.bellNub} /> : null}
    </Pressable>
  );
}

/** The job that needs you: photo, progress, one button. */
function HeroJob({
  job,
  openSeats,
  onPress,
}: {
  job: JobCard;
  openSeats: number;
  onPress: () => void;
}) {
  const photo = photoSourceForCategory(job.category.code ?? job.category.name);
  const pct =
    job.headcountRequired > 0 ? Math.min(100, Math.round((job.hiredCount / job.headcountRequired) * 100)) : 0;
  const dates =
    job.startsOn === job.endsOn
      ? formatDayLabel(job.startsOn)
      : `${formatDayLabel(job.startsOn)} → ${formatDayLabel(job.endsOn)}`;

  return (
    <View style={s.hero}>
      <View style={s.heroMedia}>
        {photo != null ? (
          <Image source={photo} style={s.heroImg} resizeMode="cover" />
        ) : (
          <LinearGradient
            colors={['#123A4A', '#0F1E3D']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        )}
        <LinearGradient
          colors={['transparent', 'rgba(6,18,33,0.78)']}
          start={{ x: 0.5, y: 0.35 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={s.heroBadges}>
          <StatusChip status={job.status} />
          {job.applicationCount > 0 ? (
            <View style={s.pillDark}>
              <Ionicons name="people" size={12} color={Colors.light.onPrimary} />
              <Text style={s.pillDarkText}>
                {`${job.applicationCount} new`}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={s.heroCaption}>
          <Text numberOfLines={2} style={s.heroTitle}>
            {job.title}
          </Text>
          <View style={s.heroMeta}>
            <Ionicons name="calendar-outline" size={12} color="rgba(255,255,255,0.75)" />
            <Text numberOfLines={1} style={s.heroMetaText}>
              {dates}
            </Text>
            <Text style={s.heroDot}>·</Text>
            <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.75)" />
            <Text numberOfLines={1} style={s.heroMetaText}>
              {job.area?.name ?? job.city}
            </Text>
          </View>
        </View>
      </View>

      <View style={s.heroBody}>
        <View style={s.heroProgressTop}>
          <Text style={s.heroProgressLabel}>{`${job.hiredCount} of ${job.headcountRequired} hired`}</Text>
          <Text style={s.heroProgressSub}>
            {openSeats > 0 ? `${openSeats} seat${openSeats === 1 ? '' : 's'} left` : 'All seats filled'}
          </Text>
        </View>
        <View style={s.track}>
          <View style={[s.trackFill, { width: `${pct}%` }]} />
        </View>
        <View style={s.heroActions}>
          <View style={s.heroPay}>
            <Text style={s.heroPayLabel}>PAY</Text>
            <Text style={s.heroPayValue} numberOfLines={1}>
              {job.payLabel}
            </Text>
          </View>
          <View style={s.heroCta}>
            <Button label="Manage Job" variant="primary" size="md" onPress={onPress} />
          </View>
        </View>
      </View>
    </View>
  );
}

/** Smaller number, because it is support, not the headline. */
function Stat({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <View style={s.stat}>
      <Text style={[s.statValue, muted && s.statValueMuted]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={s.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** One lightweight alert: icon + three words, still a full tap target. */
function Chip({
  tone,
  icon,
  label,
  onPress,
}: {
  tone: Tone;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { ink, soft } = TONE[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.chip, { backgroundColor: soft }, pressed && s.pressed]}
    >
      <Ionicons name={icon} size={13} color={ink} />
      <Text numberOfLines={1} style={[s.chipText, { color: ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function EmployerHomeScreen() {
  const { t } = useT();
  const router = useRouter();

  const me = useQuery({ queryKey: ['me'], queryFn: authApi.me, retry: 1 });
  const mine = useQuery({ queryKey: ['jobs-mine'], queryFn: jobsApi.mine, retry: 1 });
  const summary = useQuery({ queryKey: ['employer-summary'], queryFn: employerApi.summary, retry: 1 });
  const unread = useQuery({ queryKey: ['inbox-unread'], queryFn: notificationsApi.unreadCount, retry: 1 });

  const jobs: JobCard[] = mine.data ?? [];
  const [nowMs] = useState(() => Date.now());

  const orgName = me.data?.org?.orgName;
  const pctDone = me.data?.org?.completenessPct ?? 0;

  const headerRef = useRef<View>(null);
  const attentionRef = useRef<View>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void hasSeenGuide('employer').then((seen) => {
      if (!alive || seen) return;
      setTimeout(() => {
        if (alive) setGuideOpen(true);
      }, 700);
    });
    return () => {
      alive = false;
    };
  }, []);

  const guideSteps = [
    { target: headerRef, title: t.guide.employerHomeTitle, body: t.guide.employerHomeBody },
    { target: attentionRef, title: t.guide.employerWorkforceTitle, body: t.guide.employerWorkforceBody },
  ];

  const closeGuide = () => {
    setGuideOpen(false);
    void markGuideSeen('employer');
  };

  const live = jobs.filter((j) => LIVE_STATUSES.has(j.status));
  const filled = summary.data?.seatsFilled ?? 0;
  const waitingApps = summary.data?.applicationsWaiting ?? 0;
  const pending = summary.data?.earningsReadyToApprove ?? { count: 0, paise: 0 };
  const attendance = summary.data?.attendanceToday ?? { checkedIn: 0, expected: 0, absent: [] };
  const absentTotal = attendance.absent.reduce((n, job) => n + job.names.length, 0);
  const absentJob = attendance.absent.find((job) => job.names.length > 0) ?? null;

  // The face of the screen: the job with applications waiting, else the job
  // that is short of people, else simply the first one still running.
  const hero =
    live.find((j) => j.applicationCount > 0) ??
    live.find((j) => j.hiredCount < j.headcountRequired) ??
    live[0] ??
    null;

  const now = new Date(nowMs);
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const stale = live.find((j) => j.status === 'IN_PROGRESS' && j.endsOn.slice(0, 10) < todayIso) ?? null;

  const goQueue = (id: string) => router.push({ pathname: '/employer/queue/[publicId]', params: { publicId: id } });
  const goRoster = (id: string) => router.push({ pathname: '/employer/attendance/[publicId]', params: { publicId: id } });
  const goJob = (id: string) => router.push(`/employer/job/${id}` as never);

  const chips = [] as { key: string; tone: Tone; icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }[];

  if (absentJob && absentTotal > 0) {
    chips.push({
      key: 'absent',
      tone: 'amber',
      icon: 'qr-code-outline',
      label: `${absentTotal} not checked in`,
      onPress: () => goRoster(absentJob.jobPublicId),
    });
  }
  if (pending.count > 0) {
    chips.push({
      key: 'money',
      tone: 'green',
      icon: 'cash',
      label: `${rupees(pending.paise)} to approve`,
      onPress: () => router.push('/employer/payments'),
    });
  }
  if (stale) {
    chips.push({ key: 'close', tone: 'coral', icon: 'flag', label: 'Shift past its last day', onPress: () => goJob(stale.publicId) });
  }
  if (pctDone < 100) {
    chips.push({
      key: 'verify',
      tone: 'coral',
      icon: 'shield-checkmark-outline',
      label: `Verification ${pctDone}%`,
      onPress: () => router.push('/employer/verify'),
    });
  }

  const today = `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
  const openSeats = hero ? Math.max(0, hero.headcountRequired - hero.hiredCount) : 0;

  return (
    <View style={s.root}>
      <SafeAreaView edges={['top']} style={s.safeTop} />
      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.inner}>
          {/* ---------- greeting band ---------- */}
          <View ref={headerRef} style={s.band}>
            <LinearGradient
              colors={['#10243D', '#123A4A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={s.bandTop}>
              <Image source={WORDMARK_LIGHT} resizeMode="contain" style={s.brandLogo} accessibilityLabel="SWON" />
              <Bell badge={(unread.data?.unread ?? 0) > 0} onPress={() => router.push('/inbox')} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={en.auth.greetingEmployer}
              onPress={() => router.push('/employer/profile')}
              style={({ pressed }) => [s.idRow, pressed && s.pressed]}
            >
              <View style={s.idCopy}>
                <Text style={s.eyebrow}>{today}</Text>
                <Text numberOfLines={1} accessibilityRole="header" style={s.idName}>
                  {orgName ?? en.employer.homeTitle}
                </Text>
              </View>
              {pctDone >= 100 ? (
                <View style={s.verifiedBadge}>
                  <Ionicons name="shield-checkmark" size={10} color={DASH.mintSoft} />
                  <Text style={s.verifiedBadgeText}>{t.hirer.badge}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>

          {summary.isError ? (
            <View style={s.notice}>
              <Ionicons name="alert-circle" size={18} color={Colors.light.danger} />
              <View style={s.noticeBody}>
                <Text style={s.noticeText}>{errorMessage(summary.error)}</Text>
                <Button label={en.common.retry} variant="outline" size="md" onPress={() => void summary.refetch()} />
              </View>
            </View>
          ) : null}

          {/* ---------- the job that needs you ---------- */}
          {summary.isLoading ? (
            <View style={s.loadingCard}>
              <ActivityIndicator color={DASH.primary} />
            </View>
          ) : hero ? (
            <HeroJob job={hero} openSeats={openSeats} onPress={() => goJob(hero.publicId)} />
          ) : (
            <View style={s.emptyHero}>
              <LinearGradient
                colors={['#10243D', '#12433F']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <Ionicons name="briefcase-outline" size={26} color={DASH.mintSoft} />
              <Text style={s.emptyHeroTitle}>No live job yet</Text>
              <Text style={s.emptyHeroSub}>Post one and this screen starts working for you.</Text>
              <View style={s.emptyHeroCta}>
                <Button label="Post a job" variant="primary" size="md" onPress={() => router.push('/employer/post')} />
              </View>
            </View>
          )}

          {/* ---------- four quiet numbers ---------- */}
          <View style={s.statsCard}>
            <Stat label="Live jobs" value={String(live.length)} />
            <View style={s.statRule} />
            <Stat label="Hired" value={String(filled)} muted={filled === 0} />
            <View style={s.statRule} />
            <Stat
              label="On duty"
              value={`${attendance.checkedIn}/${attendance.expected}`}
              muted={attendance.expected === 0}
            />
            <View style={s.statRule} />
            <Stat
              label="To approve"
              value={pending.paise > 0 ? rupees(pending.paise) : '₹0'}
              muted={pending.paise === 0}
            />
          </View>

          {/* ---------- everything else that needs a tap ---------- */}
          <View ref={attentionRef} style={s.block}>
            {chips.length > 0 ? (
              <>
                <Text style={s.sectionTitle}>Also needs you</Text>
                <View style={s.chipRow}>
                  {chips.map((c) => (
                    <Chip key={c.key} tone={c.tone} icon={c.icon} label={c.label} onPress={c.onPress} />
                  ))}
                </View>
              </>
            ) : (
              <View style={s.clearRow}>
                <Ionicons name="checkmark-circle" size={15} color={DASH.accentInk} />
                <Text style={s.clearText}>
                  {waitingApps > 0
                    ? 'Nothing else pending. Open the job above to work through its applications.'
                    : "You're all caught up!"}
                </Text>
              </View>
            )}
          </View>

          {/* ---------- start something ---------- */}
          <View style={s.startBlock}>
            <Button label="Post a job" variant="primary" size="lg" onPress={() => router.push('/employer/post')} />
            <View style={s.links}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/employer/quickhire')}
                style={({ pressed }) => [s.link, pressed && s.pressed]}
              >
                <Ionicons name="flash-outline" size={15} color={DASH.primary} />
                <Text style={s.linkText}>Quick Hire</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/employer/workers')}
                style={({ pressed }) => [s.link, pressed && s.pressed]}
              >
                <Ionicons name="search-outline" size={15} color={DASH.primary} />
                <Text style={s.linkText}>Find workers</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
      <TabBar role="host" active="home" />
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

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: DASH.canvas },
  safeTop: { backgroundColor: DASH.primary },
  scroll: { flex: 1, backgroundColor: DASH.canvas },
  scrollContent: { padding: Spacing.three, paddingBottom: 28 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: 14 },
  pressed: { opacity: State.pressedOpacity },
  block: { gap: 9 },

  /* ---------- greeting band ---------- */
  band: {
    marginHorizontal: -Spacing.three,
    marginTop: -Spacing.three,
    marginBottom: 2,
    paddingHorizontal: Spacing.three,
    paddingTop: 10,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  bandTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  brandLogo: { width: 82, height: 24 },
  bell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellNub: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DASH.accent,
    borderWidth: 2,
    borderColor: DASH.primary,
  },
  idRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 },
  idCopy: { flex: 1, minWidth: 0, gap: 2 },
  eyebrow: {
    fontFamily: Fonts.bodySemi,
    fontSize: 11,
    lineHeight: 15,
    color: 'rgba(255,255,255,0.55)',
  },
  idName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.4,
    color: Colors.light.onPrimary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(117,230,193,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(117,230,193,0.4)',
  },
  verifiedBadgeText: { fontFamily: Fonts.bodyBold, fontSize: 9.5, letterSpacing: 0.3, color: DASH.mintSoft },

  /* ---------- hero job ---------- */
  hero: {
    backgroundColor: DASH.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    ...Elevation.card,
  },
  heroMedia: { height: 138, justifyContent: 'space-between' },
  heroImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  heroBadges: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10 },
  pillDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(8,20,35,0.62)',
  },
  pillDarkText: { fontFamily: Fonts.bodyBold, fontSize: 10, color: Colors.light.onPrimary },
  heroCaption: { paddingHorizontal: 12, paddingBottom: 10, gap: 2 },
  heroTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.3,
    color: Colors.light.onPrimary,
  },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroMetaText: { fontFamily: Fonts.bodyMedium, fontSize: 11.5, color: 'rgba(255,255,255,0.8)' },
  heroDot: { fontFamily: Fonts.bodyMedium, fontSize: 11.5, color: 'rgba(255,255,255,0.5)' },

  heroBody: { padding: 12, gap: 8 },
  heroProgressTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  heroProgressLabel: { fontFamily: Fonts.bodyBold, fontSize: 12.5, color: DASH.ink },
  heroProgressSub: { fontFamily: Fonts.bodySemi, fontSize: 11.5, color: DASH.accentInk },
  track: { height: 6, borderRadius: Radius.pill, backgroundColor: '#E8EDF0', overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: Radius.pill, backgroundColor: DASH.accent },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  heroPay: { flex: 1, minWidth: 0 },
  heroPayLabel: { fontFamily: Fonts.bodyBold, fontSize: 8.5, letterSpacing: 0.7, color: DASH.muted },
  heroPayValue: { fontFamily: Fonts.bodyBold, fontSize: 13.5, color: DASH.ink },
  heroCta: { minWidth: 138 },

  /* ---------- no job yet ---------- */
  emptyHero: { borderRadius: 20, padding: 18, gap: 6, overflow: 'hidden' },
  emptyHeroTitle: { fontFamily: Fonts.bodyBold, fontSize: 17, color: Colors.light.onPrimary, marginTop: 4 },
  emptyHeroSub: { fontFamily: Fonts.bodyMedium, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.72)' },
  emptyHeroCta: { marginTop: 8, alignSelf: 'flex-start' },

  loadingCard: {
    backgroundColor: DASH.card,
    borderRadius: 20,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    paddingVertical: 44,
    alignItems: 'center',
  },

  /* ---------- numbers ---------- */
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DASH.card,
    borderRadius: Radius.lg,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
    paddingVertical: 11,
    ...Elevation.card,
  },
  stat: { flex: 1, alignItems: 'center', gap: 1, paddingHorizontal: 3 },
  statValue: { fontFamily: Fonts.bodyBold, fontSize: 15.5, color: DASH.ink },
  statValueMuted: { color: '#A9B4BF' },
  statLabel: { fontFamily: Fonts.bodyMedium, fontSize: 9.5, color: DASH.muted },
  statRule: { width: Border.hairline, alignSelf: 'stretch', backgroundColor: DASH.border, marginVertical: 3 },

  /* ---------- alerts ---------- */
  sectionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.1,
    color: DASH.ink,
    paddingHorizontal: 2,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  chipText: { fontFamily: Fonts.bodySemi, fontSize: 11.5 },

  clearRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  clearText: { flex: 1, fontFamily: Fonts.bodySemi, fontSize: 12, color: DASH.muted },

  /* ---------- start something ---------- */
  startBlock: { gap: 9, marginTop: 2 },
  links: { flexDirection: 'row', gap: 9 },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    backgroundColor: DASH.card,
    borderWidth: Border.hairline,
    borderColor: DASH.border,
  },
  linkText: { fontFamily: Fonts.bodySemi, fontSize: 12, color: DASH.primary },

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: Colors.light.dangerSoft,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  noticeBody: { flex: 1, gap: Spacing.two },
  noticeText: { ...TypeScale.bodySm, color: Colors.light.danger },
});
