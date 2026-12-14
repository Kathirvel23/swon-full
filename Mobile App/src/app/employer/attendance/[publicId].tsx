import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, TextInput, View } from 'react-native';

import { managerApi } from '@/api/manager';

import { errorMessage } from '@/api/client';
import { attendanceApi, type ProofPhoto, type RosterRow } from '@/api/attendance';
import { staffApi } from '@/api/staff';
import { AttendanceQR } from '@/components/QR';
import { CountdownRing, Sheet } from '@/components/feedback';
import { SectionHeading } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Avatar, Chip, StatusChip } from '@/components/ui';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale, statusColors } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { formatDayLabel, rupees } from '@/lib/format';

/**
 * V3 host attendance (prototype #e-attendance): date chip row → TODAY
 * presence card with the REAL token TTL countdown ring → the white QR card
 * (real scannable QR from the signed payload, rotating-code fallback) → the
 * roster cards with status chips and the untouched manual marks / approve /
 * complete flows, closing on the sticky footer bar.
 *
 * Presentation pass (Navy + Mint): white surfaces with restrained borders,
 * one shared section heading, chips from `StatusChip`, 16 px card padding and
 * a 24 px rhythm between blocks. No handler, query, payload or amount changed.
 */

const PRESENT_STATUSES = new Set(['CHECKED_IN', 'CHECKED_OUT', 'APPROVED']);
/** how many days the prototype-style date chip row offers (today backwards) */
const DAY_CHIPS = 7;

const isoOf = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const clock = (total: number): string =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

/** One roster card: avatar + name + state chip + manual actions. */
function RosterCard({
  row,
  onMarkIn,
  onMarkOut,
  onNoShow,
  onViewProof,
}: {
  row: RosterRow;
  onMarkIn: () => void;
  onMarkOut: () => void;
  onNoShow: () => void;
  onViewProof: () => void;
}) {
  useT();
  const a = row.attendance;
  const status = a?.status ?? 'NONE';
  const needsMark = !a || status === 'NOT_STARTED';
  const waiting = needsMark && Boolean(a);

  const meta: string[] = [];
  if (a?.checkInAt) {
    meta.push(
      `${en.attendance.youAreIn}: ${new Date(a.checkInAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
    );
  }
  if (typeof a?.durationMinutes === 'number') {
    meta.push(`${en.attendance.duration}: ${a.durationMinutes}`);
  }
  if (meta.length === 0) {
    meta.push(needsMark ? 'Not checked in · QR sent' : '—');
  }

  const actions: ReactNode[] = [];
  if (needsMark) {
    actions.push(
      <View key="in" style={s.grow}>
        <Button label={en.attendance.manualIn} variant="primary" size="md" onPress={onMarkIn} />
      </View>,
    );
  }
  if (status === 'CHECKED_IN') {
    actions.push(
      <View key="out" style={s.grow}>
        <Button label={en.attendance.manualOut} variant="secondary" size="md" onPress={onMarkOut} />
      </View>,
    );
  }
  if (waiting) {
    actions.push(
      <View key="ns" style={s.grow}>
        <Button label={en.attendance.markNoShow} variant="danger" size="md" onPress={onNoShow} />
      </View>,
    );
  }

  return (
    <View style={[s.wcard, needsMark ? s.wcardAttention : null]}>
      <View style={s.wcTop}>
        <Avatar name={row.worker.fullName} size={44} />
        <View style={s.wcMain}>
          <Text numberOfLines={1} style={s.wcName}>
            {row.worker.fullName}
          </Text>
          <Text numberOfLines={1} style={s.wcSub}>
            {meta.join(' · ')}
          </Text>
        </View>
        <StatusChip status={status} label={en.attendance.status[status] ?? status} />
      </View>

      <View style={s.wcChips}>
        <StatusChip
          status={row.earningStatus}
          label={en.payments.status[row.earningStatus] ?? row.earningStatus}
          size="sm"
        />
        {status === 'CHECKED_OUT' || status === 'APPROVED' ? (
          a?.hasProof ? (
            <Chip label={en.attendance.proofView} size="sm" onPress={onViewProof} />
          ) : (
            <Chip label={en.attendance.proofNone} size="sm" />
          )
        ) : null}
      </View>

      {actions.length > 0 ? <View style={s.wcActions}>{actions}</View> : null}
    </View>
  );
}

export default function EmployerAttendanceScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { publicId } = useLocalSearchParams<{ publicId: string }>();

  /** date chip row — index 0 keeps today's request byte-identical to before */
  const dates = useMemo(
    () =>
      Array.from({ length: DAY_CHIPS }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return isoOf(d);
      }),
    [],
  );
  const [dayIndex, setDayIndex] = useState(0);
  const activeDate = dates[dayIndex] ?? dates[0];

  const roster = useQuery({
    /** today keeps the original ['roster', id] key so the host home cache is shared */
    queryKey: dayIndex === 0 ? ['roster', publicId] : ['roster', publicId, activeDate],
    queryFn: () => attendanceApi.roster(publicId, dayIndex === 0 ? undefined : activeDate),
    retry: 1,
  });
  const date = roster.data?.date;
  const token = useQuery({
    queryKey: ['attendance-token', publicId, date],
    queryFn: () => attendanceApi.issueToken(publicId, date),
    enabled: Boolean(date),
    retry: 1,
  });

  /** seconds left on the current rotating code — recomputed each tick,
   *  keyed by payload so a fresh code starts from its full TTL again. */
  const [countdown, setCountdown] = useState<{ key: string; value: number } | null>(null);
  const issuedAt = useRef<{ key: string; at: number } | null>(null);
  useEffect(() => {
    const data = token.data;
    if (!data) return undefined;
    const id = setInterval(() => {
      const now = Date.now();
      if (issuedAt.current?.key !== data.payload) {
        issuedAt.current = { key: data.payload, at: now };
        setCountdown({ key: data.payload, value: data.expiresSec });
        return;
      }
      const left = data.expiresSec - Math.floor((now - issuedAt.current.at) / 1000);
      setCountdown({ key: data.payload, value: Math.max(0, left) });
    }, 1000);
    return () => clearInterval(id);
  }, [token.data]);

  const [qrOpen, setQrOpen] = useState(false);

  // Venue supervisor invite (phone + name). This is the only way a manager
  // account can exist: the invite is what grants access, at first login.
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviting, setInviting] = useState(false);

  const sendInvite = async () => {
    setInviting(true);
    try {
      const res = await managerApi.invite(publicId, invitePhone, inviteName);
      setInviteOpen(false);
      setInviteName('');
      setInvitePhone('');
      showAlert(
        en.manager.inviteSentTitle,
        res.manager.linked ? en.manager.inviteLinked : en.manager.inviteSent,
      );
    } catch (e) {
      showAlert(en.manager.invite, errorMessage(e));
    } finally {
      setInviting(false);
    }
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['roster', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['attendance-token', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['job-earnings', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['event-staff', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['event-incentive', publicId] });
    await queryClient.invalidateQueries({ queryKey: ['my-event-staff'] });
  };

  const act = (fn: () => Promise<unknown>) => {
    void fn().then(refresh).catch((e: unknown) => showAlert(en.attendance.roster, errorMessage(e)));
  };

  const mark = (row: RosterRow, action: 'IN' | 'OUT') => {
    const payload = token.data?.payload;
    if (!payload) {
      showAlert(en.attendance.roster, en.attendance.tokenNote);
      return;
    }
    act(() =>
      attendanceApi.check({
        payload,
        action,
        workerPublicId: row.worker.publicId,
        workDate: date,
      }),
    );
  };

  const approveDay = () => {
    const finished = (roster.data?.rows ?? [])
      .map((r) => r.attendance)
      .filter((a): a is NonNullable<typeof a> => Boolean(a && a.status === 'CHECKED_OUT'));
    const ids = finished.map((a) => a.publicId);
    if (ids.length === 0) {
      showAlert(en.attendance.approveDay, en.attendance.approveAll);
      return;
    }
    // Money gate: a shift with no proof-of-work photo cannot be approved.
    if (finished.some((a) => !a.hasProof)) {
      showAlert(en.attendance.proofTitle, en.attendance.proofMissingBlock);
      return;
    }
    act(async () => {
      const res = await attendanceApi.approve(ids);
      showAlert(en.attendance.approveDay, en.attendance.approved(res.approved));
    });
  };

  /** Proof-of-work viewer: fetched on demand (the image is inline base64). */
  const [proofOpen, setProofOpen] = useState(false);
  const [proof, setProof] = useState<ProofPhoto | null>(null);
  const viewProof = (recordId: string) => {
    void attendanceApi
      .proof(recordId)
      .then((p) => {
        setProof(p);
        setProofOpen(true);
      })
      .catch((e: unknown) => showAlert(en.attendance.proofTitle, errorMessage(e)));
  };

  const complete = () => {
    showAlert(
      en.attendance.completeJob,
      `${en.attendance.completeJob}?`,
      [
        { text: en.common.cancel, style: 'cancel' },
        {
          text: en.attendance.completeJob,
          onPress: () => {
            void attendanceApi
              .completeJob(publicId)
              .then((res) => {
                showAlert(en.attendance.completeJob, en.attendance.completeDone(res.earnings.eligible, res.earnings.cancelled));
                return refresh();
              })
              .catch((e: unknown) => showAlert(en.attendance.completeJob, errorMessage(e)));
          },
        },
      ],
    );
  };

  const rows = roster.data?.rows ?? [];
  const present = rows.filter((r) => PRESENT_STATUSES.has(r.attendance?.status ?? '')).length;

  /** Event Attendance Manager (owner brief §17): the host designates ONE hired
   *  crew member who can then mark this event's attendance from their phone.
   *  The capability is scoped to this job and can be taken back at any time.
   *  The incentive % is chosen here but computed and written by the server. */
  const staffQ = useQuery({
    queryKey: ['event-staff', publicId],
    queryFn: () => staffApi.staff(publicId),
    retry: 1,
  });
  const manager = staffQ.data?.staff[0] ?? null;

  const makeManager = (row: RosterRow) =>
    act(async () => {
      const res = await staffApi.assign(publicId, { workerPublicId: row.worker.publicId });
      showAlert(
        'Attendance manager',
        `${res.worker.fullName} can now mark attendance for this event (incentive ${res.incentivePct}%).`,
      );
    });

  const removeManager = () => {
    if (!manager) return;
    act(async () => {
      await staffApi.revoke(publicId, manager.worker.publicId);
      showAlert('Attendance manager', 'Removed — they are a normal worker on this event again.');
    });
  };

  const stampIncentive = () =>
    act(async () => {
      const res = await staffApi.applyIncentive(publicId);
      showAlert(
        en.attendance.managerIncentive,
        `${res.pct}% → ${rupees(res.incentivePaise)} added to the manager's earnings.`,
      );
    });
  const secsLeft = token.data
    ? countdown && countdown.key === token.data.payload
      ? countdown.value
      : token.data.expiresSec
    : 0;
  const percent =
    token.data && token.data.expiresSec > 0
      ? Math.max(0, Math.min(100, (secsLeft / token.data.expiresSec) * 100))
      : 0;

  return (
    <Screen
      title={en.attendance.roster}
      /* keeps the title flush left while the LIVE pill sits right (.row-between) */
      headerLeft={<View />}
      headerRight={
        <View style={s.livePill}>
          <View style={s.liveDot} />
          <Text style={s.liveText}>LIVE</Text>
        </View>
      }
    >
      {roster.isError ? (
        <View style={s.errorBox}>
          <Text style={s.error}>{errorMessage(roster.error)}</Text>
        </View>
      ) : null}

      {/* date selector — prototype's day switch, driving the real roster query */}
      <View accessibilityRole="tablist" style={s.dateRow}>
        {dates.map((d, i) => (
          <Chip
            key={d}
            label={i === 0 ? 'Today' : formatDayLabel(d)}
            size="sm"
            selected={i === dayIndex}
            onPress={() => setDayIndex(i)}
          />
        ))}
      </View>

      {/* TODAY presence card + real token countdown */}
      <View style={s.feature}>
        <View style={s.featureRow}>
          <View style={s.featureMain}>
            <Text style={s.kicker}>{dayIndex === 0 ? 'TODAY' : formatDayLabel(activeDate).toUpperCase()}</Text>
            <Text accessibilityLabel={`${present} of ${rows.length} present`} style={s.count}>
              {present}
              <Text style={s.countSub}>{` / ${rows.length} present`}</Text>
            </Text>
            <Text numberOfLines={1} style={s.featureDate}>
              {`${en.attendance.shiftAt}: ${roster.data?.date ?? activeDate}`}
            </Text>
          </View>
          {token.data ? (
            <CountdownRing remaining={clock(secsLeft)} percent={percent} label="Refreshes in" size={72} />
          ) : null}
        </View>
        <View style={s.btnRow}>
          {token.data ? (
            <View style={s.grow}>
              <Button label={en.attendance.showQr} variant="primary" size="md" onPress={() => setQrOpen(true)} />
            </View>
          ) : null}
          <View style={s.grow}>
            <Button label="Refresh" variant="secondary" size="md" onPress={() => void refresh()} />
          </View>
        </View>
        <View style={s.btnRow}>
          <View style={s.grow}>
            <Button
              label={en.manager.invite}
              variant="secondary"
              size="md"
              onPress={() => setInviteOpen(true)}
            />
          </View>
        </View>
      </View>

      {/* QR area — white card, real scannable QR centered */}
      {token.data ? (
        <View style={s.qrCard}>
          <AttendanceQR value={token.data.payload} size={184} caption="Workers scan this to check in" />
          <Text style={s.qrRefresh}>{`QR refreshes every ${token.data.rotateEverySec}s`}</Text>
          <Text style={s.qrNote}>{en.attendance.tokenNote}</Text>
        </View>
      ) : null}

      <View style={s.section}>
        <SectionHeading title="Workers on this shift" />
        {rows.length === 0 && !roster.isLoading ? <Text style={s.lede}>{en.attendance.rosterEmpty}</Text> : null}

        {rows.map((row) => (
          <RosterCard
            key={row.worker.publicId}
            row={row}
            onMarkIn={() => mark(row, 'IN')}
            onMarkOut={() => mark(row, 'OUT')}
            onViewProof={() => {
              const a = row.attendance;
              if (!a) return;
              viewProof(a.publicId);
            }}
            onNoShow={() => {
              const a = row.attendance;
              if (!a) return;
              act(() =>
                attendanceApi.correct(a.publicId, {
                  status: 'NO_SHOW',
                  reason: en.attendance.noShowReason,
                }),
              );
            }}
          />
        ))}
      </View>

      <View style={s.section}>
        <SectionHeading title={en.attendance.managerRole} />
        {manager ? (
          <View style={s.wcard}>
            <View style={s.wcTop}>
              <Avatar name={manager.worker.fullName} size={44} />
              <View style={s.wcMain}>
                <Text numberOfLines={1} style={s.wcName}>
                  {manager.worker.fullName}
                </Text>
                <Text numberOfLines={2} style={s.wcSub}>
                  {`Can mark attendance · incentive ${manager.incentivePct}%`}
                </Text>
              </View>
              <StatusChip status="ACTIVE" label="MANAGER" />
            </View>
            <View style={s.wcActions}>
              <View style={s.grow}>
                <Button label="Apply incentive" variant="money" size="md" onPress={stampIncentive} />
              </View>
              <View style={s.grow}>
                <Button label="Remove" variant="danger" size="md" onPress={removeManager} />
              </View>
            </View>
          </View>
        ) : (
          <>
            <Text style={s.lede}>
              No manager yet. Pick one crew member who can mark attendance for this event from their
              phone.
            </Text>
            {rows.map((row) => (
              <Button
                key={row.worker.publicId}
                label={`Make ${row.worker.fullName} manager`}
                variant="outline"
                size="md"
                onPress={() => makeManager(row)}
              />
            ))}
          </>
        )}

        <Text style={s.footNote}>
          QR + location verify presence; manual marks leave an audit trail.
        </Text>
      </View>

      <View style={s.btnRow}>
        <View style={s.grow}>
          <Button label={en.common.retry} variant="secondary" onPress={() => void roster.refetch()} />
        </View>
        <View style={s.grow}>
          <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />
        </View>
      </View>

      {/* sticky footer bar — approve-day */}
      <View style={s.footer}>
        <View style={s.btnRow}>
          <View style={s.growWide}>
            <Button label={en.attendance.approveDay} variant="primary" onPress={approveDay} />
          </View>
          <View style={s.grow}>
            <Button label={en.attendance.completeJob} variant="money" onPress={complete} />
          </View>
        </View>
      </View>

      {/* sheet-proof — the worker's proof-of-work photo with time + distance */}
      <Sheet visible={proofOpen} onClose={() => setProofOpen(false)} title={en.attendance.proofTitle}>
        {proof ? (
          <>
            <Image source={{ uri: proof.dataUrl }} style={s.proofImg} resizeMode="cover" />
            <Text style={s.footNote}>
              {proof.capturedAt
                ? new Date(proof.capturedAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : en.attendance.proofNone}
              {proof.distanceKm != null ? ` · ${en.attendance.proofDistance(proof.distanceKm)}` : ''}
            </Text>
          </>
        ) : null}
      </Sheet>

      {/* sheet-qr — big QR + session code */}
      <Sheet visible={inviteOpen} onClose={() => setInviteOpen(false)} title={en.manager.invite}>
        <Text style={s.footNote}>{en.manager.inviteHelp}</Text>
        <TextInput
          value={inviteName}
          onChangeText={setInviteName}
          placeholder={en.manager.inviteName}
          placeholderTextColor="#8A8F98"
          style={s.input}
          autoCapitalize="words"
        />
        <TextInput
          value={invitePhone}
          onChangeText={(v) => setInvitePhone(v.replace(/[^0-9]/g, ''))}
          placeholder={en.manager.invitePhone}
          placeholderTextColor="#8A8F98"
          style={s.input}
          keyboardType="phone-pad"
          maxLength={10}
        />
        <Button
          label={en.manager.inviteSend}
          variant="primary"
          size="md"
          onPress={() => void sendInvite()}
          loading={inviting}
          disabled={invitePhone.length !== 10 || inviteName.trim().length < 2}
        />
      </Sheet>

      <Sheet visible={qrOpen} onClose={() => setQrOpen(false)} title="Scan to check in">
        {token.data ? (
          <>
            <AttendanceQR
              value={token.data.payload}
              size={170}
              caption={`Refreshes in ${clock(secsLeft)} · presence is verified with location`}
            />
            <View style={s.codeCard}>
              <Text style={s.codeLabel}>SESSION CODE</Text>
              <Text numberOfLines={2} style={s.codeValue}>
                {token.data.payload}
              </Text>
            </View>
            <Button label={en.common.cancel} variant="secondary" onPress={() => setQrOpen(false)} />
          </>
        ) : (
          <Text style={s.lede}>{en.common.loading}</Text>
        )}
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  proofImg: { width: '100%', height: 320, borderRadius: Radius.md },
  input: {
    borderWidth: 1,
    borderColor: '#D8D6CF',
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    fontSize: 15,
    color: '#101828',
  },
  lede: {
    ...TypeScale.bodySm,
    color: Colors.light.textMuted,
  },
  errorBox: {
    backgroundColor: Colors.light.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.light.dangerSoft,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.two,
  },
  error: {
    ...TypeScale.bodySm,
    color: Colors.light.danger,
  },

  // --- header LIVE pill ---
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    borderWidth: 1,
    borderColor: `${Colors.light.success}26`,
    backgroundColor: Colors.light.successSoft,
    borderRadius: Radius.pill,
    paddingVertical: 3,
    paddingHorizontal: Spacing.two + 2,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.light.accent,
  },
  liveText: {
    ...TypeScale.caption,
    fontSize: 11,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 0.8,
    color: Colors.light.success,
  },

  // --- date chip row ---
  dateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },

  // --- feature card ---
  feature: {
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.mid,
  },
  featureMain: {
    flex: 1,
    gap: Spacing.half,
    minWidth: 0,
  },
  kicker: {
    ...TypeScale.caption,
    fontSize: 11,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 1.2,
    color: Colors.light.textMuted,
  },
  count: {
    ...TypeScale.heroAmount,
    fontFamily: Fonts.display,
    color: Colors.light.primary,
  },
  countSub: {
    fontFamily: Fonts.displaySemi,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.light.textMuted,
  },
  featureDate: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.mid,
  },
  grow: {
    flex: 1,
  },
  growWide: {
    flex: 1.4,
  },

  // --- QR area (white card) ---
  qrCard: {
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  qrRefresh: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primary,
  },
  qrNote: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },

  /** 24 px rhythm between screen sections */
  section: {
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  footNote: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },

  // --- roster card ---
  wcard: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  wcardAttention: {
    backgroundColor: statusColors('NOT_STARTED').bg,
    borderColor: `${statusColors('NOT_STARTED').fg}33`,
  },
  wcTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
  },
  wcMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  wcName: {
    fontFamily: Fonts.display,
    fontSize: 16,
    lineHeight: 21,
    color: Colors.light.text,
  },
  wcSub: {
    ...TypeScale.caption,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.light.textMuted,
    fontFamily: Fonts.bodySemi,
    flexShrink: 1,
  },
  wcChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  wcActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },

  // --- bottom footer bar ---
  footer: {
    marginHorizontal: -Spacing.three,
    backgroundColor: Colors.light.barSurface,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.mid,
    paddingBottom: Spacing.three,
    gap: Spacing.two,
    ...Elevation.barTop,
  },

  // --- sheet (session code) ---
  codeCard: {
    alignItems: 'center',
    gap: Spacing.half,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    padding: Spacing.mid,
  },
  codeLabel: {
    ...TypeScale.caption,
    fontSize: 11,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 1,
    color: Colors.light.textMuted,
  },
  codeValue: {
    fontFamily: Fonts.display,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 1.2,
    color: Colors.light.text,
    textAlign: 'center',
  },
});
