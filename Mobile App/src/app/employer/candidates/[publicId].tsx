import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import type { MatchCandidate } from '@/api/matching';
import { matchingApi } from '@/api/matching';
import { Enter } from '@/components/motion';
import { EmptyState } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Avatar } from '@/components/ui';
import { Border, Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';

/**
 * Employer candidates view (§16) — written for the person doing the hiring, not
 * for the scoring engine.
 *
 * The previous pass led every card with the raw engine output ("912/1000",
 * "41 not shown · 128ms", "v3 · log_1…") and never said WHO the worker was, so
 * the screen told a hire person nothing they could act on. Now each card leads
 * with the worker (name, rating, jobs done, skills), states the match in words,
 * and the engine figures are reduced to one quiet percentage. Scoring, ordering
 * and the match_log write on the server are untouched.
 */

/** 0-1000 engine score → the sentence a hire person actually reads. */
function matchWord(percent: number): string {
  if (percent >= 88) return en.quickmatch.matchStrong;
  if (percent >= 72) return en.quickmatch.matchGood;
  return en.quickmatch.matchPossible;
}

function distanceWord(band: string): string {
  if (!band || band === 'unknown') return en.quickmatch.matchNoArea;
  if (band === 'same-city') return en.quickmatch.matchSameCity;
  // "under 2 km" wraps its unit onto a second line in a card this narrow;
  // the band vocabulary is fixed server-side, so compress it here
  const under = band.match(/^under\s+(\d+(?:\.\d+)?)\s*km$/i);
  if (under) return `<${under[1]} km`;
  return band;
}

/** One line of trust facts, skipping whatever the server did not send. */
function factLine(c: MatchCandidate): string {
  const w = c.worker;
  const parts: string[] = [];
  if (w && w.ratingsCount > 0) parts.push(`${(w.avgRatingMilli / 1000).toFixed(1)} ★`);
  if (w && w.jobsDoneCount > 0) parts.push(en.quickmatch.matchJobs(w.jobsDoneCount));
  if (w?.experienceYears) parts.push(en.quickmatch.matchYears(w.experienceYears));
  parts.push(distanceWord(c.distanceBand));
  return parts.join(' · ');
}

export default function CandidatesScreen() {
  useT();
  const router = useRouter();
  const { publicId } = useLocalSearchParams<{ publicId: string }>();

  const match = useQuery({
    queryKey: ['candidates', publicId],
    queryFn: () => matchingApi.candidates(publicId!),
    retry: 1,
  });

  const data = match.data;
  const rows = data?.candidates ?? [];

  return (
    <Screen title={en.quickmatch.candidates}>
      {match.isError ? (
        <>
          <View style={styles.alert} accessibilityRole="alert">
            <Text style={styles.error}>{errorMessage(match.error)}</Text>
          </View>
          <Button label={en.common.retry} variant="secondary" onPress={() => void match.refetch()} />
        </>
      ) : null}

      {data ? (
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>{en.quickmatch.matchTitle}</Text>
          <Text style={styles.summarySub}>
            {en.quickmatch.matchSub(rows.length, data.ignoredCount)}
          </Text>
        </View>
      ) : null}

      {rows.length === 0 && !match.isLoading ? (
        <View style={styles.emptyCard}>
          <EmptyState icon="people-outline" title={en.quickmatch.candidatesEmpty} />
        </View>
      ) : null}

      {rows.map((c, i) => {
        const percent = Math.round(c.score / 10);
        const strong = percent >= 88;
        const name = c.worker?.fullName?.trim() || en.quickmatch.matchUnknown(i + 1);
        const skills = c.worker?.skills ?? [];
        return (
          <Enter key={c.workerPublicId} delay={Math.min(i, 6) * 60}>
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Avatar name={name} size={44} />
                <View style={styles.cardMain}>
                  <Text numberOfLines={1} style={styles.name}>
                    {name}
                  </Text>
                  <Text numberOfLines={2} style={styles.meta}>
                    {factLine(c)}
                  </Text>
                </View>
                <View style={[styles.chip, strong && styles.chipStrong]}>
                  <Text style={[styles.chipText, strong && styles.chipTextStrong]}>
                    {matchWord(percent)}
                  </Text>
                </View>
              </View>

              {skills.length > 0 ? (
                <View style={styles.pills}>
                  {skills.slice(0, 4).map((s) => (
                    <View key={s.skillId} style={styles.pill}>
                      <Text style={styles.pillText}>{s.name}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={styles.footerRow}>
                <Text numberOfLines={1} style={styles.reasons}>
                  {c.reasonCodes
                    .slice(0, 3)
                    .map((code) => code.replace(/_/g, ' ').toLowerCase())
                    .join(' · ')}
                </Text>
                <Text style={styles.percent}>{`${percent}%`}</Text>
              </View>
            </View>
          </Enter>
        );
      })}

      {rows.length > 0 ? (
        <Button
          label={en.quickmatch.matchInvite}
          variant="primary"
          onPress={() =>
            router.push({
              pathname: '/employer/quickmatch/[publicId]',
              params: { publicId: String(publicId) },
            })
          }
        />
      ) : null}
      <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  emptyCard: {
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
  },

  // --- summary ---
  summary: {
    gap: 2,
    backgroundColor: Colors.light.card,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
    ...Elevation.card,
  },
  summaryTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
  },
  summarySub: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },

  // --- candidate card ---
  card: {
    gap: Spacing.two,
    backgroundColor: Colors.light.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
    lineHeight: 21,
    color: Colors.light.text,
  },
  meta: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },

  // --- match word ---
  chip: {
    paddingVertical: 4,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.primaryLight,
  },
  chipStrong: {
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
  },
  chipText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primary,
  },
  chipTextStrong: {
    color: Colors.light.accentInk,
  },

  // --- skills / reasons ---
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two,
  },
  pillText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.accentInk,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.border,
  },
  reasons: {
    flex: 1,
    minWidth: 0,
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },
  percent: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
