import { Ionicons } from '@expo/vector-icons';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { pageRows, paymentsApi, type EarningRow } from '@/api/attendance';
import { jobsApi, type JobCard } from '@/api/jobs';
import { MoneyDisplay, PayLabel, SeatDots } from '@/components/marketplace';
import { Timeline } from '@/components/feedback';
import { Skeleton, SkeletonLines } from '@/components/motion';
import { EmptyState, SectionHeading, SoftSurface } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Avatar, StatusChip } from '@/components/ui';
import {
  Border,
  Colors,
  Elevation,
  Fonts,
  Gradients,
  IconSize,
  Radius,
  Spacing,
  State,
  Type,
  TypeScale,
} from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { rupees } from '@/lib/format';

/**
 * Host "Payments" tab (Navy + Mint): the ready-to-approve money card, worker
 * rows with their approve CTA, the payment-to-record card that deep-links into
 * the per-job payouts ledger, hold/settled states, a recent list and the
 * payment-progress timeline.
 *
 * V1 is RECORD-ONLY: approving and recording hit the same endpoints as before
 * (Idempotency-Key inside paymentsApi) — no gateway, no money moves.
 */

type JobEarning = { job: JobCard; earning: EarningRow };

/** One ledger row: worker, amount + when, status chip. */
function EarningRowLine({ item, onPress }: { item: JobEarning; onPress?: () => void }) {
  const { earning } = item;
  const name = earning.worker?.fullName ?? earning.job.title;
  const when = earning.paidAt
    ? `Paid ${new Date(earning.paidAt).toLocaleDateString('en-IN')}`
    : earning.approvedAt
      ? `Approved ${new Date(earning.approvedAt).toLocaleDateString('en-IN')}`
      : earning.job.title;
  const body = (
    <>
      <Avatar name={name} size={40} />
      <View style={s.lrMain}>
        <Text numberOfLines={1} style={s.lrTitle}>
          {`${rupees(earning.amountPaise + earning.adjustmentPaise)} · ${name}`}
        </Text>
        <Text numberOfLines={1} style={s.lrSub}>
          {`${when} · ${en.payments.minutes}: ${earning.attendanceMinutes}`}
        </Text>
      </View>
      <StatusChip status={earning.status} size="sm" />
    </>
  );
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}. ${en.shell.paymentsCta}`}
        onPress={onPress}
        style={({ pressed }) => [s.listRow, pressed && s.pressed]}
      >
        {body}
      </Pressable>
    );
  }
  return <View style={s.listRow}>{body}</View>;
}

export default function HostPaymentsScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const mine = useQuery({ queryKey: ['jobs-mine'], queryFn: jobsApi.mine, retry: 1 });
  const jobs = useMemo(() => mine.data ?? [], [mine.data]);

  /** earnings only exist on staffed Opportunities — same cache keys the
   *  per-job ledger uses, so both screens stay in sync after a mutation. */
  const staffed = useMemo(() => jobs.filter((j) => j.hiredCount > 0), [jobs]);
  const earningLists = useQueries({
    queries: staffed.map((j) => ({
      queryKey: ['job-earnings', j.publicId],
      queryFn: () => paymentsApi.jobEarnings(j.publicId),
      retry: 1,
    })),
  });

  const all: JobEarning[] = [];
  earningLists.forEach((q, i) => {
    const job = staffed[i];
    if (!job) return;
    pageRows(q.data).forEach((earning) => all.push({ job, earning }));
  });

  const eligible = all.filter((r) => r.earning.status === 'ELIGIBLE');
  const approved = all.filter((r) => r.earning.status === 'APPROVED');
  const paid = all.filter((r) => r.earning.status === 'PAID' || r.earning.paidAt != null);
  const held = all.filter((r) => r.earning.status === 'ON_HOLD' || r.earning.status === 'FAILED');
  const eligiblePaise = eligible.reduce((a, r) => a + r.earning.amountPaise + r.earning.adjustmentPaise, 0);
  const approvedPaise = approved.reduce((a, r) => a + r.earning.amountPaise + r.earning.adjustmentPaise, 0);
  const loading = mine.isPending || earningLists.some((q) => q.isPending);

  const recent = all
    .filter((r) => r.earning.paidAt != null || ['PAID', 'ON_HOLD', 'FAILED'].includes(r.earning.status))
    .sort((a, b) => (b.earning.paidAt ?? '').localeCompare(a.earning.paidAt ?? ''))
    .slice(0, 8);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['job-earnings'] });
  };

  const approveAll = () => {
    if (eligible.length === 0) {
      showAlert(en.payments.approveEarnings, en.payments.empty);
      return;
    }
    void paymentsApi
      .approve(eligible.map((r) => r.earning.publicId))
      .then((res) => {
        showAlert(en.payments.approveEarnings, en.payments.approved(res.approved));
        return invalidate();
      })
      .catch((e: unknown) => showAlert(en.payments.approveEarnings, errorMessage(e)));
  };

  const openLedger = (publicId: string) =>
    router.push(`/employer/earnings/${publicId}` as never);

  const firstApprovedJob = approved[0]?.job ?? null;
  const firstEligibleJob = eligible[0]?.job ?? null;
  const jobTitles = [...new Set(all.map((r) => r.job.title))].slice(0, 2).join(' · ');

  const settled = all.length > 0 && eligible.length === 0 && approved.length === 0;

  const timeline = [
    {
      label: en.payments.step1Title,
      time: en.payments.step1Sub,
      state: (all.length > 0 ? 'done' : 'current') as 'done' | 'current' | 'future',
    },
    {
      label: en.payments.step2Title,
      time: en.payments.step2Sub,
      state: (eligible.length > 0
        ? 'current'
        : approved.length + paid.length > 0
          ? 'done'
          : 'future') as 'done' | 'current' | 'future',
    },
    {
      label: en.payments.pendingTitle,
      time: 'Host pays outside SWON — no gateway in V1',
      state: (approved.length > 0 ? 'current' : paid.length > 0 ? 'done' : 'future') as
        | 'done'
        | 'current'
        | 'future',
    },
    {
      label: 'Recorded → Paid ✓',
      time: 'Reference stored, TrustScore updated',
      state: (paid.length > 0 ? 'done' : 'future') as 'done' | 'current' | 'future',
    },
  ];

  return (
    <Screen title={en.shell.paymentsTitle} tab="payments">
      <Text style={s.pageSub}>{en.payments.approvedEmpty}</Text>

      {loading ? (
        <>
          {[0, 1, 2].map((i) => (
            <SoftSurface key={`payment-skel-${i}`} padding={Spacing.three} style={s.card}>
              <Skeleton width="70%" height={18} />
              <Skeleton width="45%" height={14} />
              <SkeletonLines lines={3} />
              <Skeleton width="100%" height={44} radius={Radius.md} />
            </SoftSurface>
          ))}
        </>
      ) : null}
      {!mine.isPending && jobs.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title={en.shell.paymentsTitle}
          message={en.shell.paymentsEmpty}
          actionLabel={en.jobs.postJob}
          onAction={() => router.push('/employer/post')}
        />
      ) : null}

      {/* ---- state A: ready to approve ---- */}
      {eligible.length > 0 && firstEligibleJob ? (
        <>
          <LinearGradient
            colors={[Colors.light.accentTint, Colors.light.card]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.readyCard}
          >
            <Text style={s.kickerGreen}>READY TO APPROVE</Text>
            <View style={s.heroRow}>
              <MoneyDisplay amountPaise={eligiblePaise} size="lg" />
              <View style={s.pillNeutral}>
                <Text style={s.pillNeutralText}>{`${eligible.length} earnings`}</Text>
              </View>
            </View>
            <Text numberOfLines={2} style={s.heroNote}>
              {jobTitles || en.payments.empty}
            </Text>
          </LinearGradient>

          <View style={s.list}>
            {eligible.map((r) => (
              <EarningRowLine key={r.earning.publicId} item={r} />
            ))}
          </View>

          <View style={s.asideNote}>
            <Text style={s.asideText}>
              Approving confirms hours worked. SWON doesn&apos;t move money — you pay workers your usual
              way, then record it.
            </Text>
          </View>

          <Button
            label={`${en.payments.approveEarnings} · ${rupees(eligiblePaise)}`}
            variant="primary"
            onPress={approveAll}
          />
        </>
      ) : null}

      {/* ---- state B: payment to record (V1 — recorded, never moved) ---- */}
      {approved.length > 0 && firstApprovedJob ? (
        <>
          <LinearGradient
            colors={[...Gradients.deep]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.recordCard}
          >
            <Text style={s.kickerDark}>PAYMENT TO RECORD</Text>
            <View style={s.heroRow}>
              <Text accessibilityLabel={rupees(approvedPaise)} style={s.amountOnDark}>
                {rupees(approvedPaise)}
              </Text>
              <View style={s.pillMint}>
                <Text style={s.pillMintText}>{`${approved.length} earnings`}</Text>
              </View>
            </View>
            <Text style={s.recordNote}>Approved · awaiting your record (paid outside SWON)</Text>
            <Button
              label={en.payments.markPaid}
              variant="secondary"
              onPress={() => openLedger(firstApprovedJob.publicId)}
            />
          </LinearGradient>

          <View style={s.list}>
            {approved.slice(0, 4).map((r) => (
              <EarningRowLine
                key={r.earning.publicId}
                item={r}
                onPress={() => openLedger(r.job.publicId)}
              />
            ))}
          </View>
        </>
      ) : null}

      {/* ---- state C: all settled ---- */}
      {settled ? (
        <View style={s.stateBox}>
          <View style={s.stateArt}>
            <Ionicons name="checkmark" size={IconSize.display} color={Colors.light.success} />
          </View>
          <Text style={s.stateTitle}>All settled ✓</Text>
          <Text style={s.stateDesc}>
            {`${paid.length} recorded · nothing waiting. Workers see "Paid" the moment you record.`}
          </Text>
          <Button label={en.common.retry} variant="outline" onPress={() => void invalidate()} />
        </View>
      ) : null}

      {/* ---- hold state ---- */}
      {held.length > 0 ? (
        <View style={s.holdNote}>
          <Ionicons name="pause-circle" size={IconSize.md} color={Colors.light.warningInk} />
          <Text style={s.holdText}>
            {`${held.length} earning(s) on hold — an admin review is blocking the record step.`}
          </Text>
        </View>
      ) : null}

      {/* ---- recent / paid ---- */}
      {recent.length > 0 ? (
        <View style={s.block}>
          <SectionHeading title="Recent" />
          <View style={s.list}>
            {recent.map((r) => (
              <EarningRowLine key={r.earning.publicId} item={r} />
            ))}
          </View>
        </View>
      ) : null}

      {!loading && all.length === 0 && jobs.length > 0 ? (
        <EmptyState
          icon="cash-outline"
          title={en.payments.emptyTitle}
          message={en.payments.empty}
        />
      ) : null}

      {/* ---- opportunities → the per-job payouts ledger ---- */}
      <View style={s.block}>
        <SectionHeading title={en.jobs.myJobs} />
        {mine.isError ? <Text style={s.error}>{errorMessage(mine.error)}</Text> : null}
        {jobs.map((j) => (
          <SoftSurface key={j.publicId} padding={Spacing.three} style={s.card}>
            <View style={s.cardHead}>
              <StatusChip status={j.status} size="sm" />
              <Text numberOfLines={1} style={s.title}>
                {j.title}
              </Text>
            </View>
            <View style={s.cardRow}>
              <SeatDots taken={j.hiredCount} total={j.headcountRequired} />
              <PayLabel label={j.payLabel} size="sm" />
            </View>
            <Text style={s.meta}>{en.shell.seatsShort(j.hiredCount, j.headcountRequired)}</Text>
            <Button
              label={en.shell.paymentsCta}
              variant={j.hiredCount > 0 ? 'primary' : 'outline'}
              onPress={() => openLedger(j.publicId)}
            />
          </SoftSurface>
        ))}
      </View>

      {/* ---- payment progress ---- */}
      <View style={s.block}>
        <SectionHeading title="How payments work" />
        <SoftSurface padding={Spacing.three} style={s.timelineCard}>
          <Timeline items={timeline} />
          <Text style={s.timelineNote}>
            SWON tracks the record — money moves your usual way (no gateway in V1).
          </Text>
        </SoftSurface>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  pressed: {
    opacity: State.pressedOpacity,
  },
  block: {
    gap: Spacing.mid,
  },
  error: {
    ...Type.secondary,
    color: Colors.light.danger,
  },
  pageSub: {
    ...Type.secondary,
    color: Colors.light.textMuted,
  },

  // --- state A: ready to approve ---
  readyCard: {
    gap: Spacing.two,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  kickerGreen: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 1.2,
    color: Colors.light.success,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  pillNeutral: {
    backgroundColor: Colors.light.surface,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  pillNeutralText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  heroNote: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },

  // --- state B: payment to record (navy card) ---
  recordCard: {
    gap: Spacing.mid,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.lift,
  },
  kickerDark: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 1.2,
    color: Colors.light.onPrimarySoft,
  },
  amountOnDark: {
    ...TypeScale.heroAmount,
    fontFamily: Fonts.display,
    letterSpacing: -0.6,
    color: Colors.light.onPrimary,
  },
  /** mint fill carries navy ink (12.86:1) — never white on mint */
  pillMint: {
    backgroundColor: Colors.light.accentSoft,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  pillMintText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.onAccent,
  },
  recordNote: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.onPrimarySoft,
  },

  // --- aside note ---
  asideNote: {
    backgroundColor: Colors.light.background,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.mid,
  },
  asideText: {
    ...Type.secondary,
    color: Colors.light.textMuted,
  },

  // --- state C: settled ---
  stateBox: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.three,
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    ...Elevation.card,
  },
  stateArt: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    ...Type.titleSm,
    color: Colors.light.text,
  },
  stateDesc: {
    ...Type.secondary,
    color: Colors.light.textMuted,
    textAlign: 'center',
    maxWidth: 260,
  },

  // --- hold state ---
  holdNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.warningSoft,
    borderWidth: Border.thin,
    borderColor: Colors.light.warningSoft,
    borderRadius: Radius.md,
    padding: Spacing.mid,
  },
  holdText: {
    ...Type.secondary,
    flex: 1,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.warningInk,
  },

  // --- list rows ---
  list: {
    gap: Spacing.two,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: Spacing.mid,
    ...Elevation.card,
  },
  lrMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  lrTitle: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  lrSub: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },

  // --- timeline ---
  timelineCard: {
    gap: Spacing.mid,
  },
  timelineNote: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },

  // --- opportunity cards (existing ledger entry points) ---
  /** Layout only — SoftSurface supplies the face, edge, radius and shadow. */
  card: {
    gap: Spacing.two,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    ...Type.cardTitle,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
    flex: 1,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  meta: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
  },
});
