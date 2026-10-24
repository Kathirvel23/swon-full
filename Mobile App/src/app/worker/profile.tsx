import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { authApi, type AvailabilitySlotInput } from '@/api/auth';
import { Sheet } from '@/components/feedback';
import { DateField, Dropdown } from '@/components/inputs';
import { AttentionBanner, WhiteWingBadge } from '@/components/marketplace';
import { MultiSelectField } from '@/components/MultiSelectField';
import { ActionRow, MetricTile, ProgressBar, SectionHeading } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Colors, Elevation, Fonts, Gradients, Radius, Spacing, TypeScale } from '@/constants/theme';
import { LOCALES, useT } from '@/i18n';
import { useSession } from '@/store/session';

/**
 * H2 — worker profile management (W1 build list: profiles/skills/availability/
 * photo), re-skinned to V3 "Me" (UI_PROTOTYPE §w-me): mini-profile header,
 * trust ring + stat tiles + bars, then the edit sections and the ACCOUNT
 * list rows. Everything PUT/PATCH here is replace/patch-all against
 * self-scoped endpoints; every save invalidates ['me'] so homes and this
 * screen re-read.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

/** V3 stat-tile labels (no i18n keys yet). */

/** Screen-local labels (brand terms stay as the owner set them). */
const MAX_SESSIONS = 5;

type SessionRow = {
  publicId: string;
  userAgent?: string | null;
  issuedAt?: string;
  lastUsedAt?: string | null;
  current?: boolean;
};

type SlotDraft = { date: string; fromTime: string; toTime: string; areaId?: string };

/**
 * Availability time choices — 30-minute slots 05:00–23:30. Values stay "HH:MM",
 * so the existing TIME_RE validation and the PUT payload are unchanged.
 */
const TIME_OPTIONS: { value: string; label: string }[] = (() => {
  const out: { value: string; label: string }[] = [];
  for (let h = 5; h < 24; h += 1) {
    for (const m of ['00', '30']) {
      const v = `${String(h).padStart(2, '0')}:${m}`;
      out.push({ value: v, label: v });
    }
  }
  return out;
})();

/** Short, human device label — the raw user-agent never fits a row. */
function deviceLabel(ua?: string | null, fallback = 'Another device'): string {
  if (!ua) return fallback;
  const hit = /(iPhone|iPad|Android|Windows|Mac|Linux|Expo)/i.exec(ua);
  return hit ? `${hit[1]} session` : 'Browser session';
}

function stamp(iso?: string | null): string | undefined {
  if (iso == null) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Replaced by the shared SectionHeading / ActionRow / ProgressBar / MetricTile
 *  primitives (components/patterns.tsx) — see UI_PLANNING §6. */







export default function WorkerProfileScreen() {
  const { t, locale, setLocale } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();

  const me = useQuery({ queryKey: ['me'], queryFn: authApi.me, retry: 1 });
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: authApi.catalog, retry: 1 });
  const sessions = useQuery({ queryKey: ['auth-sessions'], queryFn: authApi.sessions, retry: 0 });

  const [seeded, setSeeded] = useState(false);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [openToWork, setOpenToWork] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(new Set());
  const [slots, setSlots] = useState<SlotDraft[]>([]);
  const [avDate, setAvDate] = useState('');
  const [avFrom, setAvFrom] = useState('');
  const [avTo, setAvTo] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** One editor open at a time keeps the page short and scannable. */
  const [sheet, setSheet] = useState<'about' | 'skills' | 'availability' | 'language' | null>(
    null,
  );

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

  const addSlot = () => {
    setError(null);
    if (!DATE_RE.test(avDate) || !TIME_RE.test(avFrom) || !TIME_RE.test(avTo) || avFrom >= avTo) {
      setError(t.auth.avInvalid);
      return;
    }
    setSlots((prev) => [...prev, { date: avDate, fromTime: avFrom, toTime: avTo }]);
    setAvDate('');
    setAvFrom('');
    setAvTo('');
  };

  const saveAvailability = async () => {
    setBusy(true);
    try {
      await authApi.putAvailability(slots as AvailabilitySlotInput[]);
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
      setBusy(true);
      await authApi.uploadPhoto({
        uri: asset.uri,
        name: asset.fileName ?? 'profile.jpg',
        type: asset.mimeType ?? 'image/jpeg',
      });
      await invalidate();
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
  const photoUrl = wp?.photoUrl ?? null;
  const avg = wp ? (wp.avgRatingMilli / 1000).toFixed(1) : '0.0';
  const pct = wp?.profileCompletePct ?? 0;
  const rated = (wp?.ratingsCount ?? 0) > 0;
  const initials = (wp?.fullName ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase();
  const sessionRows = ((sessions.data?.sessions ?? []) as SessionRow[]).slice(0, MAX_SESSIONS);

  /**
   * "What's missing" is derived from the fields the API already returns — no
   * invented data. Drives the profile-strength hint (UI_PLANNING §5J).
   */
  const missing: string[] = [];
  if (wp) {
    if (!photoUrl) missing.push(t.profileUi.missingPhoto);
    if (!wp.city && !wp.area) missing.push(t.profileUi.missingArea);
    if (wp.skills.length === 0) missing.push(t.profileUi.missingSkills);
    if (wp.availability.length === 0) missing.push(t.profileUi.missingAvailability);
  }

  /** One feedback line, shown near whatever triggered it (never only at the bottom). */
  const feedback = error ?? savedNote;
  const feedbackLine =
    feedback != null ? (
      <Text style={error ? styles.error : styles.saved}>{feedback}</Text>
    ) : null;

  return (
    <Screen title={t.auth.greetingWorker} tab="profile">
      {me.isError ? <Text style={styles.error}>{errorMessage(me.error)}</Text> : null}

      {wp ? (
        <>
          {/* prototype .mini-profile — 58px teal avatar, display name, KYC inline */}
          <View style={styles.miniProfile}>
            {photoUrl ? (
              <Image
                source={{ uri: photoUrl }}
                style={styles.mpAvatar}
                accessibilityLabel={t.auth.photoTitle}
              />
            ) : (
              <LinearGradient
                colors={[...Gradients.teal]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.mpAvatar}
              >
                <Text style={styles.mpInitials}>{initials}</Text>
              </LinearGradient>
            )}
            <View style={styles.mpText}>
              <View style={styles.mpNameRow}>
                <Text numberOfLines={1} style={styles.mpName}>
                  {wp.fullName}
                </Text>
                {wp.kycBadge ? <WhiteWingBadge size="sm" /> : null}
              </View>
              <View style={styles.mpSubRow}>
                <Text numberOfLines={1} style={styles.mpSub}>{`${
                  t.common.roleWorker
                }${wp.city ? ` · ${wp.city}` : ''}`}</Text>
                <View
                  accessibilityRole="text"
                  accessibilityLabel={`${t.profileUi.kycVerified}: ${wp.kycBadge ? 'yes' : 'no'}`}
                  style={styles.kyc}
                >
                  <Ionicons
                    name={wp.kycBadge ? 'checkmark-circle' : 'time-outline'}
                    size={13}
                    color={wp.kycBadge ? Colors.light.success : Colors.light.amber}
                  />
                  <Text
                    style={[
                      styles.kycText,
                      { color: wp.kycBadge ? Colors.light.success : Colors.light.amber },
                    ]}
                  >
                    {wp.kycBadge ? t.profileUi.kycVerified : t.profileUi.kycPending}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Profile strength — one bar + a real "to improve" hint */}
          <View style={styles.trustCard}>
            <ProgressBar
              label={t.profileUi.strength}
              value={pct / 100}
              caption={t.common.profilePct(pct)}
            />
            <Text style={styles.hint}>
              {missing.length > 0
                ? `${t.profileUi.toImprove}${missing.join(' · ')}`
                : t.profileUi.allSet}
            </Text>
          </View>

          {/* Performance — the same numbers, duplication removed */}
          <View style={styles.trustCard}>
            <SectionHeading title={t.profileUi.performance} />
            <View style={styles.tiles}>
              <MetricTile label={t.profileUi.rating} value={rated ? `${avg} ★` : '—'} />
              <MetricTile label={t.profileUi.completed} value={String(wp.jobsDoneCount)} />
              <MetricTile label={t.profileUi.reviews} value={String(wp.ratingsCount)} />
            </View>
            {rated ? (
              <ProgressBar
                label={t.profileUi.rating}
                value={wp.avgRatingMilli / 5000}
                caption={`${avg} ★`}
              />
            ) : null}
            {!wp.kycBadge ? (
              <AttentionBanner tone="amber" icon="shield-outline" message={t.jobs.badgeNoKyc} />
            ) : null}
          </View>
        </>
      ) : me.isLoading ? (
        <Text style={styles.muted}>{t.common.loading}</Text>
      ) : null}

      {sheet == null ? feedbackLine : null}

      {/* Edit your details — one tappable row per editor (forms live in sheets) */}
      <SectionHeading title={t.profileUi.editDetails} />
      <View style={styles.rowsCard}>
        <ActionRow
          icon="camera-outline"
          label={t.profileUi.rowPhoto}
          value={photoUrl ? t.profileUi.rowPhotoSet : t.profileUi.rowPhotoNone}
          onPress={() => void pickPhoto()}
          disabled={busy}
        />
        <ActionRow
          icon="person-outline"
          label={t.profileUi.rowAbout}
          value={t.profileUi.rowAboutSub}
          onPress={() => setSheet('about')}
        />
        <ActionRow
          icon="construct-outline"
          label={t.auth.skillsTitle}
          value={t.profileUi.rowSkillsSub(selectedSkills.size)}
          onPress={() => setSheet('skills')}
        />
        <ActionRow
          icon="calendar-outline"
          label={t.auth.availabilityTitle}
          value={t.profileUi.rowAvailabilitySub(slots.length)}
          onPress={() => setSheet('availability')}
        />
      </View>

      {/* Account — every destination kept, one grouped card */}
      <SectionHeading title={t.profileUi.account} />
      <View style={styles.rowsCard}>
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
          onPress={() => router.push('/role')}
        />
        <ActionRow
          icon="language-outline"
          label={t.profileUi.language}
          value={LOCALES.find((l) => l.code === locale)?.label ?? LOCALES[0].label}
          onPress={() => setSheet('language')}
        />
      </View>

      {/* Sessions — device label once, a single "Current" pill */}
      {sessionRows.length > 0 ? (
        <>
          <SectionHeading title={t.profileUi.sessions} />
          <View style={styles.rowsCard}>
            {sessionRows.map((s) => (
              <ActionRow
                key={s.publicId}
                icon="phone-portrait-outline"
                label={s.userAgent ? deviceLabel(s.userAgent, t.profileUi.otherDevice) : t.profileUi.thisDevice}
                value={`${t.profileUi.lastUsed}: ${stamp(s.lastUsedAt ?? s.issuedAt) ?? '—'}`}
                showChevron={false}
                accessory={
                  s.current ? (
                    <View style={styles.nowPill}>
                      <Text style={styles.nowPillText}>{t.profileUi.current}</Text>
                    </View>
                  ) : undefined
                }
              />
            ))}
          </View>
        </>
      ) : null}

      <Button label={t.common.back} onPress={() => router.back()} />
      <Button label={t.common.logout} variant="danger" onPress={() => void logout()} />

      {/* -------- editors: the same handlers/payloads, opened from the rows -------- */}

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
        <Text style={styles.hint}>{t.profileUi.availabilityHint}</Text>
        {slots.length === 0 ? <Text style={styles.muted}>{t.auth.avEmpty}</Text> : null}
        {slots.map((slot, idx) => (
          <View key={`${slot.date}-${slot.fromTime}-${idx}`} style={styles.slotRow}>
            <Text style={styles.slotText}>
              {slot.date} · {slot.fromTime}–{slot.toTime}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.auth.avRemove}
              onPress={() => setSlots((p) => p.filter((_, i) => i !== idx))}
              style={styles.removeBtn}
            >
              <Ionicons name="close-circle-outline" size={16} color={Colors.light.danger} />
              <Text style={styles.remove}>{t.auth.avRemove}</Text>
            </Pressable>
          </View>
        ))}
        <DateField label={t.auth.avDate} value={avDate} onChange={setAvDate} />
        <View style={styles.slotForm}>
          <View style={styles.half}>
            <Dropdown label={t.auth.avFrom} value={avFrom} options={TIME_OPTIONS} onChange={setAvFrom} />
          </View>
          <View style={styles.half}>
            <Dropdown label={t.auth.avTo} value={avTo} options={TIME_OPTIONS} onChange={setAvTo} />
          </View>
        </View>
        <Button label={t.auth.avAdd} onPress={addSlot} />
        <Button
          primary
          label={busy ? t.auth.saving : t.profileUi.saveSection}
          disabled={busy}
          onPress={() => void saveAvailability()}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  /* prototype .mini-profile */
  miniProfile: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  mpAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.backgroundSelected,
  },
  mpInitials: { fontFamily: Fonts.display, fontSize: 20, color: Colors.light.onPrimary },
  mpText: { flex: 1, minWidth: 0, gap: 2 },
  mpNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  mpName: { fontFamily: Fonts.display, fontSize: 20, lineHeight: 26, color: Colors.light.text },
  mpSubRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexWrap: 'wrap' },
  mpSub: { fontSize: 13, lineHeight: 18, fontFamily: Fonts.bodySemi, color: Colors.light.textMuted },
  kyc: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kycText: { fontSize: 12, fontFamily: Fonts.bodyExtra },

  /* grouped card of action rows (profile / account / sessions) */
  rowsCard: {
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.line,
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

  /* trust card */
  trustCard: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.line,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  trustHero: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  ringInner: { alignItems: 'center', gap: 1 },
  ringValue: { fontFamily: Fonts.display, fontSize: 30, lineHeight: 32, color: Colors.light.text },
  ringLabel: { fontSize: 9.5, lineHeight: 12, fontFamily: Fonts.bodyExtra, color: Colors.light.textMuted, letterSpacing: 0.5 },
  trustSide: { flex: 1, minWidth: 132, gap: Spacing.one },
  trustCaption: { ...TypeScale.caption, fontFamily: Fonts.bodyBold, color: Colors.light.textMuted },

  tiles: { flexDirection: 'row', gap: Spacing.two },
  tile: {
    flex: 1,
    minWidth: 76,
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  tileValue: { fontFamily: Fonts.display, fontSize: 21, lineHeight: 26, color: Colors.light.text },
  tileLabel: { fontSize: 10.5, lineHeight: 13, fontFamily: Fonts.bodyBold, color: Colors.light.textMuted },

  bars: { gap: Spacing.one },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginVertical: 3 },
  barLabel: { width: 104, fontSize: 12.5, fontFamily: Fonts.bodyBold, color: Colors.light.textMuted },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.line,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: Radius.pill },
  barValue: { fontSize: 12.5, fontFamily: Fonts.bodyBold, color: Colors.light.text },

  /* prototype .block-title / .list-row */
  blockTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  blockIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: Colors.light.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockTitleText: { fontFamily: Fonts.display, fontSize: 15, letterSpacing: 0.3, color: Colors.light.text },

  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.md,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 9,
    ...Elevation.card,
  },
  listRowPressed: { backgroundColor: Colors.light.backgroundSelected },
  lrIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.light.tint,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 0,
    flexShrink: 0,
  },
  lrText: { flex: 1, minWidth: 0, gap: 1 },
  lrTitle: { fontSize: 14.5, lineHeight: 20, fontFamily: Fonts.bodyBold, color: Colors.light.text },
  lrSub: { fontSize: 12, lineHeight: 16, fontFamily: Fonts.bodySemi, color: Colors.light.textMuted },
  nowPill: {
    backgroundColor: Colors.light.tint,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
  },
  nowPillText: { ...TypeScale.caption, fontFamily: Fonts.bodyExtra, color: Colors.light.primaryDark },

  skillPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skillPill: {
    fontSize: 12.5,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primaryDark,
    backgroundColor: Colors.light.tint,
    borderWidth: 1,
    borderColor: Colors.light.primaryLight,
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },

  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.mid },
  photo: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.light.backgroundSelected },

  label: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.text },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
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

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },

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

  error: { ...TypeScale.bodySm, color: Colors.light.danger },
  saved: { ...TypeScale.bodySm, fontFamily: Fonts.bodyBold, color: Colors.light.success },
  muted: { ...TypeScale.bodySm, color: Colors.light.textMuted },
});
