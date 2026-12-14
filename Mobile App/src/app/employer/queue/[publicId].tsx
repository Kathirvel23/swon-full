import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AppError, errorMessage } from '@/api/client';
import { applicationsApi, idemKey, type DecisionAction, type QueueItem } from '@/api/applications';
import { SeatDots } from '@/components/marketplace';
import { Enter } from '@/components/motion';
import { EmptyState, SegmentedTabs } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Chip, IconButton, SearchBar, StatusChip } from '@/components/ui';
import {
  Border,
  Colors,
  Control,
  Elevation,
  Fonts,
  Gradients,
  IconSize,
  Radius,
  Spacing,
  TypeScale,
  statusColors,
} from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { formatDayLabel } from '@/lib/format';

/**
 * V3 application queue (prototype #e-queue) + crew tab.
 *
 * Presentation pass (Navy + Mint): the two tab Buttons became the shared
 * SegmentedTabs control, the header back button lost its on-brand (white on
 * canvas) treatment, the worker card leads with one identity row + status chip
 * and puts rating/applied in a single aligned facts strip instead of four loose
 * pills, and the empty states use the shared EmptyState. Search, filters, the
 * decision mutations and every Idempotency-Key are untouched.
 */

type QueueFilter = 'all' | 'new' | 'shortlisted' | 'conflicts';

/**
 * Pastel frame for a colour pair — same 62% mix `StatusChip` uses, so the
 * conflict row's border is derived from a theme colour (no new hex).
 */
function pastelBorder(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  const mix = (c: number) => Math.round(c + (255 - c) * 0.62);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Initials disc on the brand navy gradient (.w-card .avatar). */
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
      style={s.avatar}
    >
      <Text style={s.avatarText}>{initials}</Text>
    </LinearGradient>
  );
}

/** Inline KYC indicator — green check when verified, amber clock when pending. */
function KycIndicator({ verified }: { verified: boolean }) {
  useT();
  return (
    <View accessibilityLabel={verified ? 'KYC verified' : 'KYC pending'} style={s.kyc}>
      <Ionicons
        name={verified ? 'checkmark-circle' : 'time-outline'}
        size={13}
        color={verified ? Colors.light.success : Colors.light.warning}
      />
      <Text style={[s.kycText, { color: verified ? Colors.light.success : Colors.light.warningInk }]}>
        {verified ? 'KYC' : 'KYC pending'}
      </Text>
    </View>
  );
}

/** Aligned facts cell — value over its label, one strip per card. */
function StatBox({ value, label }: { value: string; label: string }) {
  useT();
  return (
    <View style={s.stat}>
      <Text numberOfLines={1} style={s.statValue}>
        {value}
      </Text>
      <Text numberOfLines={1} style={s.statLabel}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Muted trust summary for a candidate — built only from fields the queue
 * payload actually carries (`kycBadge`, `jobsDoneCount`, rating + count).
 * The rating segment is omitted until the worker has one; nothing is invented.
 */
function TrustLine({
  verified,
  jobsDone,
  avgRatingMilli,
  ratingsCount,
}: {
  verified: boolean;
  jobsDone: number;
  avgRatingMilli: number;
  ratingsCount: number;
}) {
  useT();
  const parts = [
    verified ? en.apps.kycVerified : en.apps.kycPending,
    en.apps.jobsDone(jobsDone),
    ratingsCount > 0 ? en.apps.ratingLabel(avgRatingMilli, ratingsCount) : null,
  ].filter((part): part is string => part != null);
  return (
    <View accessibilityLabel={parts.join(', ')} style={s.trust}>
      <Ionicons
        name={verified ? 'shield-checkmark' : 'shield-outline'}
        size={IconSize.xs}
        color={verified ? Colors.light.accentInk : Colors.light.warningInk}
      />
      <Text numberOfLines={2} style={s.trustText}>
        {parts.join(' · ')}
      </Text>
    </View>
  );
}

/** Soft red conflict row derived from statusColors('REJECTED'). */
function ConflictRow({ message }: { message: string }) {
  useT();
  const tone = statusColors('REJECTED');
  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel={message}
      style={[s.conflict, { backgroundColor: tone.bg, borderColor: pastelBorder(tone.fg) }]}
    >
      <Ionicons name="alert-circle" size={16} color={Colors.light.danger} />
      <Text style={s.conflictText}>{message}</Text>
    </View>
  );
}

export default function EmployerQueueScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { publicId } = useLocalSearchParams<{ publicId: string }>();
  const [tab, setTab] = useState<'queue' | 'crew'>('queue');
  const [releaseFor, setReleaseFor] = useState<string | null>(null);
  const [releaseReason, setReleaseReason] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<QueueFilter>('all');

  const queue = useQuery({
    queryKey: ['queue', publicId],
    queryFn: () => applicationsApi.queue(String(publicId)),
    retry: 1,
    enabled: tab === 'queue',
  });
  const crew = useQuery({
    queryKey: ['crew', publicId],
    queryFn: () => applicationsApi.roster(String(publicId)),
    retry: 1,
    enabled: tab === 'crew',
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['queue', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['crew', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['jobs-mine'] });
    await queryClient.invalidateQueries({ queryKey: ['jobs-feed'] });
    await queryClient.invalidateQueries({ queryKey: ['my-apps'] });
    await queryClient.invalidateQueries({ queryKey: ['job', publicId] });
  };

  /** One decision in flight at a time (P1 duplicate-decisions fix): the
   *  mutation's isPending disables every Hire/Reject/modifier button and the
   *  handler early-returns, so a double-tap can't fire two POSTs. */
  const decision = useMutation({
    mutationFn: ({
      applicationId,
      action,
      extra,
    }: {
      applicationId: string;
      action: DecisionAction;
      extra?: { note?: string; reason?: string };
    }) => applicationsApi.decide(applicationId, action, idemKey(`dec-${action}`), extra),
    onSuccess: () => refresh(),
    onError: (e: unknown) => {
      if (e instanceof AppError && e.code === 'KYC_REQUIRED') {
        showAlert(en.apps.hire, errorMessage(e), [
          { text: en.common.cancel, style: 'cancel' },
          { text: en.kyc.title, onPress: () => router.push('/verify') },
        ]);
        return;
      }
      showAlert(en.apps.decided, errorMessage(e));
    },
  });

  const decide = (applicationId: string, action: DecisionAction, extra?: { note?: string; reason?: string }) => {
    if (decision.isPending) return; // one decision in flight — ignore double-taps
    decision.mutate({ applicationId, action, extra });
  };

  const confirmRelease = (applicationId: string) => {
    const reason = releaseReason.trim();
    if (!reason) {
      showAlert(en.apps.release, en.apps.releaseReasonRequired);
      return;
    }
    setReleaseFor(null);
    setReleaseReason('');
    decide(applicationId, 'release', { reason });
  };

  const actionButtons = (item: QueueItem) => {
    const { publicId: appId, status } = item.application;
    if (status === 'HIRED') {
      return (
        <View style={s.actionCol}>
          {releaseFor === appId ? (
            <>
              <TextInput
                value={releaseReason}
                onChangeText={setReleaseReason}
                placeholder={en.apps.releasePlaceholder}
                placeholderTextColor={Colors.light.textMuted}
                accessibilityLabel={en.apps.releasePlaceholder}
                style={s.reasonInput}
              />
              <View style={s.actions}>
                <View style={s.grow}>
                  <Button
                    label={en.apps.release}
                    variant="primary"
                    disabled={decision.isPending}
                    onPress={() => confirmRelease(appId)}
                  />
                </View>
                <View style={s.grow}>
                  <Button label={en.common.cancel} variant="secondary" onPress={() => setReleaseFor(null)} />
                </View>
              </View>
            </>
          ) : (
            <Button label={en.apps.release} variant="secondary" onPress={() => setReleaseFor(appId)} />
          )}
        </View>
      );
    }
    const buttons: { label: string; action: DecisionAction; variant: 'primary' | 'secondary' | 'danger' }[] = [];
    if (status === 'APPLIED') {
      buttons.push({ label: en.apps.shortlist, action: 'shortlist', variant: 'secondary' });
      buttons.push({ label: en.apps.waitlist, action: 'waitlist', variant: 'secondary' });
    }
    if (status === 'WAITLISTED') buttons.push({ label: en.apps.shortlist, action: 'shortlist', variant: 'secondary' });
    if (status === 'SHORTLISTED') buttons.push({ label: en.apps.waitlist, action: 'waitlist', variant: 'secondary' });
    if (['APPLIED', 'SHORTLISTED', 'WAITLISTED'].includes(status)) {
      buttons.push({ label: en.apps.hire, action: 'hire', variant: 'primary' });
      buttons.push({ label: en.apps.reject, action: 'reject', variant: 'danger' });
    }
    // `.wc-actions`: modifiers first, then the wide primary action beside reject.
    const modifiers = buttons.filter((b) => b.variant === 'secondary');
    const hire = buttons.find((b) => b.variant === 'primary');
    const reject = buttons.find((b) => b.variant === 'danger');
    const render = (b: (typeof buttons)[number], style: object) => (
      <View key={b.action} style={style}>
        <Button
          label={b.label}
          variant={b.variant}
          disabled={decision.isPending}
          onPress={() => decide(appId, b.action)}
        />
      </View>
    );
    return (
      <View style={s.actionCol}>
        {modifiers.length > 0 ? (
          <View style={s.actions}>{modifiers.map((b) => render(b, s.grow))}</View>
        ) : null}
        {hire || reject ? (
          <View style={s.actions}>
            {hire ? render(hire, s.strong) : null}
            {reject ? render(reject, s.grow) : null}
          </View>
        ) : null}
      </View>
    );
  };

  const queueItems = queue.data ?? [];
  const roster = crew.data;

  const needle = query.trim().toLowerCase();
  const newCount = queueItems.filter((i) => i.application.status === 'APPLIED').length;
  const shortlistedCount = queueItems.filter((i) => i.application.status === 'SHORTLISTED').length;
  const conflictCount = queueItems.filter((i) => i.application.conflictWarning).length;
  const visibleItems = queueItems.filter((item) => {
    const w = item.application.worker;
    if (filter === 'new' && item.application.status !== 'APPLIED') return false;
    if (filter === 'shortlisted' && item.application.status !== 'SHORTLISTED') return false;
    if (filter === 'conflicts' && !item.application.conflictWarning) return false;
    if (!needle) return true;
    return (
      w.fullName.toLowerCase().includes(needle) ||
      w.skills.some((sk) => sk.name.toLowerCase().includes(needle))
    );
  });

  const queueFilters: { key: QueueFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'new', label: `New (${newCount})` },
    { key: 'shortlisted', label: `Shortlisted (${shortlistedCount})` },
    { key: 'conflicts', label: `Conflicts (${conflictCount})` },
  ];

  return (
    <Screen
      title={en.apps.queue}
      headerLeft={
        <IconButton
          name="chevron-back"
          accessibilityLabel={en.common.back}
          onPress={() => router.back()}
        />
      }
    >
      <SegmentedTabs
        tabs={[
          { key: 'queue', label: en.apps.queueTab },
          { key: 'crew', label: en.apps.crewTab },
        ]}
        value={tab}
        onChange={setTab}
      />

      <View style={s.actions}>
        <View style={s.grow}>
          <Button
            label={en.quickmatch.openLaunch}
            variant="secondary"
            size="md"
            onPress={() =>
              router.push({ pathname: '/employer/quickmatch/[publicId]', params: { publicId: String(publicId) } })
            }
          />
        </View>
        <View style={s.grow}>
          <Button
            label={en.quickmatch.openCandidates}
            variant="outline"
            size="md"
            onPress={() =>
              router.push({ pathname: '/employer/candidates/[publicId]', params: { publicId: String(publicId) } })
            }
          />
        </View>
      </View>

      {tab === 'queue' ? (
        <>
          <SearchBar
            placeholder="Search name or skill"
            value={query}
            onChangeText={setQuery}
          />
          <View style={s.chipRow}>
            {queueFilters.map((f) => (
              <Chip
                key={f.key}
                label={f.label}
                size="sm"
                selected={filter === f.key}
                onPress={() => setFilter(f.key)}
              />
            ))}
          </View>

          {queue.isError ? (
            <View style={s.alert} accessibilityRole="alert">
              <Text style={s.error}>{errorMessage(queue.error)}</Text>
            </View>
          ) : null}
          {queueItems.length === 0 && !queue.isLoading ? (
            <View style={s.emptyCard}>
              <EmptyState icon="people-outline" title={en.apps.queueEmpty} />
            </View>
          ) : null}
          {queueItems.length > 0 && visibleItems.length === 0 ? (
            <View style={s.emptyCard}>
              <EmptyState icon="search-outline" title="No worker matches this search or filter." />
            </View>
          ) : null}
          {visibleItems.map((item, index) => {
            const w = item.application.worker;
            const skills = w.skills.map((sk) => sk.name);
            const rating = w.ratingsCount > 0 ? (w.avgRatingMilli / 1000).toFixed(1) : null;
            return (
              <Enter key={item.application.publicId} delay={Math.min(index, 6) * 60}>
                <View style={s.card}>
                  <View style={s.cardTop}>
                    <GradientAvatar name={w.fullName} />
                    <View style={s.cardTopMain}>
                      <Text numberOfLines={1} style={s.name}>
                        {w.fullName}
                      </Text>
                    </View>
                    <StatusChip
                      status={item.application.status}
                      label={en.apps.status[item.application.status] ?? item.application.status}
                    />
                  </View>

                  <TrustLine
                    verified={w.kycBadge}
                    jobsDone={w.jobsDoneCount}
                    avgRatingMilli={w.avgRatingMilli}
                    ratingsCount={w.ratingsCount}
                  />

                  <View style={s.statGrid}>
                    <StatBox value={rating ?? '—'} label="rating" />
                    <StatBox value={String(w.jobsDoneCount)} label="opportunities" />
                    <StatBox value={String(w.ratingsCount)} label="ratings" />
                    <StatBox
                      value={formatDayLabel(item.application.appliedAt.slice(0, 10))}
                      label="applied"
                    />
                  </View>

                  {skills.length > 0 ? (
                    <View style={s.skills}>
                      {skills.slice(0, 6).map((name) => (
                        <View key={name} style={s.skillPill}>
                          <Text style={s.skillPillText}>{name}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {item.application.coverNote ? (
                    <Text style={s.note}>{item.application.coverNote}</Text>
                  ) : null}
                  {item.application.conflictWarning ? <ConflictRow message={en.apps.conflict} /> : null}
                  {actionButtons(item)}
                </View>
              </Enter>
            );
          })}
          <View style={s.asideNote}>
            <Text style={s.asideNoteText}>
              Match scores weigh skills, distance, availability and past performance. A worker
              can&apos;t be hired for two overlapping jobs — the queue tells you before you tap.
            </Text>
          </View>
        </>
      ) : (
        <>
          {crew.isError ? (
            <View style={s.alert} accessibilityRole="alert">
              <Text style={s.error}>{errorMessage(crew.error)}</Text>
            </View>
          ) : null}
          {roster ? (
            <View style={s.summary}>
              <View style={s.summaryMain}>
                <Text style={s.summaryTitle}>{en.apps.seats(roster.summary.seatsFilled, roster.summary.seatsRequired)}</Text>
                <Text style={s.meta}>{en.jobs.status[roster.summary.jobStatus] ?? roster.summary.jobStatus}</Text>
                {roster.summary.seatsReleased > 0 ? (
                  <Text style={s.meta}>{`${roster.summary.seatsReleased} released`}</Text>
                ) : null}
              </View>
              <SeatDots taken={roster.summary.seatsFilled} total={roster.summary.seatsRequired} />
            </View>
          ) : null}
          {(roster?.items.length ?? 0) === 0 && !crew.isLoading ? (
            <View style={s.emptyCard}>
              <EmptyState icon="people-outline" title={en.apps.crewEmpty} />
            </View>
          ) : null}
          {(roster?.items ?? []).map((member, index) => {
            const rating =
              member.worker.ratingsCount > 0 ? (member.worker.avgRatingMilli / 1000).toFixed(1) : null;
            return (
              <Enter key={member.publicId} delay={Math.min(index, 6) * 60}>
                <View style={s.card}>
                  <View style={s.cardTop}>
                    <GradientAvatar name={member.worker.fullName} />
                    <View style={s.cardTopMain}>
                      <Text numberOfLines={1} style={s.name}>
                        {member.worker.fullName}
                      </Text>
                      <View style={s.metaLine}>
                        <KycIndicator verified={member.worker.kycBadge} />
                        <Text numberOfLines={1} style={s.meta}>{`Hired ${formatDayLabel(
                          member.hiredAt.slice(0, 10),
                        )}`}</Text>
                      </View>
                    </View>
                    <StatusChip status={member.status} label={member.status} />
                  </View>

                  <View style={s.statGrid}>
                    <StatBox value={rating ?? '—'} label="rating" />
                    <StatBox value={String(member.worker.ratingsCount)} label="ratings" />
                    <StatBox
                      value={member.worker.experienceYears != null ? `${member.worker.experienceYears} yrs` : '—'}
                      label="experience"
                    />
                  </View>

                  {member.worker.skills.length > 0 ? (
                    <View style={s.skills}>
                      {member.worker.skills.slice(0, 6).map((sk) => (
                        <View key={sk.skillId} style={s.skillPill}>
                          <Text style={s.skillPillText}>{sk.name}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {member.releasedReason ? (
                    <Text style={s.release}>{`${en.apps.release}: ${member.releasedReason}`}</Text>
                  ) : null}
                </View>
              </Enter>
            );
          })}
        </>
      )}

      <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const s = StyleSheet.create({
  error: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  alert: {
    backgroundColor: Colors.light.dangerSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionCol: {
    gap: Spacing.two,
    marginTop: Spacing.one,
    paddingTop: Spacing.mid,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.border,
  },
  grow: {
    flex: 1,
  },
  strong: {
    flex: 1.3,
  },
  emptyCard: {
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
  },

  // --- worker card ---
  card: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.mid,
  },
  cardTopMain: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.display,
    fontSize: 15,
    color: Colors.light.onPrimary,
  },
  name: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
    lineHeight: 21,
    color: Colors.light.text,
    flexShrink: 1,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  kyc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  kycText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
  },
  meta: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },

  // --- trust strip ---
  trust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minWidth: 0,
  },
  trustText: {
    flex: 1,
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },

  // --- facts strip ---
  statGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    paddingTop: Spacing.mid,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.border,
  },
  stat: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  statValue: {
    fontFamily: Fonts.bodyExtra,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.text,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },
  skills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  skillPill: {
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
  },
  skillPillText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.accentInk,
  },
  conflict: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: Border.thin,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.mid,
  },
  conflictText: {
    flex: 1,
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.danger,
  },
  note: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    borderLeftWidth: 2,
    borderLeftColor: Colors.light.border,
    paddingLeft: Spacing.mid,
  },
  release: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },

  // --- crew summary ---
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  summaryMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  summaryTitle: {
    ...TypeScale.titleSm,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primary,
  },

  // --- aside + inputs ---
  asideNote: {
    backgroundColor: Colors.light.neutralSoft,
    borderWidth: Border.thin,
    borderStyle: 'dashed',
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  asideNoteText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    lineHeight: 21,
  },
  reasonInput: {
    ...TypeScale.body,
    fontFamily: Fonts.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    borderWidth: Border.control,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.mid,
    minHeight: Control.md,
  },
});
