import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { errorMessage } from '@/api/client';
import { attendanceApi } from '@/api/attendance';
import { staffApi } from '@/api/staff';
import { jobsApi } from '@/api/jobs';
import { applicationsApi, type ApplicationCard } from '@/api/applications';
import { notificationsApi } from '@/api/kyc';
import { AttendanceQR } from '@/components/QR';
import { BrandHeader } from '@/components/brandHeader';
import { CountdownRing } from '@/components/feedback';
import { useReducedMotion } from '@/components/motion';
import { Button, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import {
  Colors,
  Elevation,
  Fonts,
  Gradients,
  Radius,
  Spacing,
  TypeScale,
} from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { rupees } from '@/lib/format';

/**
 * W5 (H8 worker side) — V3 "My Work": when a shift exists today the top block
 * runs in the prototype's live-work language (deep gradient hero, blinking
 * live tag, mega elapsed timer, 150px shift-progress ring, white-glass info
 * rows), with the rotating check-in code (QR + countdown ring) and the status
 * record below on canvas. With no shift it falls back to the standard
 * canvas card/chip state. The server mints the signed rotating token (§19) —
 * the tap never forges anything; windows, replay and freshness guards all run
 * server-side. The ring only ever shows the token's real `expiresSec` window
 * from GET /attendance/today, and shift progress only appears when the
 * opportunity's real day window can be derived — never a fabricated timer.
 */

/** V3 copy for the rotating check-in code and hero rows (no i18n keys yet). */

function formatClock(time: string): string {
  const [hRaw, mRaw] = time.split(':');
  const h = Number(hRaw);
  if (!Number.isFinite(h)) return time;
  const m = (mRaw ?? '00').slice(0, 2);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

function mmss(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 04:28:16 — the prototype work-timer reading. */
function hhmmss(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** Proof-of-work photo: camera first (that is the point — a photo taken at the
 *  venue now), library as the fallback when camera permission is refused or the
 *  device has no camera. Returns null when the worker cancels. */
async function captureProof(): Promise<{ uri: string; name: string; type: string } | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  const picked = perm.granted
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
  if (picked.canceled || !picked.assets?.[0]) return null;
  const asset = picked.assets[0];
  return {
    uri: asset.uri,
    name: asset.fileName ?? 'proof-of-work.jpg',
    type: asset.mimeType ?? 'image/jpeg',
  };
}

/** "2026-09-30" + "09:00[:00]" → a real Date in the device timezone. */
function atDate(date: string, time: string): Date {
  return new Date(`${date}T${time.slice(0, 5)}:00`);
}

/** Prototype .work-ring — 150px conic shift progress on the dark hero. */
function ShiftRing({ percent, center }: { percent: number; center: ReactNode }) {
  useT();
  const size = 150;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);
  return (
    <View style={styles.shiftRing} accessibilityLabel={`${Math.round(clamped)} percent of shift elapsed`}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(255, 255, 255, 0.12)"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={Colors.light.accent}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.shiftRingCenter} pointerEvents="none">
        {center}
      </View>
    </View>
  );
}

/** Dark info card — prototype .work-info (white-glass rows). */
function InfoRow({ label, value, tone }: { label: string; value: string; tone?: 'yellow' | 'green' }) {
  useT();
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text
        style={[
          styles.infoValue,
          tone === 'yellow' ? { color: Colors.light.yellow } : null,
          tone === 'green' ? { color: Colors.dark.success } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

/** Application statuses grouped for the My Work filters — existing API values. */
const UPCOMING_STATUSES: string[] = ['HIRED'];
const APPLIED_STATUSES: string[] = ['APPLIED', 'SHORTLISTED', 'WAITLISTED'];
const PAST_STATUSES: string[] = ['REJECTED', 'WITHDRAWN', 'RELEASED'];

/**
 * One work row (upcoming shift / application / past work). Presentation only:
 * every line is a field the applications API already returns.
 */
function WorkRow({
  app,
  onPress,
  showAppliedOn,
}: {
  app: ApplicationCard;
  onPress: () => void;
  showAppliedOn?: boolean;
}) {
  const appliedOn = app.appliedAt.slice(0, 10);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${app.job.title}, ${app.job.employerName}`}
      style={({ pressed }) => [styles.workRow, pressed && styles.pressed]}
    >
      <View style={styles.workThumb}>
        <Ionicons name="briefcase" size={20} color={Colors.light.accentInk} />
      </View>
      <View style={styles.workBody}>
        <Text numberOfLines={1} style={styles.workTitle}>
          {app.job.title}
        </Text>
        <Text numberOfLines={1} style={styles.workOrg}>
          {app.job.employerName}
        </Text>
        <View style={styles.workMetaRow}>
          <Ionicons name="calendar-outline" size={12} color={Colors.light.textMuted} />
          <Text numberOfLines={1} style={styles.workMeta}>
            {showAppliedOn ? `${en.attendance.workApplied} · ${appliedOn}` : `${app.job.startsOn} · ${app.job.areaName}`}
          </Text>
        </View>
      </View>
      <View style={styles.workRight}>
        <StatusChip status={app.status} size="sm" />
        <Ionicons name="chevron-forward" size={16} color={Colors.light.textMuted} />
      </View>
    </Pressable>
  );
}

export default function TodayScreen() {
  const { t } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();

  const today = useQuery({ queryKey: ['attendance-today'], queryFn: () => attendanceApi.today(), retry: 1 });

  // live clock for the code ring + elapsed timer — ticks from an effect
  const [now, setNow] = useState<number | null>(null);
  // check-in/out busy-guard (double-tap protection): one mark request at a time
  const [marking, setMarking] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // prototype .live-dot blink (parked under reduced motion)
  const blink = useSharedValue(1);
  useEffect(() => {
    if (reduced) {
      blink.value = 1;
      return undefined;
    }
    blink.value = withRepeat(withTiming(0.35, { duration: 700 }), -1, true);
    return undefined;
  }, [blink, reduced]);
  const blinkStyle = useAnimatedStyle(() => ({ opacity: blink.value }));

  const state = today.data;
  const jobPublicId = state?.job?.publicId ?? null;
  const shift = useQuery({
    queryKey: ['job-detail', jobPublicId],
    queryFn: () => jobsApi.detail(jobPublicId!),
    enabled: jobPublicId != null,
    retry: 1,
  });

  /** Event Attendance Manager (owner brief 2026-10-05 §16): the host can make
   *  THIS worker the attendance manager for one event. The entry card only
   *  appears when such an event-scoped assignment exists — a normal worker
   *  never sees it. */
  const managerQ = useQuery({
    queryKey: ['my-event-staff'],
    queryFn: () => staffApi.myEvents(),
    retry: 1,
  });
  const managerEvents = managerQ.data?.events ?? [];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['attendance-today'] });
    await queryClient.invalidateQueries({ queryKey: ['my-apps'] });
  };

  const mark = async (action: 'IN' | 'OUT') => {
    const s = today.data;
    if (!s?.token || !s.job || marking) return; // busy — no second check-in/out
    setMarking(true);
    try {
      // Proof-of-work gate: a check-out must carry a photo of the finished work.
      // The employer cannot approve the shift (and pay cannot be released)
      // without it, so we never send OUT with no photo on file.
      if (action === 'OUT' && !s.record?.hasProof) {
        const recordId = s.record?.publicId;
        if (!recordId) {
          showAlert(en.attendance.proofTitle, en.attendance.proofNeeded);
          return;
        }
        const photo = await captureProof();
        if (!photo) return; // cancelled — stay checked in, nothing is lost
        await attendanceApi.uploadProof(recordId, photo);
      }
      await attendanceApi.check({ payload: s.token.payload, action });
      await refresh();
    } catch (e: unknown) {
      showAlert(action === 'IN' ? en.attendance.checkIn : en.attendance.checkOut, errorMessage(e));
    } finally {
      setMarking(false);
    }
  };

  /** My Work tracker — the worker's own applications from the existing endpoint. */
  const apps = useQuery({
    queryKey: ['my-apps'],
    queryFn: () => applicationsApi.mine(),
    retry: 1,
  });
  const unread = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    retry: 0,
    staleTime: 60_000,
  });
  const [workFilter, setWorkFilter] = useState<'ALL' | 'APPLIED' | 'UPCOMING' | 'PAST'>('ALL');
  const appRows = apps.data ?? [];
  const upcomingApps = appRows.filter((a) => UPCOMING_STATUSES.includes(a.status));
  const appliedApps = appRows.filter((a) => APPLIED_STATUSES.includes(a.status));
  const pastApps = appRows.filter((a) => PAST_STATUSES.includes(a.status));

  const status = state?.record?.status;
  const detail = shift.data ?? null;
  const workDay = detail?.workDays.find((d) => d.date === state?.workDate);
  const windowLabel = workDay
    ? `${formatClock(workDay.startTime)} – ${formatClock(workDay.endTime)}`
    : detail
      ? `${formatClock(detail.dayStartTime)} – ${formatClock(detail.dayEndTime)}`
      : null;
  const windowValue = windowLabel ?? (shift.isLoading ? en.common.loading : '—');

  const token = state?.token ?? null;
  const remainingSec = token
    ? Math.max(
        0,
        Math.round((today.dataUpdatedAt + token.expiresSec * 1000 - (now ?? today.dataUpdatedAt)) / 1000),
      )
    : 0;
  const ringPercent = token && token.expiresSec > 0 ? Math.min(100, (remainingSec / token.expiresSec) * 100) : 0;

  const statusLabel = status ? (en.attendance.status[status] ?? status) : en.attendance.notStarted;
  const isLive = status === 'CHECKED_IN';

  const nowMs = now;
  const checkedInAt = state?.record?.checkInAt ? Date.parse(state.record.checkInAt) : NaN;
  const elapsedSec =
    nowMs == null || Number.isNaN(checkedInAt) ? 0 : Math.max(0, (nowMs - checkedInAt) / 1000);

  // real shift window → progress; null when it can't be derived (no ring then)
  const shiftStart =
    state && (workDay || detail)
      ? atDate(state.workDate, workDay ? workDay.startTime : detail!.dayStartTime)
      : null;
  const shiftEnd =
    state && (workDay || detail)
      ? atDate(state.workDate, workDay ? workDay.endTime : detail!.dayEndTime)
      : null;
  const shiftSpanMs =
    shiftStart && shiftEnd && !Number.isNaN(shiftStart.getTime()) && !Number.isNaN(shiftEnd.getTime())
      ? shiftEnd.getTime() - shiftStart.getTime()
      : 0;
  const shiftPercent =
    nowMs != null && shiftSpanMs > 0 && shiftStart && !Number.isNaN(checkedInAt)
      ? Math.max(0, Math.min(100, ((nowMs - Math.max(checkedInAt, shiftStart.getTime())) / shiftSpanMs) * 100))
      : null;

  const liveTagDot = isLive ? Colors.dark.success : Colors.light.amber;
  const hostName = detail?.employer.orgName ?? null;
  const payLabel = detail
    ? `${rupees(detail.payAmountPaise)} ${detail.payType === 'HOUR' ? '/ hour' : detail.payType === 'DAY' ? '/ day' : 'total'}`
    : null;

  return (
    <Screen title={en.nav.worker.work} tab="work" hideHeader fullBleed>
      <View style={styles.root}>
        <BrandHeader
          title={en.nav.worker.work}
          subtitle={en.attendance.workSub}
          unread={(unread.data?.unread ?? 0) > 0}
          onPressBell={() => router.push('/inbox')}
        />
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      {today.isError ? <Text style={styles.error}>{errorMessage(today.error)}</Text> : null}

      {!state?.job ? null : (
        <>
          {/* ---- live-work hero (prototype w-work dark mode) ---- */}
          <LinearGradient
            colors={[...Gradients.deep]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.liveTag}>
              <Animated.View style={[styles.liveDot, { backgroundColor: liveTagDot }, blinkStyle]} />
              <Text style={styles.liveTagText}>{statusLabel}</Text>
            </View>

            {isLive ? (
              <>
                <View style={styles.timerBlock}>
                  <Text style={styles.timer}>{hhmmss(elapsedSec)}</Text>
                  <Text style={styles.timerLabel}>{t.attendance.elapsed}</Text>
                </View>

                {shiftPercent != null ? (
                  <>
                    <View style={styles.ringWrap}>
                      <ShiftRing
                        percent={shiftPercent}
                        center={
                          <>
                            <Text style={styles.ringValue}>{`${Math.round(shiftPercent)}%`}</Text>
                            <Text style={styles.ringLabel}>{t.attendance.elapsed}</Text>
                          </>
                        }
                      />
                    </View>
                    <Text style={styles.ringCap}>{`${t.attendance.shiftProgress} · ${windowValue}`}</Text>
                  </>
                ) : null}

                <View style={styles.info}>
                  <InfoRow label={t.attendance.jobLabel} value={state.job.title} />
                  {hostName ? <InfoRow label={t.attendance.host} value={hostName} /> : null}
                  <InfoRow label={t.attendance.site} value={`${state.job.areaName}, ${state.job.city}`} />
                  <InfoRow
                    label={t.attendance.checkedIn}
                    value={
                      state.record?.checkInAt
                        ? new Date(state.record.checkInAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'
                    }
                  />
                  {payLabel ? <InfoRow label={t.attendance.todayPay} value={payLabel} tone="green" /> : null}
                </View>

                <View style={styles.heroBtn}>
                  <Button label={en.attendance.checkOut} variant="warm" size="lg" disabled={marking} onPress={() => mark('OUT')} />
                </View>
                <Text style={styles.heroNote}>{t.attendance.approvalNote}</Text>
              </>
            ) : (
              <>
                <Text style={styles.heroCap}>{t.attendance.todayWork}</Text>
                <Text style={styles.heroTitle}>{state.job.title}</Text>
                <Text style={styles.heroSub}>
                  {hostName
                    ? `${hostName} · ${detail ? `${detail.headcountRequired} ${en.jobs.slots}` : state.job.areaName}`
                    : `${state.job.areaName}, ${state.job.city}`}
                </Text>

                <View style={styles.info}>
                  <InfoRow label={en.attendance.shiftAt} value={windowValue} />
                  <InfoRow label={t.attendance.site} value={`${state.job.areaName}, ${state.job.city}`} />
                  <InfoRow
                    label={t.attendance.exactAddress}
                    value={detail && detail.addressLine !== '' ? detail.addressLine : t.attendance.afterCheckIn}
                    tone="yellow"
                  />
                  <InfoRow label={t.attendance.date} value={state.workDate} />
                  {payLabel ? <InfoRow label={t.attendance.todayPay} value={payLabel} tone="green" /> : null}
                </View>

                <View style={styles.alertBox}>
                  <Ionicons name="alert-circle" size={18} color={Colors.light.yellow} />
                  <Text style={styles.alertText}>{t.attendance.siteNote}</Text>
                </View>

                <View style={styles.heroBtn}>
                  <Button label={en.attendance.checkIn} variant="money" size="lg" disabled={marking} onPress={() => mark('IN')} />
                </View>
              </>
            )}
          </LinearGradient>

          {/* ---- rotating check-in code (QR + countdown) on canvas ---- */}
          {token ? (
            <View style={styles.codeCard}>
              <AttendanceQR value={token.payload} />
              <CountdownRing
                remaining={mmss(remainingSec)}
                percent={ringPercent}
                label={t.attendance.codeRefresh}
                size={80}
              />
            </View>
          ) : null}

          {/* ---- status record ---- */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <StatusChip status={status ?? 'NOT_STARTED'} label={statusLabel} />
            </View>

            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{en.attendance.youAreIn}</Text>
              <Text style={styles.statValue}>
                {state.record?.checkInAt
                  ? new Date(state.record.checkInAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—'}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{en.attendance.duration}</Text>
              <Text style={styles.statValue}>
                {typeof state.record?.durationMinutes === 'number' ? state.record.durationMinutes : '—'}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{t.attendance.date}</Text>
              <Text style={styles.statValue}>{state.workDate}</Text>
            </View>
          </View>

          {status === 'CHECKED_OUT' || status === 'APPROVED' ? (
            <View style={styles.doneNote}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.light.success} />
              <Text style={styles.doneText}>{en.attendance.youAreOut}</Text>
            </View>
          ) : null}
        </>
      )}

      {/* ---- event attendance manager (only when designated for an event) ---- */}
      {managerEvents.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.statLabel}>Attendance manager</Text>
          <Text style={styles.statValue}>
            The host asked you to mark attendance for these events
          </Text>
          {managerEvents.map((e) => (
            <Button
              key={e.job.publicId}
              label={`Mark attendance · ${e.job.title}`}
              variant="primary"
              onPress={() =>
                router.push({
                  pathname: '/event-attendance/[publicId]',
                  params: { publicId: e.job.publicId },
                })
              }
            />
          ))}
        </View>
      ) : null}

      {/* ---- work tracker: filters, upcoming work, applications, past work ---- */}
      <View style={styles.filters}>
        {(
          [
            ['ALL', en.attendance.workAll],
            ['APPLIED', `${en.attendance.workApplied} (${appliedApps.length})`],
            ['UPCOMING', `${en.attendance.workUpcoming} (${upcomingApps.length})`],
            ['PAST', en.attendance.workPast],
          ] as const
        ).map(([key, label]) => {
          const active = workFilter === key;
          return (
            <Pressable
              key={key}
              onPress={() => setWorkFilter(key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, active && styles.chipOn]}
            >
              <Text numberOfLines={1} style={[styles.chipText, active && styles.chipTextOn]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {apps.isError ? (
        <Text style={styles.error}>{errorMessage(apps.error)}</Text>
      ) : null}

      {workFilter === 'ALL' || workFilter === 'UPCOMING' ? (
        <>
          <View style={styles.sectionHead}>
            <View style={styles.sectionIcon}>
              <Ionicons name="calendar" size={15} color={Colors.light.accentInk} />
            </View>
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionTitle}>{en.attendance.upcomingWork}</Text>
              <Text style={styles.sectionSub}>
                {en.attendance.shiftsScheduled(upcomingApps.length + (state?.job ? 1 : 0))}
              </Text>
            </View>
          </View>
          {upcomingApps.map((a) => (
            <WorkRow
              key={a.publicId}
              app={a}
              onPress={() =>
                router.push({ pathname: '/job/[publicId]', params: { publicId: a.job.publicId } })
              }
            />
          ))}
          {upcomingApps.length === 0 ? (
            <View style={styles.emptyRow}>
              <Ionicons name="calendar-outline" size={16} color={Colors.light.textMuted} />
              <Text style={styles.emptyText}>{en.attendance.noUpcoming}</Text>
            </View>
          ) : null}
        </>
      ) : null}

      {workFilter === 'ALL' || workFilter === 'APPLIED' ? (
        <>
          <View style={styles.sectionHead}>
            <View style={styles.sectionIcon}>
              <Ionicons name="document-text" size={15} color={Colors.light.accentInk} />
            </View>
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionTitle}>
                {`${en.attendance.applications} (${appliedApps.length})`}
              </Text>
              <Text style={styles.sectionSub}>{en.attendance.applicationsSub}</Text>
            </View>
          </View>
          {appliedApps.map((a) => (
            <WorkRow
              key={a.publicId}
              app={a}
              showAppliedOn
              onPress={() =>
                router.push({ pathname: '/job/[publicId]', params: { publicId: a.job.publicId } })
              }
            />
          ))}
          {appliedApps.length === 0 && !apps.isLoading ? (
            <View style={styles.emptyRow}>
              <Ionicons name="document-outline" size={16} color={Colors.light.textMuted} />
              <Text style={styles.emptyText}>{en.attendance.noApplications}</Text>
            </View>
          ) : null}
        </>
      ) : null}

      {workFilter === 'ALL' || workFilter === 'PAST' ? (
        <>
          <Pressable
            onPress={() => router.push('/applications')}
            accessibilityRole="button"
            accessibilityLabel={en.attendance.pastWork}
            style={({ pressed }) => [styles.pastRow, pressed && styles.pressed]}
          >
            <View style={styles.sectionIcon}>
              <Ionicons name="checkmark-done" size={15} color={Colors.light.accentInk} />
            </View>
            <View style={styles.sectionCopy}>
              <Text style={styles.pastTitle}>{en.attendance.pastWork}</Text>
              <Text style={styles.pastSub}>{en.attendance.pastWorkSub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.light.textMuted} />
          </Pressable>
          {pastApps.map((a) => (
            <WorkRow
              key={a.publicId}
              app={a}
              showAppliedOn
              onPress={() =>
                router.push({ pathname: '/job/[publicId]', params: { publicId: a.job.publicId } })
              }
            />
          ))}
        </>
      ) : null}

      {today.isError ? (
        <Button label={en.common.retry} variant="secondary" onPress={() => void today.refetch()} />
      ) : null}
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  /* ---- My Work shell ---- */
  root: { flex: 1, backgroundColor: Colors.light.background },
  body: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.two,
  },
  pressed: { opacity: 0.85 },

  /* ---- status filter chips ---- */
  filters: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.one,
    flexWrap: 'wrap',
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  chipOn: { backgroundColor: Colors.light.accentSoft, borderColor: Colors.light.accent },
  chipText: {
    fontFamily: Fonts.bodySemi,
    fontSize: 12,
    color: Colors.light.textMuted,
  },
  chipTextOn: { color: Colors.light.primaryDeep, fontFamily: Fonts.bodyBold },

  /* ---- section heads ---- */
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  sectionCopy: { flex: 1, minWidth: 0 },
  sectionTitle: { fontFamily: Fonts.bodyBold, fontSize: 14.5, color: Colors.light.text },
  sectionSub: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.textMuted },

  /* ---- work rows ---- */
  workRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    padding: Spacing.mid,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.card,
  },
  workThumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  workBody: { flex: 1, minWidth: 0, gap: 1 },
  workTitle: { fontFamily: Fonts.bodyBold, fontSize: 14, color: Colors.light.text },
  workOrg: { fontFamily: Fonts.bodyMedium, fontSize: 11.5, color: Colors.light.textMuted },
  workMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  workMeta: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.textMuted, flexShrink: 1 },
  workRight: { alignItems: 'flex-end', gap: 6 },

  /* ---- empty / past-work row ---- */
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.mid,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  emptyText: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.textMuted, flex: 1 },
  pastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.two,
    padding: Spacing.mid,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
  },
  pastTitle: { fontFamily: Fonts.bodyBold, fontSize: 14, color: Colors.light.primaryDeep },
  pastSub: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.accentInk },

  error: { ...TypeScale.body, color: Colors.light.danger },

  /* ---- empty / no-shift (prototype state-box on canvas) ---- */
  stateBox: {
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...Elevation.card,
  },
  stateArt: {
    width: 92,
    height: 92,
    borderRadius: 30,
    backgroundColor: Colors.light.tint,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.light.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  stateTitle: {
    ...TypeScale.titleSm,
    fontFamily: Fonts.display,
    fontWeight: '800',
    color: Colors.light.text,
  },
  stateText: {
    ...TypeScale.bodySm,
    color: Colors.light.textMuted,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 21,
  },

  /* ---- dark live-work hero (full-bleed under the header) ---- */
  hero: {
    marginHorizontal: -Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
    gap: Spacing.two,
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    overflow: 'hidden',
    ...Elevation.lift,
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    alignSelf: 'flex-start',
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  liveTagText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: Colors.dark.success,
  },
  heroCap: {
    ...TypeScale.caption,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: Spacing.mid,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 34,
    fontFamily: Fonts.display,
    fontWeight: '800',
    color: Colors.light.onPrimary,
    marginTop: Spacing.half,
  },
  heroSub: {
    ...TypeScale.bodySm,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
  },
  timerBlock: {
    alignItems: 'center',
    marginTop: Spacing.two,
    gap: 2,
  },
  timer: {
    fontSize: 44,
    lineHeight: 48,
    fontFamily: Fonts.display,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.light.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  timerLabel: {
    ...TypeScale.caption,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  ringWrap: {
    alignItems: 'center',
    marginTop: Spacing.mid,
  },
  shiftRing: {
    width: 150,
    height: 150,
  },
  shiftRingCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  ringValue: {
    fontSize: 30,
    fontFamily: Fonts.display,
    fontWeight: '800',
    color: Colors.light.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  ringLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  ringCap: {
    ...TypeScale.caption,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },

  /* ---- white-glass info rows ---- */
  info: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.mid,
    marginTop: Spacing.mid,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: 7,
  },
  infoLabel: {
    ...TypeScale.bodySm,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  infoValue: {
    ...TypeScale.bodySm,
    fontWeight: '800',
    color: Colors.light.onPrimary,
    textAlign: 'right',
    flexShrink: 1,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: Radius.md,
    padding: Spacing.mid,
    marginTop: Spacing.mid,
  },
  alertText: {
    ...TypeScale.bodySm,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.85)',
    flex: 1,
  },
  heroBtn: {
    marginTop: Spacing.mid,
  },
  heroNote: {
    ...TypeScale.caption,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.55)',
    textAlign: 'center',
    marginTop: Spacing.one,
  },

  /* ---- rotating code block ---- */
  codeCard: {
    alignItems: 'center',
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },

  /* ---- status record card ---- */
  card: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: Spacing.half,
  },
  statLabel: { ...TypeScale.bodySm, color: Colors.light.textMuted },
  statValue: { ...TypeScale.bodySm, fontFamily: Fonts.bodyBold, color: Colors.light.text },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.half,
    paddingHorizontal: Spacing.two,
  },
  pillDot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { ...TypeScale.caption, fontFamily: Fonts.bodyBold, letterSpacing: 0.4 },

  doneNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.tint,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
  },
  doneText: { ...TypeScale.body, fontFamily: Fonts.bodySemi, color: Colors.light.success },
});
