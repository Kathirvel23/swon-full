import { useQueries, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { applicationsApi, type CrewMember } from '@/api/applications';
import { jobsApi } from '@/api/jobs';
import { FormationAvatars } from '@/components/marketplace';
import { Enter, Skeleton, SkeletonLines } from '@/components/motion';
import { EmptyState, SoftSurface } from '@/components/patterns';
import { Card, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import {
  Border,
  Colors,
  Fonts,
  Gradients,
  IconSize,
  Radius,
  Spacing,
  Type,
  TypeScale,
} from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { formatDayLabel } from '@/lib/format';

/**
 * Host "Workers" tab (Navy + Mint): everyone hired, aggregated across your
 * recent jobs via the existing crew roster endpoint.
 *
 * One navy initials disc per row, a quiet two-column metric block and mint
 * skill tags. Queries, aggregation and ordering are untouched.
 */

/** Initials disc on the navy brand field. */
function GradientAvatar({ name }: { name: string }) {
  useT();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase();
  return (
    <LinearGradient
      colors={[...Gradients.teal]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      accessibilityLabel={name}
      style={styles.avatar}
    >
      <Text style={styles.avatarText}>{initials}</Text>
    </LinearGradient>
  );
}

/** Inline KYC marker — verified ink, or the pending tone. */
function KycIndicator({ verified }: { verified: boolean }) {
  useT();
  return (
    <View accessibilityLabel={verified ? 'KYC verified' : 'KYC pending'} style={styles.kyc}>
      <Ionicons
        name={verified ? 'checkmark-circle' : 'time-outline'}
        size={IconSize.sm}
        color={verified ? Colors.light.success : Colors.light.warning}
      />
      <Text style={[styles.kycText, { color: verified ? Colors.light.success : Colors.light.warning }]}>
        {verified ? 'KYC' : 'KYC pending'}
      </Text>
    </View>
  );
}

/** Metric cell — value on top, quiet label beneath. */
function StatBox({ value, label }: { value: string; label: string }) {
  useT();
  return (
    <View style={styles.stat}>
      <Text numberOfLines={1} style={styles.statValue}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

export default function HostWorkersScreen() {
  useT();
  const mine = useQuery({ queryKey: ['jobs-mine'], queryFn: jobsApi.mine, retry: 1 });

  const jobsWithCrew = (mine.data ?? []).filter((j) => j.hiredCount > 0).slice(0, 6);
  const crews = useQueries({
    queries: jobsWithCrew.map((j) => ({
      queryKey: ['crew', j.publicId],
      queryFn: () => applicationsApi.roster(j.publicId),
      retry: 1,
    })),
  });

  const stillLoading = mine.isPending || crews.some((q) => q.isPending);
  const byWorker = new Map<string, CrewMember>();
  for (const q of crews) {
    for (const it of q.data?.items ?? []) byWorker.set(it.worker.publicId, it);
  }
  const members = [...byWorker.values()];

  return (
    <Screen
      title={en.shell.workersTitle}
      tab="workers"
      headerSub={
        <Text numberOfLines={1} style={styles.headSub}>
          {`${members.length} hired`}
        </Text>
      }
    >
      {stillLoading && members.length === 0 ? (
        <>
          {[0, 1, 2].map((i) => (
            <SoftSurface key={`worker-skel-${i}`} padding={Spacing.three} style={styles.card}>
              <View style={styles.row}>
                <Skeleton width={48} height={48} radius={Radius.pill} />
                <View style={styles.rowMain}>
                  <Skeleton width="60%" height={16} />
                  <Skeleton width="45%" height={12} />
                  <SkeletonLines lines={2} />
                </View>
              </View>
            </SoftSurface>
          ))}
        </>
      ) : null}

      {!stillLoading && members.length === 0 ? (
        <SoftSurface>
          <EmptyState icon="people-outline" title={en.shell.workersEmpty} />
        </SoftSurface>
      ) : null}

      {members.length === 0 ? null : (
        <Card title={`Flock · ${members.length}`}>
          <FormationAvatars names={members.map((m) => m.worker.fullName)} />
          <Text style={styles.hint}>Tap a worker’s skills and trust markers below.</Text>
        </Card>
      )}

      {members.map((m, index) => {
        const rating =
          m.worker.ratingsCount > 0 ? (m.worker.avgRatingMilli / 1000).toFixed(1) : null;
        return (
          <Enter key={m.publicId} delay={Math.min(index, 6) * 60}>
            <SoftSurface padding={Spacing.three} style={styles.card}>
              <View style={styles.row}>
                <GradientAvatar name={m.worker.fullName} />
                <View style={styles.rowMain}>
                  <View style={styles.nameRow}>
                    <Text numberOfLines={1} style={styles.name}>
                      {m.worker.fullName}
                    </Text>
                    <KycIndicator verified={m.worker.kycBadge} />
                  </View>
                  <View style={styles.metaRow}>
                    <Text numberOfLines={1} style={styles.meta}>
                      {`${m.worker.ratingsCount} ratings · Hired ${formatDayLabel(
                        m.hiredAt.slice(0, 10),
                      )}`}
                    </Text>
                    <View style={styles.rating}>
                      <Ionicons name="star" size={IconSize.xs} color={Colors.light.amber} />
                      <Text style={styles.ratingText}>
                        {rating ?? (m.worker.ratingsCount > 0 ? '—' : 'New')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.statGrid}>
                    <StatBox value={rating ?? '—'} label="rating" />
                    <StatBox value={String(m.worker.ratingsCount)} label="ratings" />
                    <StatBox
                      value={m.worker.experienceYears != null ? `${m.worker.experienceYears} yrs` : '—'}
                      label="experience"
                    />
                  </View>

                  <View style={styles.skills}>
                    {m.worker.skills.slice(0, 6).map((sk) => (
                      <View key={sk.skillId} style={styles.skillPill}>
                        <Text numberOfLines={1} style={styles.skillPillText}>
                          {sk.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
                <StatusChip status={m.status} size="sm" />
              </View>
            </SoftSurface>
          </Enter>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headSub: {
    ...TypeScale.caption,
    marginTop: Spacing.half,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  hint: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
  },
  /** Layout only — SoftSurface supplies the face, edge, radius and shadow. */
  card: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.mid,
    alignItems: 'flex-start',
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.one,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.onPrimary,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  name: {
    ...Type.cardTitle,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
    flexShrink: 1,
  },
  kyc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
  },
  kycText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  meta: {
    ...TypeScale.caption,
    flexShrink: 1,
    color: Colors.light.textMuted,
    fontFamily: Fonts.bodySemi,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
    flexShrink: 0,
  },
  ratingText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.text,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.half,
  },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: 2,
    backgroundColor: Colors.light.background,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.sm,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.mid,
  },
  statValue: {
    ...TypeScale.label,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.text,
  },
  statLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },
  skills: {
    flexDirection: 'row',
    gap: Spacing.one,
    flexWrap: 'wrap',
    marginTop: Spacing.half,
  },
  skillPill: {
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
    maxWidth: '100%',
  },
  skillPillText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.accentInk,
  },
});
