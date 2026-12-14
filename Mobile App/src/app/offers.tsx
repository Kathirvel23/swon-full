import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { AppError, errorMessage } from '@/api/client';
import { matchingApi, type QuickMatchOffer } from '@/api/matching';
import { useKycGate } from '@/components/kycGate';
import { MoneyDisplay } from '@/components/marketplace';
import { Skeleton, SkeletonLines } from '@/components/motion';
import { EmptyState } from '@/components/patterns';
import { Button } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Colors, Elevation, Fonts, Gradients, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';

/** Reason code → chip label. Shared vocabulary with the matching domain
 *  reasonCodes() — unknown codes fall back to the candidates-screen reading. */
function reasonLabel(code: string): string {
  return en.quickmatch.reasons[code] ?? code.replace(/_/g, ' ').toLowerCase();
}

function mmss(totalMs: number): string {
  const s = Math.max(0, Math.floor(totalMs / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Prototype .count-ring — 92px countdown arc (mint progress, faint track). */
function FlashRing({ percent, time }: { percent: number; time: string }) {
  useT();
  const size = 92;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);
  return (
    <View style={styles.ringWrap} accessibilityLabel={`${time} left to respond`}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(255, 255, 255, 0.16)"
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
      <View style={styles.ringCenter} pointerEvents="none">
        <Text style={styles.ringTime}>{time}</Text>
      </View>
    </View>
  );
}

/** 56px thumb tile — the offer payload carries no photo, so the category
 *  glyph on the mint tile stands in (never a wrong-industry photo). */
function thumbIcon(title: string): keyof typeof Ionicons.glyphMap {
  const n = title.toLowerCase();
  if (n.includes('deliver') || n.includes('rid')) return 'bicycle';
  if (n.includes('construct') || n.includes('site')) return 'construct';
  if (n.includes('ware') || n.includes('load') || n.includes('pack')) return 'cube';
  if (n.includes('clean')) return 'brush';
  if (n.includes('event') || n.includes('cater')) return 'sparkles';
  if (n.includes('kitchen') || n.includes('cook') || n.includes('food')) return 'restaurant';
  return 'briefcase';
}

/**
 * Worker Quick Match offers — V3 full-screen FlashMatch: deep navy stage,
 * a countdown ring driven only by the offer's own `respondBy`/`windowStart`
 * timestamps, then big accept/decline actions. Accept = application created
 * instantly (source=QUICK_MATCH); the offer window is enforced server-side
 * (QUICKMATCH_EXPIRED). All of the original offer logic is untouched.
 */
export default function OffersScreen() {
  const { t } = useT();
  const router = useRouter();
  const qc = useQueryClient();
  /** KYC gate (M5): ACCEPT routes through apply, so it carries KYC_REQUIRED. */
  const { gate, gateSheet } = useKycGate();

  const offers = useQuery({ queryKey: ['my-offers'], queryFn: () => matchingApi.myOffers(), retry: 1 });

  // live clock for the FlashMatch ring — ticks from an effect, never during render
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const respond = useMutation({
    mutationFn: (v: { id: string; response: 'ACCEPT' | 'DECLINE'; fromGate?: boolean }) =>
      matchingApi.respond(v.id, v.response),
    onSuccess: (_data, v) => {
      showAlert(
        en.quickmatch.title,
        v.response === 'ACCEPT' ? en.quickmatch.accepted : en.quickmatch.declined,
      );
      void qc.invalidateQueries({ queryKey: ['my-offers'] });
      void qc.invalidateQueries({ queryKey: ['my-applications'] });
    },
    onError: (e, v) => {
      if (e instanceof AppError && e.code === 'KYC_REQUIRED' && v.response === 'ACCEPT') {
        if (v.fromGate) {
          // The gate-driven replay already ran — surface it, never loop on it.
          showAlert(en.quickmatch.title, errorMessage(e));
          return;
        }
        // gate() re-runs ACCEPT for this same offer once KYC reads VERIFIED;
        // until then it only opens the sheet (DECLINE keeps its old path).
        void gate(() => retryAccept(v.id, true));
        return;
      }
      showAlert(en.quickmatch.title, errorMessage(e));
    },
  });

  /** ACCEPT replayed after the gate — same offer id, one replay per tap. */
  const retryAccept = (id: string, fromGate: boolean) =>
    respond.mutate({ id, response: 'ACCEPT', fromGate });

  const rows = offers.data ?? [];
  const pendingRows = rows.filter((o: QuickMatchOffer) => o.status === 'PENDING');
  const doneRows = rows.filter((o: QuickMatchOffer) => o.status !== 'PENDING');
  const nowMs = now ?? offers.dataUpdatedAt;

  const minutesLeft = (o: QuickMatchOffer): number =>
    Math.max(0, Math.round((new Date(o.respondBy).getTime() - nowMs) / 60_000));

  const statusLine = (o: QuickMatchOffer): string => {
    if (o.status === 'PENDING') {
      return o.expiringSoon
        ? `${en.quickmatch.expiring} · ${en.quickmatch.expiresIn(minutesLeft(o))}`
        : en.quickmatch.statusPending;
    }
    if (o.status === 'ACCEPTED') return en.quickmatch.statusAccepted;
    if (o.status === 'DECLINED') return en.quickmatch.statusDeclined;
    if (o.status === 'EXPIRED') return en.quickmatch.statusExpired;
    return o.status;
  };

  // soonest pending offer drives the ring — respondBy/windowStart are real
  const soonest = pendingRows.reduce<QuickMatchOffer | null>((acc, o) => {
    const t = new Date(o.respondBy).getTime();
    if (Number.isNaN(t)) return acc;
    if (!acc) return o;
    return t < new Date(acc.respondBy).getTime() ? o : acc;
  }, null);
  const respondAt = soonest ? new Date(soonest.respondBy).getTime() : 0;
  const windowMs = soonest ? respondAt - new Date(soonest.windowStart).getTime() : 0;
  const remainingMs = Math.max(0, respondAt - nowMs);
  const ringPercent =
    windowMs > 0 ? Math.min(100, Math.max(0, (remainingMs / windowMs) * 100)) : remainingMs > 0 ? 100 : 0;

  const showRing = Boolean(soonest) && remainingMs > 0;
  const pendingCount = pendingRows.length;
  const subLine1 =
    pendingCount === 1 ? '1 urgent opportunity' : `${pendingCount} urgent opportunities`;

  const card = (o: QuickMatchOffer) => {
    const pending = o.status === 'PENDING';
    const urgent = pending && o.expiringSoon;
    return (
      <View key={o.publicId} style={[styles.flashCard, urgent && styles.flashCardUrgent]}>
        <View style={styles.fcTop}>
          <View style={styles.fcThumb}>
            <Ionicons name={thumbIcon(o.job.title)} size={24} color={Colors.light.accentInk} />
          </View>
          <View style={styles.fcText}>
            <Text numberOfLines={2} style={styles.fcTitle}>
              {o.job.title}
            </Text>
            <Text numberOfLines={1} style={styles.fcMeta}>
              {`${o.job.areaName ? `${o.job.areaName} · ` : ''}${o.job.city} · ${o.distanceBand}`}
            </Text>
            <Text numberOfLines={2} style={styles.fcMeta}>
              {o.requirementSnapshot}
            </Text>
          </View>
        </View>

        <View style={styles.fcPay}>
          <MoneyDisplay
            amountPaise={o.job.payAmountPaise}
            suffix={` / ${o.job.payType.toLowerCase()}`}
          />
          <StatusChip status={o.status} label={statusLine(o)} size="sm" />
        </View>

        {/* why you matched — reason-code chips (absent payload ⇒ nothing) */}
        {o.reasonCodes && o.reasonCodes.length > 0 ? (
          <View style={styles.whyBox}>
            <Text style={styles.whyTitle}>{`${en.quickmatch.whyMatched}:`}</Text>
            <View style={styles.whyRow}>
              {o.reasonCodes.slice(0, 4).map((code) => (
                <View key={code} style={styles.whyChip}>
                  <Text numberOfLines={1} style={styles.whyChipText}>{`✓ ${reasonLabel(code)}`}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {pending ? (
          <View style={styles.btnRow}>
            <View style={styles.btnGrow}>
              <Button
                label={en.quickmatch.accept}
                variant="primary"
                size="lg"
                onPress={() => respond.mutate({ id: o.publicId, response: 'ACCEPT' })}
                disabled={respond.isPending}
              />
            </View>
            <View style={styles.btnFixed}>
              <Button
                label="VIEW"
                variant="outline"
                size="lg"
                onPress={() =>
                  router.push({ pathname: '/job/[publicId]', params: { publicId: o.job.publicId } })
                }
              />
            </View>
          </View>
        ) : null}
        {pending ? (
          <Button
            label={en.quickmatch.decline}
            variant="ghost"
            onPress={() => respond.mutate({ id: o.publicId, response: 'DECLINE' })}
            disabled={respond.isPending}
          />
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[...Gradients.deep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.headRow}>
          <View style={styles.kicker}>
            <View style={styles.kickerTile}>
              <Ionicons name="flash" size={15} color={Colors.light.onAccent} />
            </View>
            <Text numberOfLines={1} style={styles.kickerText}>
              {en.quickmatch.title}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={en.common.back}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={18} color={Colors.light.onPrimary} />
          </Pressable>
        </View>

        <ScrollView style={styles.scrollFlex} contentContainerStyle={styles.scroll}>
          <Text style={styles.sub}>
            {pendingCount > 0 ? (
              <>
                {subLine1}
                {'\n'}
                <Text style={styles.subEm}>{t.quickmatch.offersNearLine}</Text>
              </>
            ) : (
              en.quickmatch.offersTitle
            )}
          </Text>

          {offers.isError ? <Text style={styles.error}>{errorMessage(offers.error)}</Text> : null}

          {/* first load: hold the card shape so the screen does not jump */}
          {offers.isLoading ? (
            <>
              {[0, 1].map((i) => (
                <View key={`offer-skel-${i}`} style={styles.flashCard}>
                  <Skeleton width="60%" height={18} />
                  <SkeletonLines lines={2} />
                  <Skeleton width="40%" height={16} />
                </View>
              ))}
            </>
          ) : null}

          {showRing ? (
            <View style={styles.ringBlock}>
              <Text style={styles.ringCap}>{t.quickmatch.offersHeld}</Text>
              <FlashRing percent={ringPercent} time={mmss(remainingMs)} />
              <Text style={styles.ringSub}>
                {en.quickmatch.expiresIn(minutesLeft(soonest as QuickMatchOffer))}
              </Text>
            </View>
          ) : null}

          {rows.length === 0 && !offers.isLoading ? (
            <EmptyState
              tone="onDark"
              icon="flash-outline"
              title={en.quickmatch.offersTitle}
              message={en.quickmatch.offersEmpty}
              actionLabel={en.common.back}
              onAction={() => router.back()}
            />
          ) : null}

          {pendingRows.map((o: QuickMatchOffer) => card(o))}
          {doneRows.map((o: QuickMatchOffer) => card(o))}

          <View style={styles.actions}>
            <Button label={en.common.retry} variant="onDark" onPress={() => void offers.refetch()} />
            <Button label={en.common.back} variant="onDark" onPress={() => router.back()} />
          </View>

          <Text style={styles.contextNote}>{t.quickmatch.offersContextNote}</Text>
        </ScrollView>
      </SafeAreaView>

      {/* KYC gate sheet — the parked ACCEPT only re-fires after the flow */}
      {gateSheet}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.primaryDeep,
  },
  safe: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.mid,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.mid,
  },
  kicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexShrink: 1,
    minWidth: 0,
  },
  kickerTile: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accent,
  },
  kickerText: {
    ...TypeScale.title,
    fontSize: 16,
    fontFamily: Fonts.bodyBold,
    letterSpacing: -0.2,
    color: Colors.light.onPrimary,
    flexShrink: 1,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.onBrandSurface,
    borderWidth: 1,
    borderColor: Colors.light.onBrandBorder,
  },

  scrollFlex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.mid,
  },
  sub: {
    ...TypeScale.display,
    fontSize: 24,
    lineHeight: 30,
    fontFamily: Fonts.display,
    letterSpacing: -0.3,
    color: Colors.light.onPrimary,
  },
  subEm: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.accentSoft,
  },
  error: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.onBrandPending,
  },

  ringBlock: {
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
  ringCap: {
    ...TypeScale.caption,
    fontSize: 9,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    fontFamily: Fonts.bodyBold,
    color: Colors.light.onPrimarySoft,
    textAlign: 'center',
  },
  ringWrap: {
    width: 92,
    height: 92,
    marginTop: Spacing.one,
  },
  ringCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringTime: {
    fontSize: 24,
    fontFamily: Fonts.display,
    color: Colors.light.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  ringSub: {
    ...TypeScale.caption,
    fontSize: 10.5,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.onPrimarySoft,
    textAlign: 'center',
  },

  /* ---- flash card: a white surface on the navy stage ---- */
  flashCard: {
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    padding: 14,
    marginTop: Spacing.mid,
    gap: Spacing.mid,
    ...Elevation.lift,
    shadowOpacity: 0.22,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
  },
  /** Urgency is a 3px rule, not a loud fill. */
  flashCardUrgent: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.amber,
  },
  fcTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
  },
  fcThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
    flexShrink: 0,
  },
  fcText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  fcTitle: {
    ...TypeScale.cardTitle,
    fontSize: 13.5,
    fontFamily: Fonts.bodySemi,
    letterSpacing: -0.1,
    color: Colors.light.text,
  },
  fcMeta: {
    ...TypeScale.caption,
    fontSize: 10.5,
    lineHeight: 15,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    fontVariant: ['tabular-nums'],
  },
  fcPay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },

  /* ---- why you matched (compact reason-code chips, max 4) ---- */
  whyBox: {
    gap: Spacing.one,
  },
  whyTitle: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
  },
  whyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
  },
  whyChip: {
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.28)',
    backgroundColor: Colors.light.accentTint,
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 7,
    maxWidth: '100%',
  },
  whyChipText: {
    ...TypeScale.caption,
    fontSize: 9,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    fontFamily: Fonts.bodyBold,
    color: Colors.light.accentInk,
  },

  btnRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.two,
  },
  btnGrow: {
    flex: 1,
  },
  btnFixed: {
    width: 104,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  contextNote: {
    ...TypeScale.caption,
    fontSize: 10.5,
    lineHeight: 15,
    fontFamily: Fonts.body,
    color: Colors.light.onPrimarySoft,
    textAlign: 'center',
    marginTop: Spacing.mid,
  },
});
