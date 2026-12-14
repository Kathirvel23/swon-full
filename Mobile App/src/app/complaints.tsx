'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes in controlled inputs) — opt this file out.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';

import { errorMessage } from '@/api/client';
import {
  COMPLAINT_TYPES,
  complaintsApi,
  type Complaint,
  type ComplaintType,
} from '@/api/complaints';
import { Timeline } from '@/components/feedback';
import { AttentionBanner } from '@/components/marketplace';
import { EmptyState } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { StatusChip } from '@/components/ui';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { useSession } from '@/store/session';

/**
 * Party-facing complaints: list my cases with their timelines, file a new
 * one (optionally linked to a job passed via route params), and reply when
 * the case is WAITING_ON_PARTY (L3). Admin decisions live in the admin app.
 * V3: soft case cards, the shared status colour map, and the Timeline
 * component for the event rail.
 */

/** Local type pill — keeps each type's testID on the pressable itself. */
function TypeChip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  useT();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.tag, selected && styles.tagOn, pressed && styles.pressed]}
    >
      <Text style={[styles.tagText, selected && styles.tagTextOn]}>{label}</Text>
    </Pressable>
  );
}

export default function ComplaintsScreen() {
  useT();
  const router = useRouter();
  const qc = useQueryClient();
  // Root-level screen shared by both roles — Back goes to the OWNING tab home
  // (never router.back() in tab context: it can pop to nothing or re-visit
  // duplicate instances).
  const accountRole = useSession((state) => state.account?.role);
  const goHome = () => router.navigate(accountRole === 'employer' ? '/employer' : '/worker');
  const params = useLocalSearchParams<{ linkType?: string; linkPublicId?: string }>();
  const [composing, setComposing] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [type, setType] = useState<ComplaintType>('PAYMENT');

  const list = useQuery({ queryKey: ['my-complaints'], queryFn: () => complaintsApi.mine(), retry: 1 });

  const { control, handleSubmit, reset, formState } = useForm<{ narrative: string }>({
    defaultValues: { narrative: '' },
  });

  const submit = useMutation({
    mutationFn: (v: { narrative: string }) =>
      complaintsApi.submit({
        type,
        severity: 'MEDIUM',
        linkType: (params.linkType as 'JOB' | undefined) || undefined,
        linkPublicId: (params.linkPublicId as string) || undefined,
        narrative: v.narrative.trim(),
      }),
    onSuccess: () => {
      showAlert(en.complaints.title, en.complaints.sent);
      setComposing(false);
      reset();
      void qc.invalidateQueries({ queryKey: ['my-complaints'] });
    },
    onError: (e) => showAlert(en.complaints.title, errorMessage(e)),
  });

  const reply = useMutation({
    mutationFn: (v: { id: string; body: string }) => complaintsApi.reply(v.id, v.body),
    onSuccess: () => {
      showAlert(en.complaints.title, en.complaints.replied);
      setReplyTo(null);
      setReplyText('');
      void qc.invalidateQueries({ queryKey: ['my-complaints'] });
    },
    onError: (e) => showAlert(en.complaints.title, errorMessage(e)),
  });

  const rows = list.data ?? [];

  const timeline = (c: Complaint) => {
    const events = c.events.slice(-4);
    if (events.length === 0) return null;
    const waiting = c.status === 'WAITING_ON_PARTY';
    return (
      <Timeline
        items={events.map((e, i) => ({
          label: `${e.actor.displayName}: ${e.body ?? e.kind}`,
          time: new Date(e.createdAt).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          state: waiting && i === events.length - 1 ? ('current' as const) : ('done' as const),
        }))}
      />
    );
  };

  if (composing) {
    return (
      <Screen title={en.complaints.newTitle}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{en.complaints.new}</Text>

          <View style={styles.tags}>
            {COMPLAINT_TYPES.map((t) => (
              <TypeChip
                key={t}
                testID={`type-${t}`}
                label={en.complaints.typeLabels[t] ?? t}
                selected={type === t}
                onPress={() => setType(t)}
              />
            ))}
          </View>

          <Controller
            control={control}
            name="narrative"
            rules={{
              validate: (v) => v.trim().length >= 20 || en.complaints.narrativeShort,
            }}
            render={({ field: { value, onChange } }) => (
              <TextInput
                testID="narrative"
                value={value}
                onChangeText={onChange}
                placeholder={en.complaints.narrative}
                placeholderTextColor={Colors.light.textMuted}
                multiline
                maxLength={4000}
                accessibilityLabel={en.complaints.narrative}
                style={styles.textarea}
              />
            )}
          />
          {formState.errors.narrative ? (
            <Text style={styles.error}>{en.complaints.narrativeShort}</Text>
          ) : null}
          <Text style={styles.hint}>{en.complaints.ackNote}</Text>

          <Button
            label={en.complaints.submit}
            variant="primary"
            size="lg"
            onPress={handleSubmit((v) => submit.mutate(v))}
            disabled={submit.isPending}
          />
          <Button label={en.common.cancel} variant="secondary" onPress={() => setComposing(false)} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={en.complaints.title}>
      {list.isError ? <Text style={styles.error}>{errorMessage(list.error)}</Text> : null}

      <Button label={en.complaints.new} variant="primary" size="lg" onPress={() => setComposing(true)} />

      {rows.length === 0 && !list.isLoading && !list.isError ? (
        <EmptyState
          icon="help-buoy-outline"
          title={en.complaints.title}
          message={en.complaints.listEmpty}
        />
      ) : null}

      {rows.map((c: Complaint) => (
        <View key={c.publicId} style={styles.card}>
          <View style={styles.caseHead}>
            <Text style={styles.cardTitle}>{en.complaints.typeLabels[c.type] ?? c.type}</Text>
            <StatusChip status={c.status} label={en.complaints.statusLabels[c.status] ?? c.status} />
          </View>
          <Text style={styles.hint}>
            {new Date(c.createdAt).toLocaleDateString('en-IN')}
          </Text>
          <Text numberOfLines={4} style={styles.caseBody}>{c.narrative.slice(0, 160)}</Text>

          {timeline(c)}

          {c.resolutionNote ? <Text style={styles.resolution}>{c.resolutionNote}</Text> : null}

          {c.status === 'WAITING_ON_PARTY' ? (
            replyTo === c.publicId ? (
              <>
                <TextInput
                  testID={`reply-${c.publicId}`}
                  value={replyText}
                  onChangeText={setReplyText}
                  placeholder={en.complaints.replyPlaceholder}
                  placeholderTextColor={Colors.light.textMuted}
                  multiline
                  accessibilityLabel={en.complaints.replyPlaceholder}
                  style={styles.reply}
                />
                <Button
                  label={en.complaints.replySend}
                  variant="primary"
                  onPress={() =>
                    reply.mutate({ id: c.publicId, body: replyText.trim() }, { onSuccess: () => undefined })
                  }
                  disabled={replyText.trim().length < 2 || reply.isPending}
                />
                <Button label={en.common.cancel} variant="secondary" onPress={() => setReplyTo(null)} />
              </>
            ) : (
              <>
                <AttentionBanner tone="amber" icon="alert-circle" message={en.complaints.waitingBanner} />
                <Button label={en.complaints.replySend} onPress={() => setReplyTo(c.publicId)} />
              </>
            )
          ) : null}
        </View>
      ))}

      <Button label={en.common.retry} variant="outline" onPress={() => void list.refetch()} />
      <Button label={en.common.back} variant="ghost" onPress={goHome} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  card: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  caseHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  cardTitle: { ...TypeScale.cardTitle, fontFamily: Fonts.bodyBold, color: Colors.light.text, flexShrink: 1 },
  caseBody: { ...TypeScale.bodySm, lineHeight: 21, color: Colors.light.text },
  hint: { ...TypeScale.caption, fontFamily: Fonts.bodyMedium, color: Colors.light.textMuted },
  resolution: { ...TypeScale.bodySm, fontFamily: Fonts.bodyBold, color: Colors.light.success },

  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2 },
  tag: {
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.one + 1,
    paddingHorizontal: Spacing.mid,
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: Colors.light.card,
  },
  tagOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  tagText: { ...TypeScale.label, fontFamily: Fonts.bodySemi, color: Colors.light.text },
  tagTextOn: { color: Colors.light.onPrimary, fontFamily: Fonts.bodyBold },

  textarea: {
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    padding: Spacing.mid,
    minHeight: 120,
    textAlignVertical: 'top',
    ...TypeScale.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.card,
  },
  reply: {
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    padding: Spacing.mid,
    minHeight: 72,
    textAlignVertical: 'top',
    ...TypeScale.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.card,
  },

  error: { ...TypeScale.bodySm, color: Colors.light.danger },
});
