import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { attendanceApi, type ProofPhoto } from '@/api/attendance';
import { managerApi } from '@/api/manager';
import { BrandHeader } from '@/components/brandHeader';
import { CollapsibleScreen } from '@/components/collapsibleScreen';
import { Button } from '@/components/screen';
import { Colors, Elevation, Radius, Spacing, Type } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';

/**
 * Venue desk — the supervisor's whole world.
 *
 * They see the jobs they were invited to and nothing else. For each: the day's
 * roster, the proof photo that was taken at check-out, and one button that
 * approves the day. Approving is what releases the workers' pay, which is why
 * this screen never guesses: it lists who is actually done, and the button is
 * disabled until there is something to approve.
 */
export default function ManagerScreen() {
  useT();
  const qc = useQueryClient();
  const [jobPublicId, setJobPublicId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [proof, setProof] = useState<ProofPhoto | null>(null);

  const jobsQ = useQuery({ queryKey: ['manager', 'jobs'], queryFn: managerApi.myJobs });
  const jobs = jobsQ.data?.managers ?? [];
  const current = jobs.find((j) => j.job.publicId === jobPublicId) ?? jobs[0];
  const activeDate = date ?? current?.job.dates[0] ?? null;

  const rosterQ = useQuery({
    queryKey: ['manager', 'roster', current?.job.publicId, activeDate],
    queryFn: () => attendanceApi.roster(current!.job.publicId, activeDate ?? undefined),
    enabled: Boolean(current && activeDate),
  });

  const rows = rosterQ.data?.rows ?? [];
  const done = rows.filter((r) => r.attendance?.status === 'CHECKED_OUT');
  const missingProof = done.filter((r) => !r.attendance?.hasProof);

  const approve = useMutation({
    mutationFn: (ids: string[]) => attendanceApi.approve(ids),
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ['manager', 'roster'] });
      showAlert(en.manager.approvedTitle, en.manager.approvedBody(res.approved));
    },
    onError: (e: unknown) => showAlert(en.manager.approve, errorMessage(e)),
  });

  const onApprove = () => {
    if (missingProof.length > 0) {
      showAlert(en.manager.proofMissingTitle, en.manager.proofMissingBody);
      return;
    }
    approve.mutate(done.map((r) => r.attendance!.publicId));
  };

  const openProof = async (recordId: string) => {
    try {
      setProof(await attendanceApi.proof(recordId));
    } catch (e) {
      showAlert(en.attendance.proofTitle, errorMessage(e));
    }
  };

  return (
    <CollapsibleScreen header={<BrandHeader title={en.manager.title} subtitle={en.manager.sub} />}>
      {jobsQ.isLoading ? <Text style={s.muted}>{en.common.loading}</Text> : null}
      {jobs.length === 0 && !jobsQ.isLoading ? (
        <Text style={s.muted}>{en.manager.none}</Text>
      ) : null}

      {/* Which venue? (normally exactly one) */}
      {jobs.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow}>
          {jobs.map((j) => {
            const on = current?.job.publicId === j.job.publicId;
            return (
              <Pressable
                key={j.publicId}
                onPress={() => {
                  setJobPublicId(j.job.publicId);
                  setDate(null);
                }}
                style={[s.chip, on && s.chipOn]}
              >
                <Text style={[s.chipText, on && s.chipTextOn]}>{j.job.title}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {current ? (
        <>
          <View style={s.card}>
            <Text style={s.jobTitle}>{current.job.title}</Text>
            <Text style={s.jobSub}>{en.manager.venueFor(current.name)}</Text>
          </View>

          {/* Day picker: one chip per work day */}
          {current.job.dates.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow}>
              {current.job.dates.map((d) => {
                const on = activeDate === d;
                return (
                  <Pressable key={d} onPress={() => setDate(d)} style={[s.chip, on && s.chipOn]}>
                    <Text style={[s.chipText, on && s.chipTextOn]}>{d.slice(5)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {rosterQ.isLoading ? <Text style={s.muted}>{en.common.loading}</Text> : null}
          {rosterQ.error ? <Text style={s.muted}>{errorMessage(rosterQ.error)}</Text> : null}

          {rows.length === 0 && rosterQ.isSuccess ? (
            <Text style={s.muted}>{en.manager.emptyDay}</Text>
          ) : null}

          {rows.map((r) => (
            <View key={r.worker.publicId} style={s.row}>
              <View style={s.rowText}>
                <Text style={s.rowName}>{r.worker.fullName}</Text>
                <Text style={s.rowSub}>
                  {r.attendance ? en.manager.status[r.attendance.status] ?? r.attendance.status : en.manager.notCheckedIn}
                </Text>
              </View>
              {r.attendance?.hasProof ? (
                <Pressable onPress={() => openProof(r.attendance!.publicId)} style={s.proofBtn}>
                  <Ionicons name="image-outline" size={16} color={Colors.light.text} />
                  <Text style={s.proofText}>{en.attendance.proofView}</Text>
                </Pressable>
              ) : null}
            </View>
          ))}

          {done.length > 0 ? (
            <Button
              label={en.manager.approveDay(done.length)}
              onPress={onApprove}
              loading={approve.isPending}
            />
          ) : null}
        </>
      ) : null}

      <Modal visible={proof !== null} transparent animationType="fade" onRequestClose={() => setProof(null)}>
        <View style={s.modalWrap}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>{en.attendance.proofTitle}</Text>
            {proof ? (
              <>
                <Image source={{ uri: proof.dataUrl }} style={s.modalImg} resizeMode="cover" />
                <Text style={s.muted}>
                  {proof.worker.fullName}
                  {proof.capturedAt ? ` · ${new Date(proof.capturedAt).toLocaleString('en-IN')}` : ''}
                </Text>
                {proof.distanceKm != null ? (
                  <Text style={s.muted}>{en.attendance.proofDistance(proof.distanceKm)}</Text>
                ) : null}
              </>
            ) : null}
            <Button label={en.manager.close} onPress={() => setProof(null)} />
          </View>
        </View>
      </Modal>
    </CollapsibleScreen>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    marginTop: Spacing.three,
    ...Elevation.card,
  },
  jobTitle: { ...Type.cardTitle, color: Colors.light.text },
  jobSub: { ...Type.caption, color: Colors.light.textMuted, marginTop: 2 },
  chipRow: { marginTop: Spacing.two, flexGrow: 0 },
  chip: {
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.two + 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.surface,
    marginRight: Spacing.one,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
  },
  chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  chipText: { ...Type.caption, color: Colors.light.text },
  chipTextOn: { color: Colors.light.onPrimary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.md,
    padding: Spacing.mid,
    marginTop: Spacing.two,
    ...Elevation.card,
  },
  rowText: { flex: 1 },
  rowName: { ...Type.bodyStrong, color: Colors.light.text },
  rowSub: { ...Type.caption, color: Colors.light.textMuted, marginTop: 2 },
  proofBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: Spacing.one },
  proofText: { ...Type.caption, color: Colors.light.text },
  muted: { ...Type.caption, color: Colors.light.textMuted, marginTop: Spacing.two },
  modalWrap: {
    flex: 1,
    backgroundColor: 'rgba(10,22,45,0.6)',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  modalTitle: { ...Type.section, color: Colors.light.text },
  modalImg: { width: '100%', height: 320, borderRadius: Radius.md },
});
