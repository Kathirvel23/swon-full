import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { DevCredits } from '@/components/DevCredits';
import { errorMessage } from '@/api/client';
import { authApi } from '@/api/auth';
import { paymentsApi } from '@/api/attendance';
import { notificationsApi } from '@/api/kyc';
import { roleChangeApi } from '@/api/roleChange';
import { BrandHeader } from '@/components/brandHeader';
import { Sheet } from '@/components/feedback';
import { MultiSelectField } from '@/components/MultiSelectField';
import { ActionRow, SectionHeading } from '@/components/patterns';
import { CollapsibleScreen } from '@/components/collapsibleScreen';
import { Button } from '@/components/screen';
import { Colors, Elevation, Fonts, Gradients, Radius, Spacing, TypeScale } from '@/constants/theme';
import { LOCALES, activeMessages as en, useT } from '@/i18n';
import { rupees } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { resetGuide } from '@/lib/guide';
import { showAlert } from '@/lib/alert';
import { useSession } from '@/store/session';

/**
 * Worker Profile — rebuilt to the client-approved reference: a navy brand
 * field ("My Profile"), a white identity card that overlaps it (real photo,
 * real name, real worker ID, real verification state, Edit Profile), four
 * statistics computed from data the API already returns, the profile-completion
 * card, four quick-access tiles and the profile-management rows.
 *
 * Every handler, payload and destination is the one that was already here:
 * `authApi.patchWorker` / `putSkills` / `putAvailability` / `uploadPhoto`,
 * the same `['me']` invalidation, the same editor sheets, the same `/verify`,
 * `/applications`, `/rate`, `/payouts`, `/offers`, `/complaints`, `/prefs`,
 * `/role` routes and the same logout. Nothing here computes a new business
 * value: the only derived figure is Total Earnings, summed exactly the way the
 * Earnings tab already sums its own rows.
 */

type SlotDraft = { date: string; fromTime: string; toTime: string; areaId?: string };

/** Short, human device label — the raw user-agent never fits a row. */


/** One performance statistic — icon, real value, short label. */
function Stat({
  icon,
  value,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={15} color={Colors.light.accentInk} />
      <Text numberOfLines={1} style={styles.statValue}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}


/** One profile-management row: mint icon tile, bold title, muted line, chevron. */
function ManageRow({
  icon,
  title,
  sub,
  onPress,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.manageRow,
        last ? null : styles.manageRowLine,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.manageIcon}>
        <Ionicons name={icon} size={18} color={Colors.light.accentInk} />
      </View>
      <View style={styles.manageText}>
        <Text numberOfLines={1} style={styles.manageTitle}>
          {title}
        </Text>
        <Text numberOfLines={2} style={styles.manageSub}>
          {sub}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={Colors.light.textMuted} />
    </Pressable>
  );
}

/** Profile-completion bar: fills from its old value instead of snapping. */
function PctFill({ pct }: { pct: number }) {
  const width = useSharedValue(0);
  useEffect(() => {
    width.value = withTiming(pct, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [pct, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value}%` as `${number}%` }));
  return <Animated.View style={[styles.trackFill, style]} />;
}

export default function WorkerProfileScreen() {
  const { t, locale, setLocale } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();

  const me = useQuery({ queryKey: ['me'], queryFn: authApi.me, retry: 1 });
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: authApi.catalog, retry: 1 });
  /**
   * Total earnings for the identity card — the SAME endpoint and the SAME sum
   * the Earnings tab already uses (`amountPaise + adjustmentPaise`, cancelled
   * rows excluded). Same cache key as that tab's ALL filter, so opening either
   * screen costs no extra request.
   */
  const earnings = useQuery({
    queryKey: ['my-earnings', 'ALL'],
    queryFn: () => paymentsApi.myEarnings(),
    retry: 1,
  });
  const unread = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    retry: 0,
    staleTime: 60_000,
  });

  const [seeded, setSeeded] = useState(false);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [openToWork, setOpenToWork] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(new Set());
  const [slots, setSlots] = useState<SlotDraft[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** One editor open at a time keeps the page short and scannable. */
  const [areaQuery, setAreaQuery] = useState('');
  const [sheet, setSheet] = useState<
    'about' | 'skills' | 'availability' | 'language' | 'steps' | 'area' | null
  >(
    null,
  );

  // Switch role: ask WHY, then the server switches right away — no approval
  // queue. The reason is kept on the history row for support.
  const [roleAsk, setRoleAsk] = useState(false);
  const [roleReason, setRoleReason] = useState('');
  const [roleErr, setRoleErr] = useState<string | null>(null);
  const askSwitch = useMutation({
    mutationFn: () => roleChangeApi.request({ toRole: 'employer', reason: roleReason.trim() }),
    onSuccess: () => {
      setRoleAsk(false);
      setRoleReason('');
      setRoleErr(null);
      // Every cached query belongs to the old role — start the new one clean.
      const acc = useSession.getState().account;
      if (acc) session.setAccount({ ...acc, role: 'employer' });
      queryClient.clear();
      router.replace('/employer');
    },
    onError: (e) => setRoleErr(errorMessage(e)),
  });

  useEffect(() => {
    const wp = me.data?.workerProfile;
    if (wp && !seeded) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time seed of form defaults when the profile payload first arrives
      setFullName(wp.fullName);
      setBio(wp.bio ?? '');
      setExperienceYears(wp.experienceYears != null ? String(wp.experienceYears) : '');
      setOpenToWork(wp.openToWork);
      setSelectedSkills(new Set(wp.skills.map((s) => s.skillId)));
      setSlots(wp.availability.map((s) => ({ date: s.date, fromTime: s.fromTime, toTime: s.toTime, areaId: s.areaId ?? undefined })));
      setSeeded(true);
    }
  }, [me.data, seeded]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['me'] });
  // flash() timeout is tracked so unmount never fires setState on a dead tree
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );
  const flash = (note: string) => {
    setSavedNote(note);
    setError(null);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setSavedNote(null), 2500);
  };

  const saveAbout = async () => {
    setBusy(true);
    try {
      await authApi.patchWorker({
        fullName: fullName.trim(),
        bio: bio.trim(),
        experienceYears: Math.min(50, Math.max(0, Number(experienceYears) || 0)),
        openToWork,
      });
      await invalidate();
      flash(t.auth.saved);
      // Bio + experience used to be the end of the road. Anyone still to be
      // verified now goes straight to the document check instead.
      if (!me.data?.workerProfile?.kycBadge) {
        setSheet(null);
        router.push('/verify');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveSkills = async () => {
    setBusy(true);
    try {
      await authApi.putSkills([...selectedSkills].map((skillId) => ({ skillId })));
      await invalidate();
      flash(t.auth.saved);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  /**
   * One switch, same meaning as the home-screen check-in. Turning it on also
   * guarantees today's slot exists, so the matching date-window and the profile
   * score stay correct without a date/time form.
   */
  const setAvailability = async (next: boolean) => {
    setError(null);
    setBusy(true);
    try {
      await authApi.patchWorker({ openToWork: next });
      const d = new Date();
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (next && !slots.some((s) => s.date === date)) {
        const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        const draft: SlotDraft = { date, fromTime: hhmm < '23:59' ? hhmm : '23:00', toTime: '23:59' };
        setSlots((prev) => [...prev.filter((s) => s.date !== date), draft]);
        await authApi.putAvailability([...slots.filter((s) => s.date !== date), draft]);
      }
      setOpenToWork(next);
      await invalidate();
      flash(t.auth.saved);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async () => {
    setError(null);
    try {
      const ImagePicker = await import('expo-image-picker');
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError(t.auth.photoFailed);
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      // Fail here with a sentence that names the real problem: the API accepts
      // 5 MB and the proxy 12 MB, but a 12 MP camera photo can still exceed it.
      if (asset.fileSize != null && asset.fileSize > 5 * 1024 * 1024) {
        setError(t.auth.photoTooLarge);
        return;
      }
      setBusy(true);
      await authApi.uploadPhoto({
        uri: asset.uri,
        name: asset.fileName ?? 'profile.jpg',
        type: asset.mimeType ?? 'image/jpeg',
      });
      await invalidate();
      setPhotoBroken(false);
      flash(t.auth.saved);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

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

  const wp = me.data?.workerProfile ?? null;
  const photoUrl = mediaUrl(wp?.photoUrl ?? null);
  const [photoBroken, setPhotoBroken] = useState(false);
  const avg = wp && Number.isFinite(wp.avgRatingMilli) ? (wp.avgRatingMilli / 1000).toFixed(1) : '0.0';
  const pct = wp?.profileCompletePct ?? 0;
  /** Bar width must be a valid percentage on native — never NaN. */
  const pctClamped = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;
  const rated = (wp?.ratingsCount ?? 0) > 0;
  const initials = (wp?.fullName ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase();
  /**
   * Real total from the worker's own earning rows; null when nothing is known.
   * Guarded shape: the transport unwraps `{ data }`, but a worker with no
   * earnings (or a failed call) must never take the screen down.
   */
  const earningRows = Array.isArray(earnings.data?.data) ? earnings.data.data : null;
  const totalEarnedPaise = earningRows
    ? earningRows
        .filter((r) => r.status !== 'CANCELLED')
        .reduce((sum, r) => sum + r.amountPaise + r.adjustmentPaise, 0)
    : null;
  /** Short worker reference for the identity card — only when the API sent one. */
  const workerRef =
    typeof wp?.publicId === 'string' && wp.publicId.length > 0
      ? t.profileUi.idLine(t.common.roleWorker, wp.publicId.slice(0, 10).toUpperCase())
      : t.common.roleWorker;

  /**
   * "What's missing" is derived from the fields the API already returns — no
   * invented data. Drives the completion hint (UI_PLANNING §5J).
   */
  const missing: string[] = [];
  if (wp) {
    if (!photoUrl) missing.push(t.profileUi.missingPhoto);
    if (!wp.city && !wp.area) missing.push(t.profileUi.missingArea);
    if (wp.skills.length === 0) missing.push(t.profileUi.missingSkills);
    if (wp.availability.length === 0) missing.push(t.profileUi.missingAvailability);
  }

  /** Areas a worker can claim — the area step reuses the catalog above. */
  const areaOptions = catalog.data?.areas ?? [];
  /** Area sheet is searchable: 350+ catalog rows are not scrollable by hand. */
  const areaMatches = areaOptions.filter((a) => {
    const q = areaQuery.trim().toLowerCase();
    return q === '' || a.city.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
  });

  const saveArea = async (areaId: string, city: string) => {
    setBusy(true);
    try {
      await authApi.patchWorker({ areaId, city });
      await invalidate();
      setSheet(null);
      flash(t.auth.saved);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Every weight in the completion score, as a step the worker can finish.
   * The last one is the ID check — the old card jumped straight to bio and
   * experience and never reached verification (owner report 2026-12-05).
   */
  const finishSteps = [
    {
      key: 'photo',
      icon: 'camera-outline' as const,
      label: t.profileUi.finishPhoto,
      sub: null as string | null,
      done: Boolean(photoUrl),
      onPress: () => void pickPhoto(),
    },
    {
      key: 'area',
      icon: 'location-outline' as const,
      label: t.profileUi.finishArea,
      sub: wp?.area?.name ?? wp?.city ?? null,
      done: Boolean(wp?.area || wp?.city),
      onPress: () => setSheet('area'),
    },
    {
      key: 'skills',
      icon: 'construct-outline' as const,
      label: t.profileUi.finishSkills,
      sub: wp && wp.skills.length > 0 ? wp.skills.map((sk) => sk.name).join(', ') : null,
      done: (wp?.skills.length ?? 0) > 0,
      onPress: () => setSheet('skills'),
    },
    {
      key: 'availability',
      icon: 'calendar-outline' as const,
      label: t.profileUi.finishAvailability,
      sub: openToWork ? t.availabilityUi.on : null,
      done: openToWork || (wp?.availability.length ?? 0) > 0,
      onPress: () => setSheet('availability'),
    },
    {
      key: 'about',
      icon: 'person-outline' as const,
      label: t.profileUi.finishAbout,
      sub: null,
      done: Boolean(wp?.bio) && wp?.experienceYears != null,
      onPress: () => setSheet('about'),
    },
    {
      key: 'docs',
      icon: 'shield-checkmark-outline' as const,
      label: t.profileUi.finishDocs,
      sub: t.profileUi.finishDocsSub,
      done: Boolean(wp?.kycBadge),
      onPress: () => {
        setSheet(null);
        router.push('/verify');
      },
    },
  ];

  /** One feedback line, shown near whatever triggered it (never only at the bottom). */
  const feedback = error ?? savedNote;
  const feedbackLine =
    feedback != null ? (
      <Text style={error ? styles.error : styles.saved}>{feedback}</Text>
    ) : null;

  return (
    <CollapsibleScreen
      tab="profile"
      contentStyle={styles.content}
      header={
        <BrandHeader
          title={t.profileUi.myProfile}
          subtitle={t.profileUi.profileSub}
          location={wp?.city ?? null}
          unread={(unread.data?.unread ?? 0) > 0}
          onPressBell={() => router.push('/inbox')}
        />
      }
    >
          {me.isError ? <Text style={styles.error}>{errorMessage(me.error)}</Text> : null}

          {wp ? (
            <>
              {/* ---- identity card, overlapping the brand header ---- */}
              <View style={styles.identity}>
                <View style={styles.identityTop}>
                  <Pressable
                    onPress={() => void pickPhoto()}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel={t.auth.photoTitle}
                    style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressed]}
                  >
                    {photoUrl && !photoBroken ? (
                      <Image
                        source={{ uri: photoUrl }}
                        style={styles.avatar}
                        onError={() => setPhotoBroken(true)}
                      />
                    ) : (
                      <LinearGradient
                        colors={[...Gradients.teal]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.avatar}
                      >
                        <Text style={styles.avatarInitials}>{initials}</Text>
                      </LinearGradient>
                    )}
                    <View style={styles.avatarEdit}>
                      <Ionicons name="camera" size={11} color={Colors.light.onPrimary} />
                    </View>
                  </Pressable>

                  <View style={styles.identityText}>
                    <View style={styles.nameRow}>
                      <Text numberOfLines={2} style={styles.name}>
                        {wp.fullName}
                      </Text>
                      {wp.kycBadge ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={Colors.light.success}
                        />
                      ) : null}
                    </View>
                    <Text numberOfLines={1} style={styles.idText}>
                      {workerRef}
                    </Text>
                    <View style={[styles.verifiedPill, wp.kycBadge ? styles.pillDone : styles.pillTodo]}>
                      <Ionicons
                        name={wp.kycBadge ? 'shield-checkmark' : 'time-outline'}
                        size={12}
                        color={wp.kycBadge ? Colors.light.accentInk : Colors.light.warning}
                      />
                      <Text
                        style={[
                          styles.verifiedText,
                          { color: wp.kycBadge ? Colors.light.accentInk : Colors.light.warning },
                        ]}
                      >
                        {wp.kycBadge ? t.profileUi.kycVerified : t.profileUi.kycPending}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => setSheet('about')}
                    accessibilityRole="button"
                    accessibilityLabel={t.profileUi.editProfile}
                    style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="create-outline" size={14} color={Colors.light.primary} />
                    <Text style={styles.editBtnText}>{t.profileUi.editProfile}</Text>
                  </Pressable>
                </View>

                <View style={styles.divider} />

                {/* four real statistics — no invented figure, '—' when unknown */}
                <View style={styles.statsRow}>
                  <Stat
                    icon="briefcase-outline"
                    value={String(wp.jobsDoneCount)}
                    label={t.profileUi.jobsDone}
                  />
                  <View style={styles.statDivider} />
                  <Stat
                    icon="star-outline"
                    value={rated ? avg : '—'}
                    label={t.profileUi.rating}
                  />
                  <View style={styles.statDivider} />
                  <Stat
                    icon="chatbubble-ellipses-outline"
                    value={String(wp.ratingsCount)}
                    label={t.profileUi.reviews}
                  />
                  <View style={styles.statDivider} />
                  <Stat
                    icon="cash-outline"
                    value={
                      totalEarnedPaise != null && totalEarnedPaise > 0
                        ? rupees(totalEarnedPaise)
                        : t.profileUi.earningsUnavailable
                    }
                    label={t.profileUi.totalEarnings}
                  />
                </View>
              </View>

              {/* ---- profile completion (existing calculation) ---- */}
              <Pressable
                onPress={() => setSheet('steps')}
                accessibilityRole="button"
                accessibilityLabel={`${t.profileUi.profileCompletion} ${pct}%`}
                style={({ pressed }) => [styles.completion, pressed && styles.pressed]}
              >
                <View style={styles.completionBody}>
                  <View style={styles.completionTop}>
                    <Text style={styles.completionTitle}>{t.profileUi.profileCompletion}</Text>
                    <Text style={styles.completionPct}>{pct}%</Text>
                  </View>
                  <View style={styles.track}>
                    <PctFill pct={pctClamped} />
                  </View>
                  <Text numberOfLines={1} style={styles.completionHint}>
                    {missing.length > 0
                      ? `${t.profileUi.toImprove}${missing.join(' · ')}`
                      : t.profileUi.allSet}
                  </Text>
                </View>
                <View style={styles.completionGo}>
                  <Ionicons name="chevron-forward" size={16} color={Colors.light.accentInk} />
                </View>
              </Pressable>

              {/* ---- profile management rows ---- */}
              <View style={styles.manageCard}>
                <ManageRow
                  icon="briefcase-outline"
                  title={t.profileUi.workPreferences}
                  sub={t.profileUi.availabilityHint}
                  onPress={() => setSheet('availability')}
                />
                <ManageRow
                  icon="shield-checkmark-outline"
                  title={t.profileUi.myDocuments}
                  sub={t.profileUi.myDocumentsSub}
                  onPress={() => router.push('/verify')}
                />
                <ManageRow
                  icon="time-outline"
                  title={t.profileUi.workHistory}
                  sub={t.profileUi.workHistorySub}
                  onPress={() => router.push('/applications')}
                />
                <ManageRow
                  icon="star-outline"
                  title={t.profileUi.ratingsReviews}
                  sub={t.profileUi.ratingsReviewsSub}
                  onPress={() => router.push('/rate')}
                />
                <ManageRow
                  icon="language-outline"
                  title={t.profileUi.skillsExperience}
                  sub={t.profileUi.skillsExperienceSub}
                  onPress={() => setSheet('skills')}
                  last
                />
              </View>
            </>
          ) : me.isLoading ? (
            <Text style={styles.muted}>{t.common.loading}</Text>
          ) : null}

          {sheet == null ? feedbackLine : null}

          {/* Account — every destination kept, one grouped card */}
          <SectionHeading title={t.profileUi.account} />
          <View style={styles.rowsCard}>
            <ActionRow
              icon="gift-outline"
              label={t.invite.title}
              value={t.invite.rowSub}
              onPress={() => router.push('/invite')}
            />
            <ActionRow
              icon="compass-outline"
              label={en.guide.rowTitle}
              value={en.guide.rowSub}
              onPress={() => {
                void resetGuide('worker');
                showAlert(en.guide.rowTitle, en.guide.resetDone);
              }}
            />
            <ActionRow
              icon="paper-plane-outline"
              label={t.apps.myApplications}
              onPress={() => router.push('/applications')}
            />
            <ActionRow
              icon="flash-outline"
              label={t.quickmatch.offersTitle}
              onPress={() => router.push('/offers')}
            />
            <ActionRow
              icon="star-outline"
              label={t.ratings.title}
              onPress={() => router.push('/rate')}
            />
            <ActionRow
              icon="help-buoy-outline"
              label={t.complaints.openList}
              onPress={() => router.push('/complaints')}
            />
            <ActionRow
              icon="shield-checkmark-outline"
              label={t.kyc.title}
              value={wp?.kycBadge ? t.profileUi.kycVerified : t.profileUi.kycPending}
              onPress={() => router.push('/verify')}
            />
            <ActionRow
              icon="notifications-outline"
              label={t.inbox.title}
              value={t.profileUi.notifSub}
              onPress={() => router.push('/prefs')}
            />
            <ActionRow
              icon="refresh-outline"
              label={t.profileUi.switchRole}
              value={`${t.profileUi.roleNow}: ${t.common.roleWorker}`}
              onPress={() => (setRoleErr(null), setRoleAsk(true))}
            />
            <ActionRow
              icon="language-outline"
              label={t.profileUi.language}
              value={LOCALES.find((l) => l.code === locale)?.label ?? LOCALES[0].label}
              onPress={() => setSheet('language')}
            />
          </View>

          {/* Switch role — the "why" is collected here, before any screen opens */}
          <Sheet visible={roleAsk} onClose={() => setRoleAsk(false)} title={t.profileUi.switchRoleAsk}>
            <Text style={styles.hint}>{t.profileUi.switchRoleAskBody}</Text>
            <Text style={styles.label}>{t.profileUi.switchRoleReasonLabel}</Text>
            <TextInput
              value={roleReason}
              onChangeText={setRoleReason}
              placeholder={t.profileUi.switchRoleReasonPlaceholder}
              placeholderTextColor={Colors.light.textMuted}
              multiline
              maxLength={500}
              style={[styles.input, styles.multiline]}
              accessibilityLabel={t.profileUi.switchRoleReasonLabel}
            />
            {roleReason.trim().length > 0 && roleReason.trim().length < 10 ? (
              <Text style={styles.error}>{t.profileUi.switchRoleReasonShort}</Text>
            ) : null}
            {roleErr ? <Text style={styles.error}>{roleErr}</Text> : null}
            <Button
              label={askSwitch.isPending ? t.profileUi.switchRoleSending : t.profileUi.switchRoleSend}
              primary
              disabled={roleReason.trim().length < 10}
              loading={askSwitch.isPending}
              onPress={() => askSwitch.mutate()}
            />
          </Sheet>

          <Button label={t.common.logout} variant="danger" onPress={() => void logout()} />

          <DevCredits />

        {/* -------- editors: the same handlers/payloads, opened from the rows -------- */}

        {/* What is left in the 100% — every step is real, the last one is KYC */}
        <Sheet visible={sheet === 'steps'} onClose={() => setSheet(null)} title={t.profileUi.finishTitle}>
          <Text style={styles.stepsSub}>{t.profileUi.finishSub}</Text>
          {/*
            The row handlers below reach `flash()` → flashTimer.current, but only
            when a row is TAPPED. `react-hooks/refs` traces that closure through
            the array and reports a ref read during render; the read is inside the
            event handler, so the rule is a false positive here.
          */}
          {/* eslint-disable-next-line react-hooks/refs */}
          {finishSteps.map((step) => (
            <Pressable
              key={step.key}
              onPress={step.onPress}
              accessibilityRole="button"
              accessibilityLabel={`${step.label}${step.done ? `. ${t.profileUi.finishDone}` : ''}`}
              style={({ pressed }) => [styles.stepRow, pressed && styles.pressed]}
            >
              <View style={[styles.stepIcon, step.done && styles.stepIconDone]}>
                <Ionicons
                  name={step.done ? 'checkmark' : step.icon}
                  size={15}
                  color={step.done ? Colors.light.onPrimary : Colors.light.primary}
                />
              </View>
              <View style={styles.stepCopy}>
                <Text style={styles.stepLabel}>{step.label}</Text>
                {step.sub ? (
                  <Text numberOfLines={1} style={styles.stepSub}>
                    {step.sub}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.stepState, step.done && styles.stepStateDone]}>
                {step.done ? t.profileUi.finishDone : ''}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={Colors.light.textMuted} />
            </Pressable>
          ))}
          {!wp?.kycBadge ? (
            <Button
              primary
              label={t.profileUi.verifyNow}
              onPress={() => {
                setSheet(null);
                router.push('/verify');
              }}
            />
          ) : null}
        </Sheet>

        {/* Area step — the one completion field with no editor anywhere else */}
        <Sheet visible={sheet === 'area'} onClose={() => { setSheet(null); setAreaQuery(''); }} title={t.profileUi.finishArea}>
          {feedbackLine}
          {catalog.isLoading ? <Text style={styles.muted}>{t.common.loading}</Text> : null}
          <View style={styles.areaSearch}>
            <Ionicons name="search" size={16} color={Colors.light.textMuted} />
            <TextInput
              value={areaQuery}
              onChangeText={setAreaQuery}
              placeholder="Search city or area"
              placeholderTextColor={Colors.light.textMuted}
              autoCorrect={false}
              style={styles.areaSearchInput}
              accessibilityLabel={t.auth.locationTitle}
            />
            {areaQuery.length > 0 ? (
              <Pressable onPress={() => setAreaQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={Colors.light.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <ScrollView style={styles.areaList} keyboardShouldPersistTaps="handled">
            {areaMatches.map((a) => {
              const picked = wp?.area?.publicId === a.publicId;
              return (
                <Pressable
                  key={a.publicId}
                  disabled={busy}
                  onPress={() => void saveArea(a.publicId, a.city)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked }}
                  accessibilityLabel={`${a.name}, ${a.city}`}
                  style={({ pressed }) => [styles.areaRow, picked && styles.areaRowOn, pressed && styles.pressed]}
                >
                  <Text style={[styles.areaName, picked && styles.areaNameOn]}>{a.name}</Text>
                  <Text style={styles.areaCity}>{a.city}</Text>
                  {picked ? (
                    <Ionicons name="checkmark-circle" size={17} color={Colors.light.accentInk} />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Sheet>

        <Sheet visible={sheet === 'about'} onClose={() => setSheet(null)} title={t.profileUi.rowAbout}>
          {feedbackLine}
          <Text style={styles.label}>{t.auth.fullName}</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            style={styles.input}
            accessibilityLabel={t.auth.fullName}
          />
          <Text style={styles.label}>{t.auth.bio}</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            style={[styles.input, styles.multiline]}
            accessibilityLabel={t.auth.bio}
          />
          <Text style={styles.label}>{t.auth.experience}</Text>
          <TextInput
            value={experienceYears}
            onChangeText={(t) => setExperienceYears(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={2}
            style={styles.input}
            accessibilityLabel={t.auth.experience}
          />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: openToWork }}
            onPress={() => setOpenToWork((v) => !v)}
            style={styles.checkRow}
          >
            <View style={[styles.checkbox, openToWork && styles.checkboxOn]}>
              {openToWork ? <Ionicons name="checkmark" size={14} color={Colors.light.onPrimary} /> : null}
            </View>
            <Text style={styles.checkLabel}>{t.auth.openToWork}</Text>
          </Pressable>
          <Button
            primary
            label={busy ? t.auth.saving : t.profileUi.saveSection}
            disabled={busy}
            onPress={() => void saveAbout()}
          />
        </Sheet>

        <Sheet visible={sheet === 'skills'} onClose={() => setSheet(null)} title={t.auth.skillsTitle}>
          {feedbackLine}
          <MultiSelectField
            label={t.auth.skillsTitle}
            note={t.auth.skillsNote}
            placeholder={t.auth.fieldOfWorkPlaceholder}
            emptyText={t.auth.fieldOfWorkEmpty}
            countText={t.profileUi.rowSkillsSub}
            otherGroupLabel={t.auth.fieldOfWorkGroupOther}
            options={(catalog.data?.skills ?? []).map((s) => ({
              publicId: s.publicId,
              name: s.name,
              categoryName: s.categoryName ?? null,
            }))}
            selected={selectedSkills}
            onChange={setSelectedSkills}
          />
          <Button
            primary
            label={busy ? t.auth.saving : t.profileUi.saveSection}
            disabled={busy}
            onPress={() => void saveSkills()}
          />
        </Sheet>

        <Sheet
          visible={sheet === 'language'}
          onClose={() => setSheet(null)}
          title={t.profileUi.language}
        >
          {LOCALES.map((option) => {
            const active = option.code === locale;
            return (
              <ActionRow
                key={option.code}
                label={option.label}
                value={option.english}
                onPress={() => {
                  setLocale(option.code);
                  setSheet(null);
                }}
                showChevron={false}
                accessory={
                  active ? (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.light.success} />
                  ) : undefined
                }
              />
            );
          })}
        </Sheet>

        <Sheet
          visible={sheet === 'availability'}
          onClose={() => setSheet(null)}
          title={t.auth.availabilityTitle}
        >
          {feedbackLine}
          <View style={styles.availRow}>
            <View style={styles.availRowBody}>
              <Text style={styles.availRowTitle}>
                {openToWork ? t.availabilityUi.on : t.availabilityUi.off}
              </Text>
              <Text style={styles.availRowSub}>
                {openToWork ? t.availabilityUi.onSub : t.availabilityUi.offSub}
              </Text>
            </View>
            <Switch
              accessibilityLabel={t.availabilityUi.title}
              value={openToWork}
              onValueChange={(v) => void setAvailability(v)}
              disabled={busy}
              trackColor={{ false: Colors.light.border, true: Colors.light.primary }}
            />
          </View>
          <Text style={styles.hint}>{t.availabilityUi.offSub}</Text>
        </Sheet>
    </CollapsibleScreen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.light.background },
  content: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  pressed: { opacity: 0.85 },

  /* ---- identity card ---- */
  identity: {
    marginTop: -14,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.three,
    gap: Spacing.mid,
    ...Elevation.lift,
  },
  identityTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.mid },
  avatarWrap: { width: 66, height: 66 },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.backgroundSelected,
  },
  avatarInitials: { fontFamily: Fonts.display, fontSize: 22, color: Colors.light.onPrimary },
  avatarEdit: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    borderWidth: 2,
    borderColor: Colors.light.surface,
  },
  identityText: { flex: 1, minWidth: 0, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: {
    fontFamily: Fonts.display,
    fontSize: 19,
    lineHeight: 24,
    color: Colors.light.text,
    flexShrink: 1,
  },
  idText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.light.textMuted,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    marginTop: 2,
  },
  pillDone: { backgroundColor: Colors.light.accentTint },
  pillTodo: { backgroundColor: Colors.light.warningSoft },
  verifiedText: { fontFamily: Fonts.bodyBold, fontSize: 10.5, lineHeight: 14 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
    backgroundColor: Colors.light.accentTint,
  },
  editBtnText: { fontFamily: Fonts.bodyBold, fontSize: 11.5, color: Colors.light.primary },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.line,
    marginVertical: Spacing.one,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 1, minWidth: 0 },
  statValue: {
    fontFamily: Fonts.display,
    fontSize: 15,
    lineHeight: 19,
    color: Colors.light.text,
  },
  statLabel: {
    fontFamily: Fonts.bodySemi,
    fontSize: 9.5,
    lineHeight: 13,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  statDivider: { width: StyleSheet.hairlineWidth, height: 26, backgroundColor: Colors.light.line },

  /* ---- completion ---- */
  stepsSub: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.light.textMuted,
    marginBottom: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  stepIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  stepIconDone: { backgroundColor: Colors.light.accent },
  stepCopy: { flex: 1, minWidth: 0 },
  stepLabel: { fontFamily: Fonts.bodyBold, fontSize: 14, color: Colors.light.text },
  stepSub: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.textMuted, marginTop: 1 },
  stepState: { fontFamily: Fonts.bodyBold, fontSize: 11, color: Colors.light.textMuted },
  stepStateDone: { color: Colors.light.accentInk },
  areaSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundElement,
    marginBottom: 6,
  },
  areaSearchInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontFamily: Fonts.body,
    fontSize: 13.5,
    color: Colors.light.text,
  },
  areaList: { maxHeight: 320 },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
  },
  areaRowOn: { backgroundColor: Colors.light.accentTint },
  areaName: { flex: 1, fontFamily: Fonts.body, fontSize: 14, color: Colors.light.text },
  areaNameOn: { fontFamily: Fonts.bodyBold, color: Colors.light.primary },
  areaCity: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.textMuted },
  completion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.accentTint,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
    padding: Spacing.three,
  },
  completionBody: { flex: 1, gap: 6 },
  completionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  completionTitle: { fontFamily: Fonts.bodyBold, fontSize: 14, color: Colors.light.primaryDeep },
  completionPct: { fontFamily: Fonts.display, fontSize: 15, color: Colors.light.primaryDeep },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.surface,
    overflow: 'hidden',
  },
  trackFill: { height: '100%', borderRadius: Radius.pill, backgroundColor: Colors.light.accent },
  completionHint: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.accentInk,
  },
  completionGo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
  },

  /* ---- quick access ---- */
  quickRow: { flexDirection: 'row', gap: Spacing.two },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
    minWidth: 0,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
  },
  quickTick: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accent,
  },
  quickLabel: {
    fontFamily: Fonts.bodySemi,
    fontSize: 10.5,
    lineHeight: 13,
    textAlign: 'center',
    color: Colors.light.primaryDeep,
  },

  /* ---- management rows ---- */
  manageCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: Spacing.mid,
    ...Elevation.card,
  },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    paddingVertical: 13,
  },
  manageRowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.line },
  manageIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  manageText: { flex: 1, minWidth: 0, gap: 1 },
  manageTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    lineHeight: 19,
    color: Colors.light.text,
  },
  manageSub: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.light.textMuted,
  },

  /* grouped card of action rows (account / sessions) */
  rowsCard: {
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    ...Elevation.card,
  },
  hint: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  nowPill: {
    backgroundColor: Colors.light.tint,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
  },
  nowPillText: { ...TypeScale.caption, fontFamily: Fonts.bodyExtra, color: Colors.light.accentInk },

  label: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.text },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.light.card,
    color: Colors.light.text,
    ...TypeScale.body,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  half: { flex: 1 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.half },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: Colors.light.primary,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: Colors.light.primary },
  checkLabel: { ...TypeScale.body, color: Colors.light.text, flexShrink: 1 },

  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    backgroundColor: Colors.light.tint,
    borderRadius: Radius.sm,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  slotText: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.text, flexShrink: 1 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.half, minHeight: 32 },
  remove: { ...TypeScale.caption, fontFamily: Fonts.bodyBold, color: Colors.light.danger },
  slotForm: { flexDirection: 'row', gap: Spacing.two },

  /* availability switch (replaces the date/time slot form) */
  availRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  availRowBody: { flex: 1, minWidth: 0, gap: 2 },
  availRowTitle: { ...TypeScale.body, fontFamily: Fonts.bodyBold, color: Colors.light.text },
  availRowSub: { ...TypeScale.bodySm, color: Colors.light.textMuted },

  error: { ...TypeScale.bodySm, color: Colors.light.danger },
  saved: { ...TypeScale.bodySm, fontFamily: Fonts.bodyBold, color: Colors.light.success },
  muted: { ...TypeScale.bodySm, color: Colors.light.textMuted },
});
