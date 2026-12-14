import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { api, errorMessage } from '@/api/client';
import { DevCredits } from '@/components/DevCredits';
import { AttentionBanner } from '@/components/marketplace';
import { Skeleton } from '@/components/motion';
import { Button, Screen } from '@/components/screen';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { useSession } from '@/store/session';

type Prefs = { pushEnabled: boolean; smsEnabled: boolean; quietHours: string | null };

/**
 * §22 preferences: per-account push/SMS mute + quiet hours. OTP texts are
 * exempt (always delivered) — noted on screen so the mute never misleads.
 * V3: two soft cards, 48dp switch rows, and the attention banner carries the
 * OTP exemption.
 */
export default function PrefsScreen() {
  useT();
  const router = useRouter();
  const qc = useQueryClient();
  const [quiet, setQuiet] = useState<string | null>(null);
  const clearSession = useSession((st) => st.clearSession);

  const prefs = useQuery({
    queryKey: ['notification-prefs'],
    queryFn: () => api.get<Prefs>('/me/notification-prefs'),
    retry: 1,
  });
  // quiet is local until saved; null = "not edited yet, show the server value"
  const quietValue = quiet ?? prefs.data?.quietHours ?? '';

  const save = useMutation({
    mutationFn: (patch: Partial<Prefs>) => api.put<Prefs>('/me/notification-prefs', patch),
    onSuccess: (d) => {
      showAlert(en.prefs.title, en.prefs.saved);
      setQuiet(d.quietHours ?? '');
      void qc.invalidateQueries({ queryKey: ['notification-prefs'] });
    },
    onError: (e) => showAlert(en.prefs.title, errorMessage(e)),
  });

  /**
   * Play-Store-required self-serve deletion: explicit confirmation first, then
   * server-side anonymisation, then a local sign-out. The account row survives
   * (payment/attendance history is legally retained) but every personal field
   * and uploaded image is erased — `prefs.deleteBody` states exactly that.
   */
  const del = useMutation({
    mutationFn: () => api.post<{ deleted: boolean }>('/me/delete-account', { confirm: 'DELETE' }),
    onSuccess: async () => {
      await clearSession();
      router.replace('/login');
    },
    onError: (e) => showAlert(en.prefs.deleteAccount, errorMessage(e)),
  });

  const confirmDelete = () =>
    showAlert(en.prefs.deleteAccount, en.prefs.deleteBody, [
      { text: en.common.cancel, style: 'cancel' },
      { text: en.prefs.deleteConfirm, style: 'destructive', onPress: () => del.mutate() },
    ]);

  const row = (label: string, value: boolean, key: 'pushEnabled' | 'smsEnabled', icon: 'notifications' | 'chatbubble') => (
    <View key={key} style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={Colors.light.primary} />
      </View>
      <Text style={styles.rowLabel} numberOfLines={2}>
        {label}
      </Text>
      <Switch
        testID={key}
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => save.mutate({ [key]: v })}
        disabled={save.isPending}
        trackColor={{ false: Colors.light.border, true: Colors.light.primary }}
      />
    </View>
  );

  return (
    <Screen title={en.prefs.title}>
      {prefs.isError ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{en.prefs.title}</Text>
          <Text style={styles.error}>{errorMessage(prefs.error)}</Text>
          <Button label={en.common.retry} onPress={() => void prefs.refetch()} />
        </View>
      ) : null}

      {/* first load: hold the card shape instead of an empty settings card */}
      {prefs.isPending ? (
        <>
          {[0, 1].map((i) => (
            <View key={`prefs-skel-${i}`} style={styles.card}>
              <Skeleton width="45%" height={14} />
              <Skeleton width="100%" height={48} radius={Radius.md} />
            </View>
          ))}
        </>
      ) : null}

      {prefs.isSuccess ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{en.prefs.title}</Text>
          {row(en.prefs.push, prefs.data.pushEnabled, 'pushEnabled', 'notifications')}
          {row(en.prefs.sms, prefs.data.smsEnabled, 'smsEnabled', 'chatbubble')}
          <AttentionBanner tone="blue" icon="lock-closed" message={en.prefs.otpNote} />
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{en.prefs.quiet}</Text>
        <TextInput
          testID="quiet-hours"
          value={quietValue}
          onChangeText={setQuiet}
          placeholder={en.prefs.quietHint}
          placeholderTextColor={Colors.light.textMuted}
          autoCapitalize="none"
          accessibilityLabel={en.prefs.quiet}
          style={styles.input}
        />
        <Text style={styles.hint}>{en.prefs.quietHint}</Text>
        <Button
          label={en.prefs.saved}
          variant="primary"
          size="lg"
          onPress={() => save.mutate({ quietHours: quietValue.trim() ? quietValue.trim() : null })}
          disabled={save.isPending}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{en.prefs.danger}</Text>
        <Text style={styles.hint}>{en.prefs.deleteBody}</Text>
        <Button
          label={en.prefs.deleteAccount}
          variant="danger"
          size="lg"
          loading={del.isPending}
          onPress={confirmDelete}
          disabled={del.isPending}
        />
      </View>

      <Button label={en.common.back} onPress={() => router.back()} />

      <DevCredits />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.mid,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  cardTitle: {
    ...TypeScale.cardTitle,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.mid,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.line,
    paddingVertical: Spacing.half,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { ...TypeScale.body, fontFamily: Fonts.bodyMedium, flex: 1, color: Colors.light.text },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.two,
    minHeight: 48,
    backgroundColor: Colors.light.card,
    ...TypeScale.body,
    color: Colors.light.text,
  },
  hint: { ...TypeScale.caption, color: Colors.light.textMuted },
  error: { ...TypeScale.bodySm, color: Colors.light.danger },
});
