import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { phase1PaymentsApi, type WorkerPayout } from '@/api/payments';
import { MoneyDisplay } from '@/components/marketplace';
import { Skeleton, SkeletonLines } from '@/components/motion';
import { EmptyState } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { useT } from '@/i18n';

/**
 * Worker payout history — backend-confirmed states only. Copy rides the
 * locale (useT); money renders through MoneyDisplay (paise-exact).
 */

export default function PayoutsScreen() {
  const { t } = useT();
  const router = useRouter();
  const list = useQuery({
    queryKey: ['my-payouts'],
    queryFn: () => phase1PaymentsApi.myPayouts(),
    retry: 1,
  });

  if (list.isLoading) {
    return (
      <Screen title={t.payments.payoutsTitle}>
        {[0, 1, 2].map((i) => (
          <View key={`payout-skel-${i}`} style={s.skelCard}>
            <Skeleton width="55%" height={16} />
            <SkeletonLines lines={2} />
          </View>
        ))}
      </Screen>
    );
  }

  if (list.error) {
    return (
      <Screen title={t.payments.payoutsTitle}>
        <View style={s.card}>
          <Text style={s.cardTitle}>{t.payments.payoutsLoadError}</Text>
          <Text style={s.muted}>{errorMessage(list.error)}</Text>
          <Button label={t.common.retry} onPress={() => void list.refetch()} />
        </View>
      </Screen>
    );
  }

  const rows = list.data ?? [];
  if (rows.length === 0) {
    return (
      <Screen title={t.payments.payoutsTitle}>
        <EmptyState
          icon="wallet-outline"
          title={t.payments.payoutsEmptyTitle}
          message={t.payments.payoutsEmptyBody}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t.payments.payoutsTitle} headerSub={t.payments.payoutsSub}>
      {rows.map((p) => (
        <PayoutCard key={p.publicId} payout={p} />
      ))}
      <Button label={t.common.back} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

function PayoutCard({ payout }: { payout: WorkerPayout }) {
  const { t } = useT();
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text numberOfLines={2} style={s.cardTitle}>
          {payout.jobTitle || t.payments.fallbackTitle}
        </Text>
        <StatusChip status={payout.status} size="sm" />
      </View>

      <MoneyDisplay amountPaise={payout.amountPaise} size="md" />

      <View style={s.metaBlock}>
        {payout.providerTransferId ? (
          <Text numberOfLines={1} style={s.meta}>
            {t.payments.transferRef(payout.providerTransferId)}
          </Text>
        ) : null}
        {payout.failureReason ? (
          <Text numberOfLines={2} style={s.error}>
            {payout.failureReason}
          </Text>
        ) : null}
        <Text numberOfLines={2} style={s.meta}>
          {payout.status === 'PAID' && payout.paidAt
            ? t.payments.paidStamp(new Date(payout.paidAt).toLocaleString('en-IN'))
            : t.payments.createdStamp(new Date(payout.createdAt).toLocaleString('en-IN'))}
        </Text>
        <Text numberOfLines={1} style={s.meta}>
          {t.payments.payoutRef(payout.publicId)}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  /** same shape as the payout card so the skeleton holds the layout */
  skelCard: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  card: {
    gap: Spacing.two,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  cardTitle: {
    ...TypeScale.cardTitle,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
    flex: 1,
    minWidth: 0,
  },
  metaBlock: {
    gap: Spacing.half,
    borderTopWidth: 1,
    borderTopColor: Colors.light.line,
    paddingTop: Spacing.two,
  },
  muted: { color: Colors.light.textMuted, fontFamily: Fonts.body, ...TypeScale.bodySm },
  meta: {
    color: Colors.light.textMuted,
    fontFamily: Fonts.bodyMedium,
    ...TypeScale.caption,
    lineHeight: 17,
  },
  error: {
    color: Colors.light.danger,
    fontFamily: Fonts.bodySemi,
    ...TypeScale.caption,
    lineHeight: 17,
  },
});
