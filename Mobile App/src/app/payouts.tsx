import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { phase1PaymentsApi, type WorkerPayout } from '@/api/payments';
import { Button, Card, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Colors, Fonts, Spacing, TypeScale } from '@/constants/theme';
import { useT } from '@/i18n';

/**
 * Worker payout history — backend-confirmed states only. Copy rides the
 * locale (useT); the rupees() formatter stays en-IN by contract.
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
        <View style={s.center}>
          <ActivityIndicator color={Colors.light.primary} />
        </View>
      </Screen>
    );
  }

  if (list.error) {
    return (
      <Screen title={t.payments.payoutsTitle}>
        <Card title={t.payments.payoutsLoadError}>
          <Text style={s.muted}>{errorMessage(list.error)}</Text>
          <Button label={t.common.retry} onPress={() => void list.refetch()} />
        </Card>
      </Screen>
    );
  }

  const rows = list.data ?? [];
  if (rows.length === 0) {
    return (
      <Screen title={t.payments.payoutsTitle}>
        <Card title={t.payments.payoutsEmptyTitle}>
          <Text style={s.muted}>{t.payments.payoutsEmptyBody}</Text>
          <Button label={t.common.back} onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title={t.payments.payoutsTitle} headerSub={t.payments.payoutsSub}>
      {rows.map((p) => (
        <PayoutCard key={p.publicId} payout={p} />
      ))}
      <Button label={t.common.back} onPress={() => router.back()} />
    </Screen>
  );
}

function PayoutCard({ payout }: { payout: WorkerPayout }) {
  const { t } = useT();
  return (
    <Card title={payout.jobTitle || t.payments.fallbackTitle}>
      <View style={s.row}>
        <Text style={s.amount}>{rupees(payout.amountPaise)}</Text>
        <StatusChip status={payout.status} />
      </View>
      {payout.providerTransferId ? (
        <Text style={s.meta}>{t.payments.transferRef(payout.providerTransferId)}</Text>
      ) : null}
      {payout.failureReason ? <Text style={s.error}>{payout.failureReason}</Text> : null}
      <Text style={s.meta}>
        {payout.status === 'PAID' && payout.paidAt
          ? t.payments.paidStamp(new Date(payout.paidAt).toLocaleString('en-IN'))
          : t.payments.createdStamp(new Date(payout.createdAt).toLocaleString('en-IN'))}
      </Text>
      <Text style={s.meta}>{t.payments.payoutRef(payout.publicId)}</Text>
    </Card>
  );
}

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;

const s = StyleSheet.create({
  center: { alignItems: 'center', paddingVertical: Spacing.five },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amount: { color: Colors.light.text, fontFamily: Fonts.bodyBold, ...TypeScale.titleSm },
  muted: { color: Colors.light.textMuted, fontFamily: Fonts.body, ...TypeScale.bodySm },
  meta: {
    color: Colors.light.textMuted,
    fontFamily: Fonts.body,
    ...TypeScale.bodySm,
    marginTop: Spacing.one,
  },
  error: { color: Colors.light.danger, fontFamily: Fonts.body, ...TypeScale.bodySm, marginTop: Spacing.one },
});
