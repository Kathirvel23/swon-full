import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { phase1PaymentsApi, type PaymentOrder } from '@/api/payments';
import { EmptyState } from '@/components/patterns';
import { Button, Card, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { useMoneyCapabilities } from '@/api/capabilities';
import { useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { rupees } from '@/lib/format';

/**
 * Phase 1 employer checkout (mock provider).
 * The server computes every amount and owns every state transition; this
 * screen only displays the preview and triggers the simulated provider.
 * The "mock" nature is labelled on the amount card and the pay button —
 * this is not a Razorpay/live checkout.
 *
 * Presentation pass (Navy + Mint): white cards, hairline dividers, a navy
 * total row, tabular money figures and `StatusChip` for the order state. No
 * amount, mutation, query key or navigation target changed.
 */

export default function EmployerPayScreen() {
  const { publicId } = useLocalSearchParams<{ publicId: string }>();
  const { t } = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const [order, setOrder] = useState<PaymentOrder | null>(null);
  const [busy, setBusy] = useState(false);

  /** Online collection exists only where the SERVER says a provider is wired. */
  const { paymentsLive } = useMoneyCapabilities();

  const preview = useQuery({
    queryKey: ['payment-preview', publicId],
    queryFn: () => phase1PaymentsApi.preview(publicId),
    // Production builds never call the checkout: the provider is disabled there,
    // and a deep link must not reach a mock-gateway button that 503s.
    enabled: paymentsLive && !!publicId,
    retry: 1,
  });

  /**
   * Provider-agnostic settlement wait. The server owns the status: the phone
   * opens the hosted checkout and then polls the order until the webhook has
   * moved it. The client never claims a payment succeeded.
   */
  const waitForSettlement = async (orderPublicId: string): Promise<PaymentOrder> => {
    const terminal = new Set(['PAID', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED']);
    let latest = await phase1PaymentsApi.order(orderPublicId);
    for (let i = 0; i < 60 && !terminal.has(latest.status); i += 1) {
      await new Promise((r) => setTimeout(r, 3000));
      latest = await phase1PaymentsApi.order(orderPublicId);
    }
    return latest;
  };

  const start = useMutation({
    mutationFn: async () => {
      setBusy(true);
      const created = await phase1PaymentsApi.create(publicId);
      setOrder(created);

      // Mock provider (development only): there is no real hosted page, so the
      // existing dev confirm keeps the flow usable. Never reached in production.
      const settled =
        created.provider === 'mock'
          ? await phase1PaymentsApi.confirm(created.publicId)
          : await (async () => {
              if (created.checkoutUrl) {
                await WebBrowser.openBrowserAsync(created.checkoutUrl, {
                  toolbarColor: Colors.light.primary,
                  enableBarCollapsing: true,
                });
              }
              return waitForSettlement(created.publicId);
            })();

      setOrder(settled);
      await qc.invalidateQueries({ queryKey: ['payment-preview', publicId] });
      await qc.invalidateQueries({ queryKey: ['job-earnings', publicId] });
      return settled;
    },
    onError: (e) => showAlert(t.payments.payFailed, errorMessage(e)),
    onSettled: () => setBusy(false),
  });

  const confirmExisting = useMutation({
    mutationFn: async (o: PaymentOrder) => {
      setBusy(true);
      // Only the mock gateway can be confirmed from the client; a real order
      // settles exclusively through the provider webhook.
      if (o.provider !== 'mock') {
        setBusy(false);
        return o;
      }
      const confirmed = await phase1PaymentsApi.confirm(o.publicId);
      setOrder(confirmed);
      await qc.invalidateQueries({ queryKey: ['payment-preview', publicId] });
      return confirmed;
    },
    onError: (e) => showAlert(t.payments.payFailed, errorMessage(e)),
    onSettled: () => setBusy(false),
  });

  if (!paymentsLive) {
    // Deep link or a stale build: explain plainly instead of showing a checkout
    // button the server will refuse.
    return (
      <Screen title={t.payments.payTitle}>
        <View style={s.stateCard}>
          <EmptyState
            icon="flask-outline"
            title={t.payments.notLiveTitle}
            message={t.payments.notLive}
            actionLabel={t.common.back}
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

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
        <View style={s.stateCard}>
          <EmptyState
            icon="alert-circle-outline"
            title={t.payments.payLoadError}
            message={errorMessage(preview.error)}
            actionLabel={t.common.retry}
            onAction={() => void preview.refetch()}
          />
        </View>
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
        <View style={s.rows}>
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
          <Row label={t.payments.youPay} value={rupees(p.totalPaise)} total />
        </View>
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

function Row({
  label,
  value,
  strong,
  tone,
  total,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'muted';
  /** the amount the host actually pays — navy block, hero figure */
  total?: boolean;
}) {
  const muted = tone === 'muted';
  return (
    <View style={[s.row, total === true && s.rowTotal]}>
      <Text numberOfLines={2} style={[s.label, muted && s.muted, total === true && s.labelTotal]}>
        {label}
      </Text>
      <Text
        style={[
          s.value,
          strong === true && s.strong,
          muted && s.muted,
          total === true && s.valueTotal,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  /** white surface around a full-branch empty/error state */
  stateCard: {
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.two,
  },
  mockNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.warningSoft,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.two,
  },
  mockNoteText: {
    flex: 1,
    color: Colors.light.warningInk,
    fontFamily: Fonts.bodySemi,
    ...TypeScale.caption,
    fontSize: 12,
    lineHeight: 17,
  },
  rows: { gap: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: Spacing.one + 2,
  },
  /** total block: navy text on a soft mint field, the one figure that leads */
  rowTotal: {
    marginTop: Spacing.two,
    backgroundColor: Colors.light.accentTint,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.mid,
  },
  label: {
    flex: 1,
    flexShrink: 1,
    color: Colors.light.text,
    fontFamily: Fonts.body,
    ...TypeScale.bodySm,
  },
  labelTotal: {
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primary,
    fontSize: 15,
    lineHeight: 20,
  },
  value: {
    color: Colors.light.text,
    fontFamily: Fonts.bodySemi,
    ...TypeScale.bodySm,
    fontVariant: ['tabular-nums'],
  },
  strong: {
    fontFamily: Fonts.displaySemi,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.light.primary,
  },
  valueTotal: {
    fontFamily: Fonts.display,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.light.primary,
    letterSpacing: -0.3,
  },
  muted: { color: Colors.light.textMuted, fontFamily: Fonts.body },
  divider: { height: 1, backgroundColor: Colors.light.border, marginVertical: Spacing.two },
  workerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: Spacing.one + 2,
  },
  workerName: {
    flex: 1,
    minWidth: 0,
    color: Colors.light.text,
    fontFamily: Fonts.bodyMedium,
    ...TypeScale.bodySm,
  },
  workerAmount: {
    color: Colors.light.primary,
    fontFamily: Fonts.displaySemi,
    fontSize: 15,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  error: {
    color: Colors.light.danger,
    fontFamily: Fonts.body,
    ...TypeScale.bodySm,
    marginTop: Spacing.one,
  },
  success: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.successSoft,
    borderRadius: Radius.md,
    padding: Spacing.three,
  },
  successText: {
    flex: 1,
    color: Colors.light.text,
    fontFamily: Fonts.bodySemi,
    ...TypeScale.bodySm,
  },
});
