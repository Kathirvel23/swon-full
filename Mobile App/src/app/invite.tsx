import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { referralsApi, type ReferralReward } from '@/api/referrals';
import { BrandHeader } from '@/components/brandHeader';
import { CollapsibleScreen } from '@/components/collapsibleScreen';
import { Button } from '@/components/screen';
import { Colors, Elevation, Fonts, Radius, Spacing, Type } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { rupees } from '@/lib/format';

/**
 * "Invite & earn" — the worker-facing side of the referral program.
 *
 * Money facts only: the code is theirs, every figure comes from the API, and
 * the screen never implies a reward is payable before the invited friend has
 * actually worked (the backend releases both rewards on the first approved
 * shift, then stops at a monthly ceiling).
 */
export default function InviteScreen() {
  useT(); // re-render on a language switch
  const qc = useQueryClient();
  const [typed, setTyped] = useState('');

  const q = useQuery({ queryKey: ['referrals', 'me'], queryFn: referralsApi.me });

  const claim = useMutation({
    mutationFn: () => referralsApi.claim(typed),
    onSuccess: async () => {
      setTyped('');
      await qc.invalidateQueries({ queryKey: ['referrals', 'me'] });
      showAlert(en.invite.title, en.invite.claimed);
    },
    onError: (e: unknown) => showAlert(en.invite.claimTitle, errorMessage(e)),
  });

  const d = q.data;

  const shareCode = async () => {
    if (!d) return;
    try {
      await Share.share({ message: en.invite.shareMsg(d.code) });
    } catch {
      // share sheet dismissed — nothing to do
    }
  };

  const statusLabel = (r: ReferralReward): string => {
    if (r.status === 'EARNED') return en.invite.statusEarned;
    if (r.status === 'PAID') return en.invite.statusPaid;
    if (r.status === 'REJECTED') return en.invite.statusRejected;
    return en.invite.statusPending;
  };

  return (
    <CollapsibleScreen header={<BrandHeader title={en.invite.title} subtitle={en.invite.sub} />}>
      {d ? (
        <>
          {/* Their code — the one thing to read out loud or forward */}
          <View style={s.codeCard}>
            <Text style={s.codeLabel}>{en.invite.yourCode}</Text>
            <Text style={s.code}>{d.code}</Text>
            <Pressable style={s.shareBtn} onPress={shareCode} accessibilityRole="button">
              <Ionicons name="share-social-outline" size={18} color={Colors.light.text} />
              <Text style={s.shareText}>{en.invite.share}</Text>
            </Pressable>
          </View>

          <View style={s.stats}>
            <Stat label={en.invite.earned} value={rupees(d.earnedPaise)} />
            <Stat label={en.invite.pending} value={rupees(d.pendingPaise)} />
            <Stat label={en.invite.invited} value={String(d.invited)} />
          </View>

          <Text style={s.capNote}>
            {en.invite.capLeft}: {rupees(d.capRemainingPaise)}
          </Text>

          <View style={s.card}>
            <Text style={s.section}>{en.invite.rulesTitle}</Text>
            <Text style={s.rule}>
              {en.invite.rules(
                rupees(d.rules.signupPaise),
                rupees(d.rules.gigPaise),
                rupees(d.capPaise),
              )}
            </Text>
          </View>

          {/* A friend's code can only be attached while none is linked */}
          {d.rewards.length === 0 ? (
            <View style={s.card}>
              <Text style={s.section}>{en.invite.claimTitle}</Text>
              <TextInput
                value={typed}
                onChangeText={(v) => setTyped(v.toUpperCase())}
                placeholder={en.invite.claimHint}
                placeholderTextColor={Colors.light.textMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={6}
                style={s.input}
              />
              <Button
                label={en.invite.claim}
                onPress={() => claim.mutate()}
                loading={claim.isPending}
                disabled={typed.trim().length < 4}
              />
            </View>
          ) : null}

          <Text style={s.sectionOutside}>{en.invite.history}</Text>
          {d.rewards.length === 0 ? (
            <Text style={s.muted}>{en.invite.none}</Text>
          ) : (
            <View style={s.rows}>
              {d.rewards.map((r, i) => (
                <View
                  key={`${r.kind}-${r.createdAt}-${i}`}
                  style={[s.row, i === d.rewards.length - 1 && s.rowLast]}
                >
                  <View style={s.rowText}>
                    <Text style={s.rowTitle}>
                      {r.kind === 'SIGNUP' ? en.invite.kindSignup : en.invite.kindGig}
                    </Text>
                    <Text style={s.rowSub}>
                      {r.invitedPhone ?? ''} · {statusLabel(r)}
                    </Text>
                  </View>
                  <Text style={[s.amount, r.status === 'REJECTED' && s.muted]}>
                    {rupees(r.amountPaise)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
      ) : (
        <Text style={s.muted}>{q.isLoading ? en.common.loading : errorMessage(q.error)}</Text>
      )}
    </CollapsibleScreen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  codeCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.three,
    ...Elevation.card,
  },
  codeLabel: { ...Type.caption, color: Colors.light.textMuted },
  code: {
    ...Type.display,
    color: Colors.light.text,
    letterSpacing: 6,
    marginTop: Spacing.two,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: Spacing.mid,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.mid,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.backgroundSelected,
  },
  shareText: { ...Type.bodyStrong, color: Colors.light.text },
  stats: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.mid },
  stat: {
    flex: 1,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.md,
    padding: Spacing.mid,
    ...Elevation.card,
  },
  statValue: { ...Type.titleSm, color: Colors.light.text },
  statLabel: { ...Type.caption, color: Colors.light.textMuted, marginTop: 2 },
  capNote: { ...Type.caption, color: Colors.light.textMuted, marginTop: Spacing.two },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    marginTop: Spacing.mid,
    ...Elevation.card,
  },
  section: { ...Type.section, color: Colors.light.text },
  sectionOutside: { ...Type.section, color: Colors.light.text, marginTop: Spacing.three },
  rule: { ...Type.body, color: Colors.light.textMuted, marginTop: Spacing.one },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.mid,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
    ...Type.titleSm,
    letterSpacing: 4,
    color: Colors.light.text,
    fontFamily: Fonts.bodySemi,
  },
  rows: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    marginTop: Spacing.two,
    ...Elevation.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.mid,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  rowLast: { borderBottomWidth: 0 },
  rowText: { flex: 1 },
  rowTitle: { ...Type.bodyStrong, color: Colors.light.text },
  rowSub: { ...Type.caption, color: Colors.light.textMuted, marginTop: 2 },
  amount: { ...Type.bodyStrong, color: Colors.light.text },
  muted: { ...Type.caption, color: Colors.light.textMuted, marginTop: Spacing.two },
});
