import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { roleChangeApi, type RoleChangeRequest, type RoleChangeRole } from '@/api/roleChange';
import { AttentionBanner } from '@/components/marketplace';
import { Skeleton } from '@/components/motion';
import { SectionHeading, SoftSurface } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { IconButton } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/i18n';

/**
 * Conversion screen — what the user asked for and what happens next.
 *
 * Entry: "Switch role" on either profile → reason sheet → this screen. It is
 * read-only over the server's request record: PENDING shows the wait, APPROVED
 * shows the new role is live, REJECTED shows the note. Nothing here flips a
 * role — support does that (POST /admin/role-changes/:id/decide), which keeps
 * "one role per account" honest and gives the user a real answer either way.
 */
export default function SwitchRoleScreen() {
  const { t } = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const copy = t.profileUi;

  const query = useQuery({
    queryKey: ['role-change'],
    queryFn: roleChangeApi.latest,
    retry: 1,
    // While support is deciding, pick the answer up without a manual refresh.
    refetchInterval: (q) => (q.state.data?.request?.status === 'PENDING' ? 15000 : false),
  });

  const withdraw = useMutation({
    mutationFn: roleChangeApi.withdraw,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['role-change'] });
    },
  });

  const request = query.data?.request ?? null;
  const roleLabel = (role: RoleChangeRole) =>
    role === 'worker' ? t.common.roleWorker : t.common.roleEmployer;

  const back = (
    <IconButton
      name="chevron-back"
      accessibilityLabel={copy.switchRoleBack}
      onPress={() => router.back()}
    />
  );

  return (
    <Screen title={copy.switchRole} headerLeft={back} canvas="soft">
      {query.isLoading ? (
        <View style={s.loading}>
          <Skeleton width="100%" height={132} radius={Radius.lg} />
          <Skeleton width="100%" height={88} radius={Radius.lg} />
          <Skeleton width="100%" height={180} radius={Radius.lg} />
        </View>
      ) : query.isError ? (
        <AttentionBanner
          tone="coral"
          icon="alert-circle"
          message={errorMessage(query.error)}
          actionLabel={t.common.retry}
          onAction={() => void query.refetch()}
        />
      ) : request == null ? (
        <SoftSurface padding={Spacing.four} style={s.empty}>
          <View style={s.emptyIcon}>
            <Ionicons name="swap-horizontal" size={26} color={Colors.light.accentInk} />
          </View>
          <Text style={s.emptyTitle}>{copy.switchRoleEmptyTitle}</Text>
          <Text style={s.emptyBody}>{copy.switchRoleEmptyBody}</Text>
          <Button label={copy.switchRoleBack} onPress={() => router.back()} />
        </SoftSurface>
      ) : (
        <View style={s.stack}>
          {/* from → to */}
          <SoftSurface padding={Spacing.three}>
            <View style={s.roles}>
              <View style={s.role}>
                <Text style={s.roleCaption}>{copy.switchRoleNow}</Text>
                <View style={s.roleRow}>
                  <View style={s.roleIcon}>
                    <Ionicons
                      name={request.fromRole === 'worker' ? 'construct-outline' : 'briefcase-outline'}
                      size={18}
                      color={Colors.light.accentInk}
                    />
                  </View>
                  <Text style={s.roleName} numberOfLines={1}>
                    {roleLabel(request.fromRole)}
                  </Text>
                </View>
              </View>

              <Ionicons name="arrow-forward" size={18} color={Colors.light.textMuted} />

              <View style={s.role}>
                <Text style={s.roleCaption}>{copy.switchRoleTo}</Text>
                <View style={s.roleRow}>
                  <View style={[s.roleIcon, s.roleIconTarget]}>
                    <Ionicons
                      name={request.toRole === 'worker' ? 'construct-outline' : 'briefcase-outline'}
                      size={18}
                      color={Colors.light.primary}
                    />
                  </View>
                  <Text style={[s.roleName, s.roleNameTarget]} numberOfLines={1}>
                    {roleLabel(request.toRole)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={s.statusRow}>
              <StatusPill status={request.status} label={statusLabel(request, copy)} />
              <Text style={s.sentLine}>
                {copy.roleNow}: {shortDate(request.createdAt)}
              </Text>
            </View>
          </SoftSurface>

          {/* what the server says now */}
          {request.status === 'PENDING' ? (
            <AttentionBanner
              tone="amber"
              icon="time-outline"
              message={copy.switchRolePendingTitle}
              sub={copy.switchRolePendingBody}
            />
          ) : request.status === 'APPROVED' ? (
            <AttentionBanner
              tone="green"
              icon="checkmark-circle"
              message={copy.switchRoleApprovedTitle}
              sub={copy.switchRoleApprovedBody}
            />
          ) : request.status === 'REJECTED' ? (
            <AttentionBanner
              tone="coral"
              icon="close-circle"
              message={copy.switchRoleRejectedTitle}
              sub={
                request.decisionNote
                  ? `${copy.switchRoleRejectedBody} ${request.decisionNote}`
                  : copy.switchRoleRejectedBody
              }
            />
          ) : (
            <AttentionBanner
              tone="blue"
              icon="information-circle"
              message={copy.switchRoleWithdrawn}
              sub={copy.switchRoleEmptyBody}
            />
          )}

          {/* consequences, stated before they happen */}
          <View style={s.block}>
            <SectionHeading title={copy.switchRoleChangesTitle} icon="swap-horizontal-outline" />
            <View style={s.lines}>
              <Line
                text={request.toRole === 'worker' ? copy.switchRoleMoveToWorker : copy.switchRoleMoveToEmployer}
              />
              <Line text={copy.switchRoleApprovalNote} />
              {request.workType ? (
                <Line
                  text={`${t.auth.workTypeLabel}: ${
                    request.workType === 'DAILY' ? t.auth.workTypeDaily : t.auth.workTypeContract
                  }`}
                  check
                />
              ) : null}
            </View>
          </View>

          <View style={s.block}>
            <SectionHeading title={copy.switchRoleKeptTitle} icon="shield-checkmark-outline" />
            <View style={s.lines}>
              <Line text={copy.switchRoleKept1} check />
              <Line text={copy.switchRoleKept2} check />
              <Line text={copy.switchRoleKept3} check />
            </View>
          </View>

          {/* the reason the user typed — kept and shown back */}
          <SoftSurface padding={Spacing.three}>
            <Text style={s.reasonLabel}>{copy.switchRoleReasonTitle}</Text>
            <Text style={s.reasonText}>{request.reason}</Text>
          </SoftSurface>

          <View style={s.actions}>
            {request.status === 'PENDING' ? (
              <Button
                label={copy.switchRoleWithdraw}
                variant="danger"
                loading={withdraw.isPending}
                onPress={() => withdraw.mutate()}
              />
            ) : null}
            <Button label={copy.switchRoleBack} primary onPress={() => router.back()} />
          </View>

          {withdraw.isError ? (
            <Text style={s.errorText}>{errorMessage(withdraw.error)}</Text>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

/** One supported/kept line — icon + copy, no bullet glyph guesswork. */
function Line({ text, check = false }: { text: string; check?: boolean }) {
  return (
    <View style={s.line}>
      <View style={[s.lineIcon, check && s.lineIconCheck]}>
        <Ionicons
          name={check ? 'checkmark' : 'arrow-forward'}
          size={13}
          color={check ? Colors.light.success : Colors.light.primary}
        />
      </View>
      <Text style={s.lineText}>{text}</Text>
    </View>
  );
}

/** Status chip — same navy/mint language as the app's status pills. */
function StatusPill({
  status,
  label,
}: {
  status: RoleChangeRequest['status'];
  label: string;
}) {
  const tone =
    status === 'APPROVED'
      ? Colors.light.successSoft
      : status === 'REJECTED'
        ? Colors.light.dangerSoft
        : status === 'WITHDRAWN'
          ? Colors.light.neutralSoft
          : Colors.light.warningSoft;
  const ink =
    status === 'APPROVED'
      ? Colors.light.success
      : status === 'REJECTED'
        ? Colors.light.danger
        : status === 'WITHDRAWN'
          ? Colors.light.textSecondary
          : Colors.light.warningInk;
  return (
    <View style={[s.pill, { backgroundColor: tone }]}>
      <Text style={[s.pillText, { color: ink }]}>{label}</Text>
    </View>
  );
}

function statusLabel(request: RoleChangeRequest, copy: ReturnType<typeof useT>['t']['profileUi']) {
  switch (request.status) {
    case 'APPROVED':
      return copy.switchRoleApprovedTitle.split(' —')[0];
    case 'REJECTED':
      return copy.switchRoleRejectedTitle;
    case 'WITHDRAWN':
      return copy.switchRoleWithdrawn;
    default:
      return copy.switchRoleRowPending;
  }
}

/** "28 Nov" — Hermes-free formatting, no Intl dependency on old Android builds. */
function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

const s = StyleSheet.create({
  stack: { gap: Spacing.three },
  loading: { gap: Spacing.three },
  roles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  role: { flex: 1, gap: Spacing.one },
  roleCaption: {
    fontSize: 11,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
  },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  roleIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  roleIconTarget: { backgroundColor: Colors.light.neutralSoft },
  roleName: { fontSize: 16, fontFamily: Fonts.bodyBold, color: Colors.light.text, flexShrink: 1 },
  roleNameTarget: { color: Colors.light.primary },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.three,
    paddingTop: Spacing.mid,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.border,
  },
  sentLine: { fontSize: 12, fontFamily: Fonts.body, color: Colors.light.textMuted },
  pill: {
    paddingHorizontal: Spacing.mid,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  pillText: { fontSize: 12, fontFamily: Fonts.bodyBold },
  block: { gap: Spacing.two },
  lines: { gap: Spacing.two },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  lineIcon: {
    width: 22,
    height: 22,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.neutralSoft,
    marginTop: 1,
  },
  lineIconCheck: { backgroundColor: Colors.light.successSoft },
  lineText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: Fonts.body,
    color: Colors.light.textSecondary,
  },
  reasonLabel: {
    fontSize: 11,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
    marginBottom: Spacing.one,
  },
  reasonText: { fontSize: 14, lineHeight: 21, fontFamily: Fonts.body, color: Colors.light.text },
  actions: { gap: Spacing.two, marginTop: Spacing.one },
  errorText: { fontSize: 12, fontFamily: Fonts.body, color: Colors.light.danger },
  empty: { alignItems: 'center', gap: Spacing.two },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  emptyTitle: { fontSize: 16, fontFamily: Fonts.bodyBold, color: Colors.light.text },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: Fonts.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
});
