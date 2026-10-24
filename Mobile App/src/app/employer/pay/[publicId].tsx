import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { phase1PaymentsApi, type PaymentOrder } from '@/api/payments';
import { Button, Card, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { useT } from '@/i18n';
import { showAlert } from '@/lib/alert';

/**
 * Phase 1 employer checkout (mock provider).
 * The server computes every amount and owns every state transition; this
 * screen only displays the preview and triggers the simulated provider.
 * The "mock" nature is labelled on the amount card and the pay button —
 * this is not a Razorpay/live checkout.
 */

export default function EmployerPayScreen() {
  const { publicId } = useLocalSearchParams<{ publicId: string }>();
  const { t } = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const [order, setOrder] = useState<PaymentOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const preview = useQuery({
    queryKey: ['payment-preview', publicId],
    queryFn: () => phase1PaymentsApi.preview(publicId),
    enabled: !!publicId,
    retry: 1,
  });

  const start = useMutation({
    mutationFn: async () => {
      setBusy(true);
      const created = await phase1PaymentsApi.create(publicId);
      setOrder(created);
      const confirmed = await phase1PaymentsApi.confirm(created.publicId);
      setOrder(confirmed);
      await qc.invalidateQueries({ queryKey: ['payment-preview', publicId] });
      await qc.invalidateQueries({ queryKey: ['job-earnings', publicId] });
      return confirmed;
    },
    onError: (e) => showAlert(t.payments.payFailed, errorMessage(e)),
    onSettled: () => setBusy(false),
  });

  const confirmExisting = useMutation({
    mutationFn: async (o: PaymentOrder) => {
      setBusy(true);
      const confirmed = await phase1PaymentsApi.confirm(o.publicId);
      setOrder(confirmed);
      await qc.invalidateQueries({ queryKey: ['payment-preview', publicId] });
      return confirmed;
    },
    onError: (e) => showAlert(t.payments.payFailed, errorMessage(e)),
    onSettled: () => setBusy(false),
  });

  if (preview.isLoading) {
    return (
      <Screen title={t.payments.payTitle}>
        <View style={s.center}>
          <ActivityIndicator color={Colors.light.primary} />
        </View>
      </Screen>
    );
  }

  if (preview.error || !preview.data) {
    return (
      <Screen title={t.payments.payTitle}>
        <Card title={t.payments.payLoadError}>
          <Text style={s.muted}>{errorMessage(preview.error)}</Text>
          <Button label={t.common.retry} onPress={() => void preview.refetch()} />
        </Card>
      </Screen>
    );
  }

  const p = preview.data;
  const shown = order ?? null;
  const status = shown?.status ?? p.existingOrder?.status ?? null;

  return (
    <Screen title={t.payments.payTitle} headerSub={p.jobTitle}>
      <Card title={t.payments.breakdown}>
        <View style={s.mockNote}>
          <Ionicons name="flask-outline" size={16} color={Colors.light.warning} />
          <Text style={s.mockNoteText}>{t.payments.mockNotice}</Text>
        </View>
        <Row label={t.payments.gross} value={rupees(p.grossPaise)} />
        <Row
          label={t.payments.commission((p.commissionRateBp / 100).toFixed(2))}
          value={`− ${rupees(p.commissionPaise)}`}
          tone="muted"
        />
        <Row label={t.payments.net} value={rupees(p.netPaise)} strong />
        <View style={s.divider} />
        <Row label={t.payments.gatewayFee} value={rupees(p.gatewayFeePaise)} tone="muted" />
        <Row label={t.payments.taxes} value={rupees(p.taxPaise)} tone="muted" />
        <Row label={t.payments.youPay} value={rupees(p.totalPaise)} strong />
      </Card>

      <Card title={t.payments.perWorker}>
        {p.allocations.map((a) => (
          <View key={a.earningPublicId} style={s.workerRow}>
            <Text numberOfLines={1} style={s.workerName}>
              {a.workerName}
            </Text>
            <Text style={s.workerAmount}>{rupees(a.netPaise)}</Text>
          </View>
        ))}
      </Card>

      {status ? (
        <Card title={t.payments.statusTitle}>
          <View style={s.statusRow}>
            <StatusChip status={status} />
          </View>
          {shown?.failureReason ? <Text style={s.error}>{shown.failureReason}</Text> : null}
          {shown?.providerOrderId ? (
            <Text style={s.muted}>{t.payments.refOf(shown.providerOrderId)}</Text>
          ) : null}
        </Card>
      ) : null}

      {p.blockedReason && !shown ? (
        <Card title={t.payments.notReady}>
          <Text style={s.muted}>{p.blockedReason}</Text>
        </Card>
      ) : null}

      {busy ? (
        <View style={s.center}>
          <ActivityIndicator color={Colors.light.primary} />
          <Text style={s.muted}>{t.payments.mockBusy}</Text>
        </View>
      ) : null}

      {!shown && p.collectable ? (
        <Button label={t.payments.mockPay(rupees(p.totalPaise))} onPress={() => start.mutate()} primary />
      ) : null}

      {shown && shown.status !== 'PAID' && shown.status !== 'REFUNDED' ? (
        <Button
          label={t.payments.completeMock}
          onPress={() => confirmExisting.mutate(shown)}
          primary
        />
      ) : null}

      {shown?.status === 'PAID' ? (
        <View style={s.success}>
          <Ionicons name="checkmark-circle" size={20} color={Colors.light.success} />
          <Text style={s.successText}>{t.payments.paidNote}</Text>
        </View>
      ) : null}

      <Button label={t.common.back} onPress={() => router.back()} />
    </Screen>
  );
}

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;

function Row({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'muted';
}) {
  return (
    <View style={s.row}>
      <Text style={[s.label, tone === 'muted' && s.muted]}>{label}</Text>
      <Text style={[s.value, strong && s.strong, tone === 'muted' && s.muted]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  mockNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.warningSoft,
    borderColor: Colors.light.warning,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  mockNoteText: { flex: 1, color: Colors.light.warning, fontFamily: Fonts.bodySemi, ...TypeScale.bodySm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  label: { color: Colors.light.text, fontFamily: Fonts.body, ...TypeScale.body },
  value: { color: Colors.light.text, fontFamily: Fonts.body, ...TypeScale.body },
  strong: { fontFamily: Fonts.bodyBold, ...TypeScale.titleSm },
  muted: { color: Colors.light.textMuted, fontFamily: Fonts.body, ...TypeScale.bodySm },
  divider: { height: 1, backgroundColor: Colors.light.line, marginVertical: Spacing.two },
  workerRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  workerName: { flex: 1, color: Colors.light.text, fontFamily: Fonts.body, ...TypeScale.body },
  workerAmount: { color: Colors.light.text, fontFamily: Fonts.bodyBold, ...TypeScale.body },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.two },
  error: { color: Colors.light.danger, fontFamily: Fonts.body, ...TypeScale.bodySm, marginTop: Spacing.two },
  success: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.sageSurface,
    borderRadius: Radius.md,
    padding: Spacing.three,
  },
  successText: { flex: 1, color: Colors.light.text, fontFamily: Fonts.body, ...TypeScale.bodySm },
});
