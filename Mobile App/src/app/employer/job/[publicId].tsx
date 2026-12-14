import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { attendanceApi, pageRows, paymentsApi, type EarningRow } from '@/api/attendance';
import { jobsApi, type JobCard } from '@/api/jobs';
import { Button, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Border, Colors, Elevation, Fonts, Radius, Spacing, State, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { formatDayLabel, rupees } from '@/lib/format';

/**
 * Manage Job — one screen per job.
 *
 * This is a shell, not a rewrite: every row opens the screen that already owns
 * that work (applicants queue, roster, earnings, payments). Nothing about a
 * payment, an approval or an attendance record is re-implemented here, so the
 * idempotency keys, the money state walls and the owner-vs-manager checks stay
 * exactly where they were.
 */

type Stage = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  status: string;
  amount?: string;
  attention?: boolean;
  done?: boolean;
  onPress: () => void;
};

function Row({ stage }: { stage: Stage }) {
  const ink = stage.done ? Colors.light.success : stage.attention ? Colors.light.warning : Colors.light.primaryDeep;
  const soft = stage.done ? Colors.light.successSoft : stage.attention ? Colors.light.warningSoft : Colors.light.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${stage.title}. ${stage.status}`}
      onPress={stage.onPress}
      style={({ pressed }) => [s.stage, pressed && s.pressed]}
    >
      <View style={[s.stageIcon, { backgroundColor: soft }]}>
        <Ionicons name={stage.icon} size={18} color={ink} />
      </View>
      <View style={s.stageBody}>
        <Text style={s.stageTitle}>{stage.title}</Text>
        <Text numberOfLines={2} style={[s.stageStatus, stage.attention && s.stageStatusAttention]}>
          {stage.status}
        </Text>
      </View>
      {stage.amount ? <Text style={s.stageAmount}>{stage.amount}</Text> : null}
      <Ionicons name="chevron-forward" size={17} color={Colors.light.textMuted} />
    </Pressable>
  );
}

export default function ManageJobScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { publicId } = useLocalSearchParams<{ publicId: string }>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const job = useQuery({ queryKey: ['job', publicId], queryFn: () => jobsApi.detail(publicId), retry: 1 });
  // Money rows are optional on this screen: a job manager can see attendance but
  // not money, so a 403 here must not break the page.
  const earnings = useQuery({
    queryKey: ['job-earnings', publicId],
    queryFn: () => paymentsApi.jobEarnings(publicId),
    retry: false,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['job', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['jobs-mine'] });
    await queryClient.invalidateQueries({ queryKey: ['employer-summary'] });
    await queryClient.invalidateQueries({ queryKey: ['job-earnings', publicId] });
  };

  const cancelJob = () => {
    showAlert(en.jobs.cancelJob, en.jobs.cancelNote, [
      { text: en.common.cancel, style: 'cancel' },
      {
        text: en.jobs.cancelJob,
        style: 'destructive',
        onPress: () => {
          void jobsApi
            .cancel(publicId, 'Cancelled from the hiring partner app')
            .then(refresh)
            .catch((e: unknown) => showAlert(en.jobs.cancelJob, errorMessage(e)));
        },
      },
    ]);
  };

  const completeJob = () => {
    showAlert('Close this job', 'This closes the job for good once every day is approved and paid.', [
      { text: en.common.cancel, style: 'cancel' },
      {
        text: 'Close job',
        onPress: () => {
          setBusy(true);
          void attendanceApi
            .completeJob(publicId)
            .then(refresh)
            .catch((e: unknown) => showAlert('Close this job', errorMessage(e)))
            .finally(() => setBusy(false));
        },
      },
    ]);
  };

  const data: JobCard | undefined = job.data;
  const rows: EarningRow[] = pageRows(earnings.data);
  const unpaid = rows.filter((r) => r.paidAt == null);
  const unpaidPaise = unpaid.reduce((n, r) => n + r.amountPaise + (r.adjustmentPaise ?? 0), 0);
  const openSeats = data ? Math.max(0, data.headcountRequired - data.hiredCount) : 0;
  const cancellable = data ? ['OPEN', 'HIRING', 'FILLED'].includes(data.status) : false;
  const running = data?.status === 'IN_PROGRESS';

  const go = (pathname: string) =>
    router.push({ pathname, params: { publicId } } as never);

  const stages: Stage[] = data
    ? [
        {
          key: 'apps',
          icon: 'people-outline',
          title: 'Applications',
          status:
            openSeats === 0 && data.applicationCount > 0
              ? `All ${data.headcountRequired} seats filled — queue closed`
              : data.applicationCount > 0
                ? `${data.applicationCount} waiting for your decision`
                : 'No applications yet',
          attention: openSeats > 0 && data.applicationCount > 0,
          onPress: () => go('/employer/queue/[publicId]'),
        },
        {
          key: 'crew',
          icon: 'person-add-outline',
          title: 'Workers and attendance',
          status:
            openSeats > 0
              ? `${data.hiredCount} of ${data.headcountRequired} hired, ${openSeats} seat${openSeats === 1 ? '' : 's'} to fill`
              : `${data.hiredCount} hired · check in, check out, no-shows`,
          attention: openSeats > 0,
          done: openSeats === 0,
          onPress: () => go('/employer/attendance/[publicId]'),
        },
        {
          key: 'money',
          icon: 'time-outline',
          title: 'Hours and earnings',
          status: earnings.isError
            ? 'Open to approve the day'
            : unpaid.length > 0
              ? `${unpaid.length} day${unpaid.length === 1 ? '' : 's'} to approve`
              : rows.length > 0
                ? 'Every day approved and paid'
                : 'Nothing recorded yet',
          amount: unpaid.length > 0 ? rupees(unpaidPaise) : undefined,
          attention: unpaid.length > 0,
          done: rows.length > 0 && unpaid.length === 0,
          onPress: () => go('/employer/earnings/[publicId]'),
        },
        {
          key: 'payments',
          icon: 'card-outline',
          title: 'Payments for this job',
          status: 'Records, references and payouts for every worker',
          onPress: () => go('/employer/earnings/[publicId]'),
        },
        {
          key: 'close',
          icon: 'checkmark-done-outline',
          title: running ? 'Close the job' : 'Job status',
          status: running
            ? 'Everything settled? Close it so it stops showing as live'
            : `This job is ${data.status.toLowerCase().replace('_', ' ')}`,
          onPress: running ? completeJob : () => router.push('/employer/jobs'),
        },
      ]
    : [];

  return (
    <Screen
      title="Manage Job"
      headerLeft={<Button label={en.common.back} variant="ghost" size="md" onPress={() => router.back()} />}
      headerRight={
        data && cancellable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={en.jobs.moreActions}
            onPress={() => setMenuOpen((v) => !v)}
            style={({ pressed }) => [s.menuBtn, pressed && s.pressed]}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={Colors.light.primaryDeep} />
          </Pressable>
        ) : (
          <View />
        )
      }
    >
      {menuOpen ? (
        <View style={s.menu}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setMenuOpen(false);
              cancelJob();
            }}
            style={({ pressed }) => [s.menuRow, pressed && s.pressed]}
          >
            <Ionicons name="close-circle-outline" size={16} color={Colors.light.danger} />
            <Text style={s.menuLabel}>{en.jobs.cancelJob}</Text>
          </Pressable>
        </View>
      ) : null}

      {job.isLoading ? (
        <View style={s.loading}>
          <ActivityIndicator color={Colors.light.primary} />
        </View>
      ) : null}

      {job.isError ? (
        <View style={s.notice}>
          <Ionicons name="alert-circle" size={18} color={Colors.light.danger} />
          <Text style={s.noticeText}>{errorMessage(job.error)}</Text>
        </View>
      ) : null}

      {data ? (
        <>
          {/* ---------- header ---------- */}
          <View style={s.hero}>
            <View style={s.heroTop}>
              <Text numberOfLines={2} style={s.heroTitle}>
                {data.title}
              </Text>
              <StatusChip status={data.status} />
            </View>
            <View style={s.heroFacts}>
              <View style={s.heroFact}>
                <Ionicons name="calendar-outline" size={13} color="rgba(255,255,255,0.7)" />
                <Text style={s.heroFactText} numberOfLines={1}>
                  {data.startsOn === data.endsOn
                    ? formatDayLabel(data.startsOn)
                    : `${formatDayLabel(data.startsOn)} → ${formatDayLabel(data.endsOn)}`}
                </Text>
              </View>
              <View style={s.heroFact}>
                <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.7)" />
                <Text style={s.heroFactText} numberOfLines={1}>
                  {data.area?.name ? `${data.area.name}, ${data.city}` : data.city}
                </Text>
              </View>
              <View style={s.heroFact}>
                <Ionicons name="cash-outline" size={13} color="rgba(255,255,255,0.7)" />
                <Text style={s.heroFactText} numberOfLines={1}>
                  {data.payLabel}
                </Text>
              </View>
            </View>

            {/* ---------- hiring progress ---------- */}
            <View style={s.progressBlock}>
              <View style={s.progressTop}>
                <Text style={s.progressLabel}>
                  {`${data.hiredCount} / ${data.headcountRequired} workers hired`}
                </Text>
                <Text style={s.progressSub}>
                  {openSeats > 0 ? `${openSeats} seat${openSeats === 1 ? '' : 's'} remaining` : 'All seats filled'}
                </Text>
              </View>
              <View style={s.track}>
                <View
                  style={[
                    s.trackFill,
                    {
                      width: `${
                        data.headcountRequired > 0
                          ? Math.min(100, Math.round((data.hiredCount / data.headcountRequired) * 100))
                          : 0
                      }%`,
                    },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* ---------- the five stages ---------- */}
          <View style={s.stages}>{stages.map((stage) => <Row key={stage.key} stage={stage} />)}</View>

          {data.status === 'DRAFT' ? (
            <Button
              label={en.jobs.publish}
              variant="primary"
              size="lg"
              onPress={() => {
                void jobsApi
                  .publish(data.publicId)
                  .then(refresh)
                  .catch((e: unknown) => showAlert(en.jobs.publish, errorMessage(e)));
              }}
            />
          ) : null}

          {running ? (
            <Button
              label={busy ? 'Closing…' : 'Close job'}
              variant="outline"
              size="lg"
              onPress={completeJob}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  pressed: { opacity: State.pressedOpacity },
  loading: { paddingVertical: 40, alignItems: 'center' },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.tint,
    borderWidth: Border.hairline,
    borderColor: Colors.light.border,
  },
  menu: {
    borderRadius: Radius.md,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    overflow: 'hidden',
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.mid },
  menuLabel: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: Colors.light.danger },

  hero: {
    backgroundColor: Colors.light.primaryDeep,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: 12,
    ...Elevation.card,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  heroTitle: {
    flex: 1,
    fontFamily: Fonts.bodyBold,
    fontSize: 19,
    lineHeight: 25,
    color: Colors.light.onPrimary,
  },
  heroFacts: { gap: 6 },
  heroFact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroFactText: { flex: 1, fontFamily: Fonts.bodyMedium, fontSize: 12, color: 'rgba(255,255,255,0.82)' },

  progressBlock: { gap: 7, marginTop: 2 },
  progressTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  progressLabel: { fontFamily: Fonts.bodyBold, fontSize: 12.5, color: Colors.light.onPrimary },
  progressSub: { fontFamily: Fonts.bodySemi, fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  track: {
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  trackFill: { height: '100%', borderRadius: Radius.pill, backgroundColor: Colors.light.accent },

  stages: { gap: 10 },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  stageIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stageBody: { flex: 1, minWidth: 0, gap: 2 },
  stageTitle: { fontFamily: Fonts.bodyBold, fontSize: 13.5, color: Colors.light.text },
  stageStatus: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.textMuted },
  stageStatusAttention: { color: Colors.light.warning },
  stageAmount: { fontFamily: Fonts.bodyBold, fontSize: 12.5, color: Colors.light.primaryDeep },

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: Colors.light.dangerSoft,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  noticeText: { ...TypeScale.bodySm, flex: 1, color: Colors.light.danger },
});
