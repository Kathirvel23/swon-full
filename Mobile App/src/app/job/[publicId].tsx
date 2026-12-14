import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppError, errorMessage } from '@/api/client';
import { applicationsApi, idemKey } from '@/api/applications';
import { jobsApi, type JobCard } from '@/api/jobs';
import { AttentionBanner, MoneyDisplay, SeatDots, WhiteWingBadge } from '@/components/marketplace';
import { useKycGate } from '@/components/kycGate';
import { Button } from '@/components/screen';
import { Skeleton } from '@/components/motion';
import { StatusChip } from '@/components/ui';
import { photoSourceForCategory } from '@/constants/jobPhotos';
import { Colors, Elevation, Fonts, Gradients, Radius, SoftCanvas, SoftLine, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';

/**
 * Wave 3 (H5) job detail — V3 w-detail parity: full-bleed 210px photo hero
 * with the bottom scrim + round white back button, status/seats pills, hero
 * money figure, then the prototype block rhythm (WHEN / WHAT YOU'LL DO /
 * REQUIREMENTS / WHAT YOU GET / LOCATION / EMPLOYER / YOUR MATCH) with the
 * same apply flow docked in an absolutely positioned sticky CTA bar.
 * Address visibility is still decided by the SERVER (§18) — nothing here
 * invents data: every figure comes from the JobCard / viewerBadges fields.
 */

type Tone = 'orange' | 'yellow' | 'blue' | 'lavender' | 'green' | 'coral' | 'amber';

function tileFor(
  name: string,
): { icon: keyof typeof Ionicons.glyphMap; tone: Tone } {
  const n = name.toLowerCase();
  if (n.includes('construc')) return { icon: 'construct', tone: 'orange' };
  if (n.includes('warehou') || n.includes('logistic') || n.includes('load')) {
    return { icon: 'cube', tone: 'yellow' };
  }
  if (n.includes('deliver')) return { icon: 'bicycle', tone: 'blue' };
  if (n.includes('event')) return { icon: 'sparkles', tone: 'lavender' };
  if (n.includes('clean') || n.includes('housekeep')) return { icon: 'brush', tone: 'green' };
  if (n.includes('kitchen') || n.includes('cater') || n.includes('food')) {
    return { icon: 'restaurant', tone: 'coral' };
  }
  return { icon: 'briefcase', tone: 'blue' };
}

const paySuffixFor = (payType: JobCard['payType']): string =>
  payType === 'HOUR' ? '/ hour' : payType === 'DAY' ? '/ day' : 'total';

/** "30 Sep" / "02 Oct" — prototype WHEN box date reading. */
function formatDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })}`;
}

/** "09:00" → "09:00 AM" (prototype HOURS box reading). */
function formatClock(time: string): string {
  const [hRaw, mRaw] = time.split(':');
  const h = Number(hRaw);
  if (!Number.isFinite(h)) return time;
  const m = (mRaw ?? '00').slice(0, 2);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

/** Welfare codes -> a recognisable icon, so the list reads as pictures not bullets. */
function welfareIcon(code: string): keyof typeof Ionicons.glyphMap {
  const c = code.toUpperCase();
  if (c.includes("MEAL") || c.includes("FOOD")) return "restaurant-outline";
  if (c.includes("WATER") || c.includes("DRINK")) return "water-outline";
  if (c.includes("REST")) return "cafe-outline";
  if (c.includes("FIRST_AID") || c.includes("MEDIC")) return "medkit-outline";
  if (c.includes("TRANSPORT")) return "bus-outline";
  if (c.includes("SHOE") || c.includes("GLOVE")) return "construct-outline";
  if (c.includes("POSH") || c.includes("CONDUCT")) return "document-text-outline";
  if (c.includes("SHADE") || c.includes("BREAK")) return "partly-sunny-outline";
  if (c.includes("PAY")) return "cash-outline";
  return "checkmark-circle-outline";
}

/** One eligibility pill — a tick or a cross plus two words, instead of a spec row. */
function MatchPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={[styles.matchPill, ok ? styles.matchPillOk : styles.matchPillNo]}>
      <Ionicons
        name={ok ? "checkmark" : "close"}
        size={12}
        color={ok ? Colors.light.primaryDeep : Colors.light.warning}
      />
      <Text style={[styles.matchPillText, ok ? styles.matchPillTextOk : styles.matchPillTextNo]}>
        {label}
      </Text>
    </View>
  );
}

export default function JobDetailScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { publicId } = useLocalSearchParams<{ publicId: string }>();
  const insets = useSafeAreaInsets();

  const query = useQuery({
    queryKey: ['job', publicId],
    queryFn: () => jobsApi.detail(String(publicId)),
    retry: 1,
  });
  const mine = useQuery({
    queryKey: ['my-apps'],
    queryFn: () => applicationsApi.mine(),
    retry: 0,
  });

  const job = query.data;
  const myApp = mine.data?.find((a) => a.job.publicId === publicId);
  const canApply =
    !!job && !myApp && (job.status === 'OPEN' || job.status === 'HIRING') && !job.viewerState?.isOwner;

  /** KYC gate (M5): parks the apply behind the verification sheet. */
  const { gate, gateSheet } = useKycGate();

  /**
   * Double-submit protection (§8): one STABLE Idempotency-Key per job — a
   * double-tap or retry replays the stored response instead of creating a
   * second application. The key is regenerated only after a successful apply,
   * and the CTA is disabled while a request is in flight.
   */
  const applyKeyRef = useRef<{ jobId: string; key: string } | null>(null);
  const applyingRef = useRef(false);
  const [applying, setApplying] = useState(false);

  const applyKeyFor = (jobId: string): string => {
    const existing = applyKeyRef.current;
    if (existing?.jobId === jobId) return existing.key;
    const key = idemKey('apply');
    applyKeyRef.current = { jobId, key };
    return key;
  };

  /** One apply attempt — same payload, stable Idempotency-Key (§8). */
  const submitApply = async () => {
    const jobId = String(publicId);
    await applicationsApi.apply(jobId, applyKeyFor(jobId));
    applyKeyRef.current = null; // applied — a future attempt starts with a fresh key
    await queryClient.invalidateQueries({ queryKey: ['my-apps'] });
    await queryClient.invalidateQueries({ queryKey: ['job', publicId] });
    showAlert(en.apps.applied, en.apps.applied);
  };

  const onApplyError = async (e: unknown, fromGate: boolean): Promise<void> => {
    if (e instanceof AppError && e.code === 'KYC_REQUIRED') {
      if (fromGate) {
        // The gate-driven replay already ran — surface it, never loop on it.
        showAlert(en.apps.applyFailed, errorMessage(e));
        return;
      }
      // gate() runs this same apply unchanged once KYC reads VERIFIED; until
      // then it opens the sheet and parks the attempt (never auto-runs).
      void gate(() => apply(true));
      return;
    }
    if (e instanceof AppError && e.code === 'DUPLICATE_APPLICATION') {
      await queryClient.invalidateQueries({ queryKey: ['my-apps'] });
      showAlert(en.apps.applied, en.apps.applied);
      return;
    }
    showAlert(en.apps.applyFailed, errorMessage(e));
  };

  /** `fromGate` = the replay the verification sheet scheduled (one per tap). */
  const apply = async (fromGate = false) => {
    if (applyingRef.current) return; // one in-flight apply — double-tap guard
    applyingRef.current = true;
    setApplying(true);
    try {
      await submitApply();
    } catch (e) {
      await onApplyError(e, fromGate);
    } finally {
      applyingRef.current = false;
      setApplying(false);
    }
  };

  const tile = job ? tileFor(job.category.name) : null;
  const photo = job ? photoSourceForCategory(job.category.name) : null;
  const badges = job?.viewerBadges;

  const openSeats = job ? Math.max(0, job.headcountRequired - job.hiredCount) : 0;
  const distanceText = job
    ? typeof job.distanceKm === 'number'
      ? job.distanceKm === 0
        ? en.jobs.sameArea
        : `${job.distanceKm} km · ${job.area.name}`
      : `${job.area.name} · ${job.city}`
    : null;
  const ratingLine = job
    ? en.apps.ratingLabel(job.employer.avgRatingMilli, job.employer.ratingsCount)
    : '';

  return (
    <View style={[styles.root, styles.rootSoft]}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: canApply ? 200 + insets.bottom : Spacing.six },
          ]}
        >
          {query.isError ? (
            <View style={styles.errorBox}>
              <AttentionBanner
                tone="coral"
                icon="cloud-offline"
                message={errorMessage(query.error)}
              />
            </View>
          ) : null}

          {!job ? (
            <View style={styles.loadingBox}>
              <Skeleton width="100%" height={210} radius={0} />
              <Skeleton width="70%" height={26} />
              <Skeleton width="45%" height={30} />
              <Skeleton width="100%" height={120} radius={Radius.lg} />
              <Text style={styles.loadingText}>{en.common.loading}</Text>
            </View>
          ) : (
            <>
              {/* ---- hero ---- */}
              <View style={styles.hero} accessibilityLabel={`${job.category.name} job`}>
                {photo != null ? (
                  <Image source={photo} style={styles.heroImg} resizeMode="cover" />
                ) : (
                  <LinearGradient
                    colors={[...Gradients.teal]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  >
                    {tile ? (
                      <View style={styles.heroPh} pointerEvents="none">
                        <Ionicons name={tile.icon} size={54} color="rgba(255, 255, 255, 0.35)" />
                      </View>
                    ) : null}
                  </LinearGradient>
                )}
                <LinearGradient
                  colors={['rgba(11, 21, 18, 0)', 'rgba(11, 21, 18, 0.72)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.heroScrim}
                  pointerEvents="none"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={en.common.back}
                  onPress={() => router.back()}
                  style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="chevron-back" size={22} color={Colors.light.text} />
                </Pressable>
                {job.employer.kycBadge ? (
                  <View style={styles.heroBadges}>
                    <WhiteWingBadge size="sm" />
                  </View>
                ) : null}
              </View>

              {/* ---- summary card, overlapping the photo ---- */}
              <View style={styles.summary}>
                <View style={styles.summaryTop}>
                  <View style={styles.catChip}>
                    {tile ? (
                      <Ionicons name={tile.icon} size={12} color={Colors.light.primaryDeep} />
                    ) : null}
                    <Text style={styles.catChipText}>{job.category.name}</Text>
                  </View>
                  <StatusChip
                    status={job.status}
                    label={en.jobs.status[job.status] ?? job.status}
                  />
                </View>

                <Text numberOfLines={3} style={styles.title}>
                  {job.title}
                </Text>

                <View style={styles.payRow}>
                  <MoneyDisplay
                    amountPaise={job.payAmountPaise}
                    suffix={paySuffixFor(job.payType)}
                    size="lg"
                  />
                  <View style={styles.paySpacer} />
                  <Text style={styles.seatsInline}>{`${openSeats} of ${job.headcountRequired} open`}</Text>
                </View>

                <View style={styles.factStrip}>
                  <View style={styles.fact}>
                    <Ionicons name="calendar-outline" size={13} color={Colors.light.textMuted} />
                    <Text style={styles.factText} numberOfLines={1}>
                      {job.startsOn === job.endsOn
                        ? formatDay(job.startsOn)
                        : `${formatDay(job.startsOn)} – ${formatDay(job.endsOn)}`}
                    </Text>
                  </View>
                  <View style={styles.fact}>
                    <Ionicons name="time-outline" size={13} color={Colors.light.textMuted} />
                    <Text style={styles.factText}>
                      {`${formatClock(job.dayStartTime)} – ${formatClock(job.dayEndTime)}`}
                    </Text>
                  </View>
                  <View style={styles.fact}>
                    <Ionicons name="location-outline" size={13} color={Colors.light.textMuted} />
                    <Text style={styles.factText} numberOfLines={1}>
                      {distanceText}
                    </Text>
                  </View>
                </View>
              </View>

              {/* ---- body: sentence-case sections, one idea each ---- */}
              <View style={styles.body}>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>About the work</Text>
                  <Text style={styles.para}>{job.description}</Text>
                </View>

                {job.welfare.length > 0 ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>What you get</Text>
                    <View style={styles.getGrid}>
                      {job.welfare.map((w) => (
                        <View key={w.code} style={styles.getTile}>
                          <View style={styles.getIconWrap}>
                            <Ionicons
                              name={welfareIcon(w.code)}
                              size={15}
                              color={Colors.light.primaryDeep}
                            />
                          </View>
                          <View style={styles.getCol}>
                            <Text style={styles.getText}>{w.label}</Text>
                            {w.note ? <Text style={styles.getNote}>{w.note}</Text> : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Requirements</Text>
                  <View style={styles.tags}>
                    <View style={[styles.tag, styles.tagNeutral]}>
                      <Text style={styles.tagText}>
                        {typeof job.minExperienceYears === 'number' && job.minExperienceYears > 0
                          ? `${job.minExperienceYears}+ years experience`
                          : 'No experience needed'}
                      </Text>
                    </View>
                    {job.skills.map((s) => (
                      <View key={s.skillId} style={styles.tag}>
                        <Text style={styles.tagText}>{s.name}</Text>
                      </View>
                    ))}
                  </View>
                  {job.requirementsNote ? (
                    <Text style={styles.noteText}>{job.requirementsNote}</Text>
                  ) : null}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Where</Text>
                  <View style={styles.locRow}>
                    <Ionicons name="pin-outline" size={15} color={Colors.light.primary} />
                    <Text style={styles.locText}>{`${job.area.name}, ${job.city}`}</Text>
                  </View>
                  <View style={styles.locRow}>
                    <Ionicons name="lock-closed-outline" size={15} color={Colors.light.primary} />
                    <Text style={styles.locText}>
                      {job.addressLine !== '' ? job.addressLine : en.jobs.addressHidden}
                    </Text>
                  </View>
                  {job.coordinatesAvailable && job.lat != null && job.lng != null ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={en.jobs.openInMaps}
                      onPress={() =>
                        void Linking.openURL(
                          `https://www.google.com/maps/dir/?api=1&destination=${job.lat},${job.lng}`,
                        )
                      }
                      style={styles.mapButton}
                    >
                      <Ionicons name="navigate" size={14} color={Colors.light.primaryDark} />
                      <Text style={styles.mapButtonText}>{en.jobs.openInMaps}</Text>
                    </Pressable>
                  ) : null}
                  <SeatDots taken={job.hiredCount} total={job.headcountRequired} />
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Employer</Text>
                  <View style={styles.hostStrip}>
                    <LinearGradient
                      colors={[...Gradients.teal]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.hostAvatar}
                    >
                      <Text style={styles.hostAvatarText}>
                        {job.employer.orgName
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((w) => w.charAt(0))
                          .join('')
                          .toUpperCase()}
                      </Text>
                    </LinearGradient>
                    <View style={styles.hostCol}>
                      <View style={styles.hostNameRow}>
                        <Text style={styles.hostName}>{job.employer.orgName}</Text>
                        {job.employer.kycBadge ? <WhiteWingBadge size="sm" /> : null}
                      </View>
                      <Text style={styles.hostCap}>{ratingLine}</Text>
                      {job.employer.kycBadge ? null : (
                        <Text style={styles.hostCap}>{en.jobs.employerPending}</Text>
                      )}
                    </View>
                  </View>
                </View>

                {badges ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Your match</Text>
                    <View style={styles.matchPills}>
                      <MatchPill
                        ok={badges.matchesSkills}
                        label={badges.matchesSkills ? 'Skills match' : 'Skills differ'}
                      />
                      <MatchPill
                        ok={badges.experienceOk}
                        label={badges.experienceOk ? 'Experience ok' : 'Experience short'}
                      />
                      <MatchPill ok={badges.kycOk} label={badges.kycOk ? 'ID verified' : 'ID needed'} />
                    </View>
                    {badges.kycOk ? null : (
                      <Text style={styles.matchHint}>{en.jobs.badgeNoKyc}</Text>
                    )}
                  </View>
                ) : null}
              </View>
            </>
          )}

          {myApp ? (
            <View style={styles.appBox}>
              <Text style={styles.appTitle}>{en.apps.myApplications}</Text>
              <Text style={styles.appliedText}>
                {`${en.apps.applied} — ${en.apps.status[myApp.status] ?? myApp.status}`}
              </Text>
              <Button
                label={en.apps.myApplications}
                variant="secondary"
                onPress={() => router.push('/applications')}
              />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push(`/complaints?linkType=JOB&linkPublicId=${String(publicId)}`)
            }
            style={({ pressed }) => [styles.reportRow, pressed && styles.pressed]}
          >
            <Ionicons name="flag-outline" size={14} color={Colors.light.textMuted} />
            <Text style={styles.reportText}>{en.complaints.openCase}</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>

      {/* sticky bottom CTA — same apply handler, absolutely docked over the scroll */}
      {canApply ? (
        <View
          style={[
            styles.ctaBar,
            { paddingBottom: Spacing.three + Math.max(insets.bottom, Spacing.half) },
          ]}
        >
          <View style={styles.ctaPay}>
            <MoneyDisplay
              amountPaise={job!.payAmountPaise}
              suffix={paySuffixFor(job!.payType)}
              size="md"
            />
          </View>
          <View style={styles.ctaBtn}>
            <Button
              label={en.apps.apply}
              variant="primary"
              size="lg"
              loading={applying}
              disabled={applying}
              onPress={() => void apply()}
            />
          </View>
        </View>
      ) : null}

      {/* KYC gate sheet — parked Apply re-runs only after the flow says so */}
      {gateSheet}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Soft UI page colour — additive, layout untouched. */
  rootSoft: {
    backgroundColor: SoftCanvas.canvas,
  },
  root: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  safeTop: {
    flex: 1,
    // prototype statusbar strip above the full-bleed hero
    backgroundColor: Colors.light.primaryDeep,
  },
  scroll: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    paddingTop: 0,
    paddingHorizontal: 0,
    gap: Spacing.mid,
    backgroundColor: Colors.light.background,
  },
  errorBox: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.three,
  },
  loadingBox: {
    gap: Spacing.mid,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  loadingText: {
    ...TypeScale.bodySm,
    color: Colors.light.textMuted,
    textAlign: 'center',
    fontFamily: Fonts.bodySemi,
  },

  /* ---- hero (prototype .detail-hero) ---- */
  hero: {
    height: 210,
    backgroundColor: Colors.light.primaryDeep,
  },
  heroImg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%',
  },
  heroPh: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    position: 'absolute',
    top: 12,
    left: 14,
    zIndex: 3,
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...Elevation.lift,
  },
  heroBadges: {
    position: 'absolute',
    right: 14,
    top: 12,
    zIndex: 3,
  },
  pressed: {
    opacity: 0.85,
  },

  /* ---- body ---- */
  body: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  seatsPill: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: SoftLine.rule,
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  seatsPillText: {
    ...TypeScale.caption,
    fontSize: 9,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: Fonts.display,
    letterSpacing: -0.5,
    color: Colors.light.text,
    marginTop: Spacing.half,
  },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  moneyRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.half,
  },
  hostPill: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: SoftLine.rule,
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  hostPillText: {
    ...TypeScale.caption,
    fontSize: 9,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    flexWrap: 'wrap',
    marginBottom: Spacing.half,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
  },
  metaText: {
    ...TypeScale.caption,
    fontSize: 10.5,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    fontVariant: ['tabular-nums'],
  },

  /* ---- block titles ---- */
  blockTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.mid,
    paddingBottom: 8,
    marginBottom: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: SoftLine.rule,
  },
  blockIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: Colors.light.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockText: {
    fontSize: 11.5,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: Colors.light.primary,
  },

  /* ---- when grid ---- */
  whenGrid: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  whenBox: {
    flex: 1,
    backgroundColor: '#F4F7FB',
    borderRadius: 10,
    padding: 11,
  },
  whenLabel: {
    fontSize: 9,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
  },
  whenValue: {
    fontSize: 13.5,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },

  /* ---- prose / generic flat card ---- */
  flatCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
    ...Elevation.card,
  },
  para: {
    fontSize: 12.5,
    lineHeight: 19,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  noteText: {
    ...TypeScale.bodySm,
    color: Colors.light.textMuted,
    marginTop: Spacing.half,
  },

  /* ---- requirement tags ---- */
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.22)',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  tagText: {
    fontSize: 11,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.accentInk,
  },

  /* ---- what you get ---- */
  getList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  getTile: {
    flexGrow: 1,
    flexBasis: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.md,
    padding: 10,
  },
  getIcon: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.light.primary,
    fontFamily: Fonts.display,
  },
  getText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.light.text,
    flexShrink: 1,
  },

  /* ---- location ---- */
  locRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  locText: {
    ...TypeScale.bodySm,
    flex: 1,
    color: Colors.light.text,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  mapButtonText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primaryDark,
  },

  /* ---- host strip ---- */
  hostStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.lg,
    padding: 13,
  },
  hostAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostAvatarText: {
    fontFamily: Fonts.display,
    fontWeight: '800',
    fontSize: 17,
    color: Colors.light.onPrimary,
  },
  hostCol: {
    flex: 1,
    gap: 3,
  },
  hostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  hostName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.light.text,
  },
  hostCap: {
    ...TypeScale.caption,
    fontWeight: '700',
    color: Colors.light.textMuted,
  },

  /* ---- match rows ---- */
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.half,
  },
  matchText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.light.text,
    flex: 1,
  },

  /* ---- tail ---- */
  appBox: {
    marginHorizontal: Spacing.three,
    gap: Spacing.two,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  appTitle: {
    ...TypeScale.caption,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: Colors.light.textMuted,
  },
  appliedText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  tailBtns: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },

  /* ---- sticky cta (prototype .sticky-cta) ---- */
  ctaBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.light.surface,
    borderTopWidth: 1,
    borderTopColor: SoftLine.rule,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.mid,
    // prototype .sticky-cta: hairline + shadow thrown ABOVE the bar
    ...Elevation.barTop,
    ...Elevation.sheet,
  },
  ctaNote: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
    textAlign: 'center',
    fontFamily: Fonts.bodySemi,
  },

  /* ---- summary card over the photo ---- */
  summary: {
    marginTop: -30,
    marginHorizontal: Spacing.three,
    backgroundColor: Colors.light.surface,
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.mid,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.lift,
    shadowOpacity: 0.1,
    shadowOffset: { width: 3, height: 4 },
    shadowRadius: 12,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
  },
  catChipText: {
    fontSize: 11.5,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.accentInk,
  },
  paySpacer: { flex: 1 },
  seatsInline: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  factStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.mid,
    paddingTop: Spacing.mid,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  factText: {
    fontSize: 12,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },

  /* ---- sections ---- */
  section: {
    gap: Spacing.two,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  /** Swiss section label: uppercase, tracked, with a hairline rule. */
  sectionTitle: {
    ...TypeScale.section,
    fontSize: 11.5,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: Colors.light.primary,
    paddingBottom: 8,
    marginBottom: 2,
    borderBottomWidth: 1,
    borderBottomColor: SoftLine.rule,
  },

  /* ---- what you get ---- */
  getGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  getIconWrap: {
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.card,
  },
  getCol: { flexShrink: 1, gap: 1 },
  getNote: {
    fontSize: 11.5,
    color: Colors.light.textMuted,
    fontFamily: Fonts.body,
  },
  tagNeutral: {
    backgroundColor: Colors.light.accentTint,
    borderColor: Colors.light.accentSoft,
  },

  /* ---- match ---- */
  matchPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  matchPillOk: {
    backgroundColor: Colors.light.accentTint,
    borderColor: Colors.light.accentSoft,
  },
  matchPillNo: {
    backgroundColor: Colors.light.warningSoft,
    borderColor: Colors.light.warningSoft,
  },
  matchPillText: { fontSize: 11.5, fontWeight: '700' },
  matchPillTextOk: { color: Colors.light.primaryDeep },
  matchPillTextNo: { color: Colors.light.warning },
  matchHint: {
    fontSize: 11.5,
    color: Colors.light.textMuted,
    fontFamily: Fonts.body,
  },

  /* ---- quiet footer ---- */
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.three,
  },
  reportText: {
    fontSize: 12,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textDecorationLine: 'underline',
  },

  /* ---- sticky CTA ---- */
  ctaPay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaBtn: { flex: 1 },
});
