import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { api, errorMessage } from '@/api/client';
import { jobsApi, type JobCard } from '@/api/jobs';
import { SearchRadar } from '@/components/searchRadar';
import { PayLabel } from '@/components/marketplace';
import { Button, Card, Screen } from '@/components/screen';
import { Chip, StatusChip } from '@/components/ui';
import { Border, Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';

/**
 * Quick Hire hub — thin screen that REUSES existing endpoints, nothing new:
 *  - `GET /jobs/mine` (shared cache with home/opportunities) filtered to
 *    OPEN/HIRING opportunities;
 *  - `GET /quick-match/availability?jobPublicId&radiusKm` (owner-only) for the
 *    REAL aggregate counts + distance-band distribution.
 *
 * Presentation pass (Navy + Mint): the result of the scan is the hero of the
 * card (navy figure on a mint tint), the four live aggregates sit in one
 * aligned list, and the state line keeps its own reserved slot so the radar
 * never jumps. The radar stays decoration only — the API exposes counts and
 * distance BANDS, never worker coordinates, so no position is plotted.
 */

/** Owner-only availability payload (Backend matching.service.availability). */
type Availability = {
  jobPublicId: string;
  radiusKm: number;
  availableNearby: number;
  matchingSkills: number;
  currentlyWorking: number;
  potentialMatches: number;
  bands: { band: string; count: number }[];
};

/** FlashMatch (and this preview) needs an OPEN or HIRING opportunity. */
const OPEN_STATUSES = new Set(['OPEN', 'HIRING']);
const RADII = [5, 10, 25] as const;
/** Distance-band labels, verbatim from matching.domain distanceBand(). */
const BAND_ORDER = ['<2km', '<5km', '<10km', '<25km', '25km+', 'same-city', 'unknown'];

const bandRank = (band: string): number => {
  const i = BAND_ORDER.indexOf(band);
  return i < 0 ? BAND_ORDER.length : i;
};

/** One LIVE aggregate from the availability endpoint — label : value row. */
function CountRow({ label, value }: { label: string; value: number }) {
  useT();
  return (
    <View style={s.countRow}>
      <Text numberOfLines={1} style={s.countLabel}>
        {label}
      </Text>
      <Text accessibilityLabel={`${label}: ${value}`} style={s.countValue}>
        {value}
      </Text>
    </View>
  );
}

/** Compact `.opp`-style row for an OPEN/HIRING opportunity → FlashMatch. */
function JobRow({ job, onPress }: { job: JobCard; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.title}, ${job.hiredCount} of ${job.headcountRequired} filled`}
      onPress={onPress}
      style={({ pressed }) => [s.jobRow, pressed && s.pressed]}
    >
      <View style={s.jobTop}>
        <Text numberOfLines={2} style={s.jobTitle}>
          {job.title}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={Colors.light.textMuted} />
      </View>
      <Text numberOfLines={1} style={s.jobMeta}>{`${job.startsOn} · ${job.dayStartTime}`}</Text>
      <View style={s.jobBottom}>
        <StatusChip status={job.status} size="sm" />
        <Text numberOfLines={1} style={s.jobSeats}>{`${job.hiredCount} of ${job.headcountRequired} filled`}</Text>
        <View style={s.grow} />
        <PayLabel label={job.payLabel} size="sm" />
      </View>
    </Pressable>
  );
}

export default function QuickHireScreen() {
  const { t } = useT();
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(null);
  const [radius, setRadius] = useState<number>(5);
  // the radar must not animate while the screen is off-top or unmounted
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  // same endpoint + query key as the home / opportunities screens (shared cache)
  const mine = useQuery({ queryKey: ['jobs-mine'], queryFn: jobsApi.mine, retry: 1 });

  const openJobs = (mine.data ?? []).filter((j) => OPEN_STATUSES.has(j.status));
  const selected = openJobs.find((j) => j.publicId === picked) ?? openJobs[0] ?? null;
  const jobPublicId = selected?.publicId ?? '';

  const avail = useQuery({
    queryKey: ['quick-hire-availability', jobPublicId, radius],
    queryFn: () =>
      api.get<Availability>(
        `/quick-match/availability?jobPublicId=${jobPublicId}&radiusKm=${radius}`,
      ),
    enabled: jobPublicId !== '',
    retry: 1,
  });

  const data = avail.data;
  const bands = data
    ? [...data.bands].sort((a, b) => bandRank(a.band) - bandRank(b.band))
    : [];

  const scanning = focused && avail.isFetching;
  const noJob = openJobs.length === 0 && !mine.isLoading;
  const found = data?.availableNearby ?? 0;

  return (
    <Screen title="Quick Hire" tab="opportunities">
      <Text style={s.lede}>{t.quickmatch.hireIntro}</Text>

      <Card title="Search area">
        {openJobs.length > 1 ? (
          <View style={s.pickBlock}>
            <Text style={s.eyebrow}>Opportunity</Text>
            <View style={s.pickRow}>
              {openJobs.map((j) => {
                const on = j.publicId === jobPublicId;
                return (
                  <Pressable
                    key={j.publicId}
                    accessibilityRole="button"
                    accessibilityLabel={`Show availability for ${j.title}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setPicked(j.publicId)}
                    style={({ pressed }) => [s.pick, on && s.pickOn, pressed && s.pressed]}
                  >
                    <Text numberOfLines={1} style={[s.pickText, on && s.pickTextOn]}>
                      {j.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : selected ? (
          <View style={s.pickBlock}>
            <Text style={s.eyebrow}>Opportunity</Text>
            <Text numberOfLines={2} style={s.selectedJob}>
              {selected.title}
            </Text>
          </View>
        ) : null}

        <View style={s.metaRow}>
          <View style={s.livePill}>
            <View style={s.liveDot} />
            <Text style={s.livePillText}>Live counts</Text>
          </View>
          <View style={s.radiusGroup}>
            <Text style={s.eyebrow}>Radius</Text>
            {RADII.map((r) => (
              <Chip
                key={r}
                label={`${r} km`}
                size="sm"
                selected={radius === r}
                onPress={() => setRadius(r)}
              />
            ))}
          </View>
        </View>

        {/* the radar — real state drives the animation, never faked positions */}
        <View style={s.radarWrap}>
          <SearchRadar active={!noJob && scanning} done={!!data} />
        </View>

        {/* ---- explicit states ---- */}
        <View style={s.stateSlot}>
          {mine.isLoading ? (
            <Text style={s.status}>Loading your opportunities…</Text>
          ) : noJob ? (
            <Text style={s.status}>{t.quickmatch.hireReady}</Text>
          ) : avail.isError ? (
            <View style={s.stateBlock}>
              <Text style={s.error}>{errorMessage(avail.error)}</Text>
              <Button label="Try again" variant="secondary" onPress={() => void avail.refetch()} />
            </View>
          ) : scanning ? (
            <Text style={s.status}>Scanning nearby workers…</Text>
          ) : data && found > 0 ? (
            <View style={s.resultCard}>
              <Text style={s.resultCount}>{found}</Text>
              <Text style={s.resultLabel}>
                {`worker${found === 1 ? '' : 's'} found within ${data.radiusKm} km`}
              </Text>
            </View>
          ) : data ? (
            <View style={s.stateBlock}>
              <Text style={s.status}>No available workers nearby.</Text>
              <Text style={s.lede}>Try a wider radius — the bands below show where they are.</Text>
            </View>
          ) : (
            <Text style={s.status}>{t.quickmatch.hireReady}</Text>
          )}
        </View>

        {data ? (
          <View style={s.countsBlock}>
            <View style={s.divider} />
            <CountRow label="Available nearby" value={data.availableNearby} />
            <CountRow label="Matching skills" value={data.matchingSkills} />
            <CountRow label="Currently working" value={data.currentlyWorking} />
            <CountRow label="Potential matches" value={data.potentialMatches} />
            {bands.length > 0 ? (
              <View style={s.bandBlock}>
                <Text style={s.eyebrow}>By distance</Text>
                <View style={s.bandRow}>
                  {bands.map((b) => (
                    <Chip key={b.band} label={`${b.band} · ${b.count}`} size="sm" />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </Card>

      <Card title="Open opportunities">
        {mine.isError ? <Text style={s.error}>{errorMessage(mine.error)}</Text> : null}
        {noJob ? <Text style={s.lede}>{t.quickmatch.hireNoJobs}</Text> : null}
        {openJobs.map((job) => (
          <JobRow
            key={job.publicId}
            job={job}
            onPress={() =>
              router.push({
                pathname: '/employer/quickmatch/[publicId]',
                params: { publicId: job.publicId },
              })
            }
          />
        ))}
      </Card>

      <View style={s.footer}>
        <Button
          label="Create opportunity"
          variant="primary"
          size="lg"
          onPress={() => router.push('/employer/post')}
        />
        <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  pressed: {
    opacity: 0.85,
  },
  lede: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  error: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  /** small uppercase field/section label */
  eyebrow: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
  },

  // --- radar + status ---
  radarWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
  /** reserved height so the card does not jump between states */
  stateSlot: {
    minHeight: 44,
    justifyContent: 'center',
  },
  stateBlock: {
    gap: Spacing.two,
  },
  status: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  /** the answer to the scan — navy figure on the mint tint */
  resultCard: {
    alignItems: 'center',
    gap: 0,
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  resultCount: {
    fontFamily: Fonts.display,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
    color: Colors.light.primary,
    fontVariant: ['tabular-nums'],
  },
  resultLabel: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.border,
    marginVertical: Spacing.two,
  },

  // --- job picker (availability scope) ---
  pickBlock: {
    gap: Spacing.one,
  },
  pickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  pick: {
    maxWidth: 220,
    alignSelf: 'flex-start',
    backgroundColor: Colors.light.surface,
    borderWidth: Border.control,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: Spacing.mid,
  },
  pickOn: {
    backgroundColor: Colors.light.accentSoft,
    borderColor: Colors.light.primary,
  },
  pickText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.text,
  },
  pickTextOn: {
    fontFamily: Fonts.bodyBold,
    color: Colors.light.onAccent,
  },
  selectedJob: {
    ...TypeScale.cardTitle,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },

  // --- live counts header ---
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.light.accent,
  },
  livePillText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.3,
    color: Colors.light.accentInk,
  },
  radiusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },

  // --- counts + distance bands ---
  countsBlock: {
    gap: 0,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: 5,
  },
  countLabel: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },
  countValue: {
    fontFamily: Fonts.display,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.light.primary,
    fontVariant: ['tabular-nums'],
  },
  bandBlock: {
    gap: Spacing.one,
    marginTop: Spacing.mid,
  },
  bandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },

  // --- opportunity rows ---
  jobRow: {
    gap: 4,
    backgroundColor: Colors.light.background,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.mid,
    ...Elevation.card,
  },
  jobTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  jobTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
  },
  jobMeta: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },
  jobBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  jobSeats: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },
  grow: {
    flexGrow: 1,
    flexShrink: 1,
  },
  footer: {
    gap: Spacing.two,
  },
});
