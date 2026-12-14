import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppError, errorMessage } from '@/api/client';
import { jobsApi, type JobCard } from '@/api/jobs';
import { PayLabel } from '@/components/marketplace';
import { EmptyState, SoftSurface } from '@/components/patterns';
import { Skeleton } from '@/components/motion';
import { Button, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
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
  TypeScale,
} from '@/constants/theme';
import { photoSourceForCategory } from '@/constants/jobPhotos';
import { activeMessages as en, useT } from '@/i18n';
import { formatDayLabel } from '@/lib/format';

/**
 * My jobs — the hiring partner's workspace.
 *
 * Four filters, one card per job, one action per card: Manage Job. Attendance,
 * applicants, earnings and payments used to be separate buttons on every card;
 * they now open from inside Manage Job, so the card answers "what is this job
 * doing" and nothing else.
 */

const LIVE_STATUSES = ['OPEN', 'HIRING', 'FILLED', 'IN_PROGRESS'];
const FINISHED_STATUSES = ['COMPLETED', 'CLOSED', 'CANCELLED', 'EXPIRED'];

type FilterKey = 'all' | 'live' | 'drafts' | 'completed';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'drafts', label: 'Drafts' },
  { key: 'completed', label: 'Completed' },
];

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Category thumbnail. A job has no photo of its own, so the category tile
 *  stands in — never a stock image pretending to be this job. */
function JobThumb({ job }: { job: JobCard }) {
  const photo = photoSourceForCategory(job.category.code ?? job.category.name);
  return (
    <View style={s.thumb}>
      {photo != null ? (
        <Image source={photo} style={s.thumbImg} resizeMode="cover" />
      ) : (
        <LinearGradient
          colors={[...Gradients.deep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
    </View>
  );
}

export default function EmployerJobsScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [banner, setBanner] = useState<string | null>(null);

  const mine = useQuery({ queryKey: ['jobs-mine'], queryFn: jobsApi.mine, retry: 1 });

  const showBanner = (message: string) => {
    setBanner(message);
    setTimeout(() => setBanner(null), 4000);
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['jobs-mine'] });
    await queryClient.invalidateQueries({ queryKey: ['jobs-feed'] });
    await queryClient.invalidateQueries({ queryKey: ['employer-summary'] });
  };

  const publish = async (publicId: string) => {
    try {
      await jobsApi.publish(publicId);
      await refresh();
    } catch (e) {
      if (e instanceof AppError && e.code === 'KYC_REQUIRED') {
        router.push('/employer/verify');
        return;
      }
      showBanner(errorMessage(e));
    }
  };

  const removeDraft = (publicId: string) => {
    void jobsApi
      .remove(publicId)
      .then(refresh)
      .catch((e: unknown) => showBanner(errorMessage(e)));
  };

  const all = mine.data ?? [];
  const today = todayIso();

  const needsYou = useMemo(
    () =>
      all.filter(
        (j) =>
          LIVE_STATUSES.includes(j.status) &&
          (j.status === 'IN_PROGRESS' ||
            (j.hiredCount < j.headcountRequired && j.applicationCount > 0) ||
            (j.hiredCount < j.headcountRequired && j.startsOn <= today)),
      ),
    [all, today],
  );

  const byFilter = useMemo(() => {
    const live = all.filter((j) => LIVE_STATUSES.includes(j.status));
    const drafts = all.filter((j) => j.status === 'DRAFT');
    const completed = all.filter((j) => FINISHED_STATUSES.includes(j.status));
    const urgent = (j: JobCard) => (needsYou.some((n) => n.publicId === j.publicId) ? 0 : 1);
    const sorted = (list: JobCard[]) =>
      [...list].sort((a, b) => urgent(a) - urgent(b) || a.startsOn.localeCompare(b.startsOn));
    return {
      all: sorted([...live, ...drafts, ...completed]),
      live: sorted(live),
      drafts: sorted(drafts),
      completed: sorted(completed),
    };
  }, [all, needsYou]);

  const counts = {
    all: all.length,
    live: all.filter((j) => LIVE_STATUSES.includes(j.status)).length,
    drafts: all.filter((j) => j.status === 'DRAFT').length,
    completed: all.filter((j) => FINISHED_STATUSES.includes(j.status)).length,
  };

  const openJob = (job: JobCard) =>
    router.push(`/employer/job/${job.publicId}` as never);

  const visible = byFilter[filter];

  return (
    <Screen
      title={en.jobs.myJobs}
      tab="opportunities"
      headerLeft={<View />}
      headerSub={<Text style={s.headSub}>Manage and track all your jobs.</Text>}
      headerRight={<Button label="New" variant="primary" size="md" onPress={() => router.push('/employer/post')} />}
    >
      {/* ---------- filters ---------- */}
      <View style={s.filters}>
        {FILTERS.map((f) => {
          const on = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [s.filterPill, on && s.filterPillOn, pressed && s.pressed]}
            >
              <Text style={[s.filterLabel, on && s.filterLabelOn]} numberOfLines={1}>
                {f.label}
                {counts[f.key] > 0 ? ` ${counts[f.key]}` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {banner ? (
        <View style={s.notice}>
          <Ionicons name="alert-circle" size={IconSize.md} color={Colors.light.danger} />
          <Text style={s.noticeText}>{banner}</Text>
        </View>
      ) : null}

      {mine.isError ? (
        <View style={s.notice}>
          <Ionicons name="alert-circle" size={IconSize.md} color={Colors.light.danger} />
          <Text style={s.noticeText}>{errorMessage(mine.error)}</Text>
        </View>
      ) : null}

      {mine.isLoading ? (
        <View style={{ gap: 12 }}>
          <Skeleton width="100%" height={168} radius={18} />
          <Skeleton width="100%" height={168} radius={18} />
        </View>
      ) : null}

      {!mine.isLoading && visible.length === 0 ? (
        <SoftSurface>
          <EmptyState
            icon="briefcase-outline"
            title={
              filter === 'all'
                ? en.jobs.mineEmpty
                : filter === 'drafts'
                  ? 'No drafts. Every job you start is published.'
                  : filter === 'live'
                    ? 'No live jobs right now.'
                    : 'Nothing finished yet.'
            }
          />
        </SoftSurface>
      ) : null}

      {visible.map((job) => {
        const openSeats = Math.max(0, job.headcountRequired - job.hiredCount);
        const urgent = needsYou.some((j) => j.publicId === job.publicId);
        const dates =
          job.startsOn === job.endsOn
            ? formatDayLabel(job.startsOn)
            : `${formatDayLabel(job.startsOn)} → ${formatDayLabel(job.endsOn)}`;

        if (job.status === 'DRAFT') {
          return (
            <View key={job.publicId} style={s.card}>
              <View style={s.draftTop}>
                <View style={s.grow}>
                  <Text numberOfLines={2} style={s.title}>
                    {job.title}
                  </Text>
                  <Text numberOfLines={2} style={s.meta}>
                    {`Draft, not visible to workers yet · ${dates}`}
                  </Text>
                </View>
                <StatusChip status={job.status} />
              </View>
              <View style={s.factRow}>
                <PayLabel label={job.payLabel} />
                <Text style={s.fact}>
                  {`${job.headcountRequired} worker${job.headcountRequired === 1 ? '' : 's'} needed`}
                </Text>
              </View>
              <View style={s.actions}>
                <View style={s.grow}>
                  <Button
                    label={en.jobs.deleteDraft}
                    variant="outline"
                    size="md"
                    onPress={() => removeDraft(job.publicId)}
                  />
                </View>
                <View style={s.grow}>
                  <Button
                    label={en.jobs.publish}
                    variant="primary"
                    size="md"
                    onPress={() => void publish(job.publicId)}
                  />
                </View>
              </View>
            </View>
          );
        }

        return (
          <View key={job.publicId} style={[s.card, urgent && s.cardUrgent]}>
            <View style={s.cardTop}>
              <JobThumb job={job} />
              <View style={s.head}>
                <View style={s.titleRow}>
                  <Text numberOfLines={2} style={s.title}>
                    {job.title}
                  </Text>
                  <StatusChip status={job.status} />
                </View>
                <Text numberOfLines={1} style={s.meta}>
                  {dates}
                </Text>
                <View style={s.metaRow}>
                  <Ionicons name="location-outline" size={12} color={Colors.light.textMuted} />
                  <Text numberOfLines={1} style={s.meta}>
                    {job.area?.name ? `${job.area.name}, ${job.city}` : job.city}
                  </Text>
                </View>
              </View>
            </View>

            <View style={s.facts}>
              <View style={s.factCol}>
                <Text style={s.factLabel}>HIRED</Text>
                <Text style={s.factValue}>{`${job.hiredCount} / ${job.headcountRequired}`}</Text>
              </View>
              <View style={s.factDivider} />
              <View style={s.factCol}>
                <Text style={s.factLabel}>SEATS LEFT</Text>
                <Text style={[s.factValue, openSeats > 0 && s.factValueOpen]}>{openSeats}</Text>
              </View>
              <View style={s.factDivider} />
              <View style={s.factCol}>
                <Text style={s.factLabel}>APPLIED</Text>
                <Text style={s.factValue}>{job.applicationCount}</Text>
              </View>
              <View style={s.factDivider} />
              <View style={[s.factCol, s.factPay]}>
                <Text style={s.factLabel}>PAY</Text>
                <PayLabel label={job.payLabel} />
              </View>
            </View>

            {urgent ? (
              <View style={s.urge}>
                <Ionicons name="flash" size={11} color={Colors.light.accentInk} />
                <Text numberOfLines={1} style={s.urgeText}>
                  {job.status === 'IN_PROGRESS'
                    ? 'Shift running — approve the day when it ends'
                    : job.applicationCount > 0
                      ? `${job.applicationCount} application${job.applicationCount === 1 ? '' : 's'} to review`
                      : `${openSeats} seat${openSeats === 1 ? '' : 's'} still to fill`}
                </Text>
              </View>
            ) : null}

            {job.status === 'CANCELLED' && job.cancelReason ? (
              <Text numberOfLines={2} style={s.cancelReason}>
                {job.cancelReason}
              </Text>
            ) : null}

            <Button label="Manage Job" variant="primary" size="md" onPress={() => openJob(job)} />
          </View>
        );
      })}

    </Screen>
  );
}

const s = StyleSheet.create({
  grow: { flex: 1 },
  pressed: { opacity: State.pressedOpacity },
  headSub: {
    ...TypeScale.caption,
    marginTop: Spacing.half,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },

  /* ---------- filters ---------- */
  filters: { flexDirection: 'row', gap: 8 },
  filterPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.card,
    borderWidth: Border.hairline,
    borderColor: Colors.light.border,
  },
  filterPillOn: { backgroundColor: Colors.light.primaryDeep, borderColor: Colors.light.primaryDeep },
  filterLabel: { fontFamily: Fonts.bodySemi, fontSize: 11.5, color: Colors.light.primaryDeep },
  filterLabelOn: { color: '#FFFFFF' },

  /* ---------- card ---------- */
  card: {
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: 10,
    ...Elevation.card,
  },
  cardUrgent: { borderColor: Colors.light.accent },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.mid },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.light.primaryDeep,
  },
  thumbImg: { width: '100%', height: '100%' },
  head: { flex: 1, minWidth: 0, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  title: { ...TypeScale.section, flex: 1, fontFamily: Fonts.bodyBold, color: Colors.light.text },
  meta: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.textMuted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  draftTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  factRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  fact: { ...TypeScale.caption, fontFamily: Fonts.bodySemi, color: Colors.light.textMuted },

  /* ---------- the four numbers ---------- */
  facts: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.tint,
    borderRadius: Radius.md,
    paddingVertical: 8,
  },
  factCol: { flex: 1, alignItems: 'center', gap: 1 },
  factPay: { flex: 1.15 },
  factLabel: { fontFamily: Fonts.bodyBold, fontSize: 8, letterSpacing: 0.7, color: Colors.light.textMuted },
  factValue: { fontFamily: Fonts.bodyBold, fontSize: 13, color: Colors.light.primaryDeep },
  factValueOpen: { color: Colors.light.accentInk },
  factDivider: {
    width: Border.hairline,
    alignSelf: 'stretch',
    backgroundColor: Colors.light.border,
    marginVertical: 4,
  },

  urge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentTint,
  },
  urgeText: { flex: 1, fontFamily: Fonts.bodySemi, fontSize: 11, color: Colors.light.accentInk },

  cancelReason: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.danger },

  actions: { flexDirection: 'row', gap: Spacing.two },

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: Colors.light.dangerSoft,
    borderWidth: Border.thin,
    borderColor: Colors.light.dangerSoft,
    borderRadius: Radius.lg,
    padding: Spacing.mid,
  },
  noticeText: { ...TypeScale.label, flex: 1, color: Colors.light.danger },
});
