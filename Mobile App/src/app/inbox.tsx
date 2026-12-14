import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { notificationsApi } from '@/api/kyc';
import { Skeleton } from '@/components/motion';
import { EmptyState } from '@/components/patterns';
import { Button, Screen } from '@/components/screen';
import { Colors, Fonts, Spacing, SoftLine, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { useSession } from '@/store/session';

/**
 * Wave 2 (M3-core): in-app notification inbox — unread-first page from
 * GET /notifications, mark-all-read, event labels rendered from i18n keys
 * (ADR-023: server sends keys, never pre-rendered text).
 * V3: unread pill + mark-all, icon empty state, one soft row per notification
 * with an orange unread dot.
 */
export default function InboxScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  // Shared root screen (both roles push it from their homes) — Back goes to
  // the OWNING tab home, never router.back() in tab context.
  const accountRole = useSession((state) => state.account?.role);
  const goHome = () => router.navigate(accountRole === 'employer' ? '/employer' : '/worker');

  const inbox = useQuery({ queryKey: ['inbox'], queryFn: () => notificationsApi.list({ limit: 30 }), retry: 1 });
  const unread = useQuery({ queryKey: ['inbox-unread'], queryFn: notificationsApi.unreadCount, retry: 1 });

  const [markError, setMarkError] = useState<string | null>(null);

  const markAll = async () => {
    setMarkError(null);
    try {
      await notificationsApi.markAllRead();
      await queryClient.invalidateQueries({ queryKey: ['inbox'] });
      await queryClient.invalidateQueries({ queryKey: ['inbox-unread'] });
    } catch (e) {
      // No console output in a shipped app — the failure is shown inline below.
      setMarkError(errorMessage(e));
    }
  };

  const items = inbox.data ?? [];

  const label = (eventKey: string, titleKey: string): string =>
    (en.inbox.events as Record<string, string>)[eventKey] ?? titleKey;

  return (
    <Screen title={en.inbox.title} canvas="soft">
      <View style={styles.toolbar}>
        <View style={styles.pill}>
          <Ionicons name="mail-unread-outline" size={14} color={Colors.light.accentInk} />
          <Text style={styles.pillText}>
            {unread.data ? `${unread.data.unread} ${en.inbox.unread}` : en.common.loading}
          </Text>
        </View>
        {items.length > 0 ? (
          <Button label={en.inbox.markAll} onPress={() => void markAll()} />
        ) : null}
      </View>

      {inbox.isError ? <Text style={styles.error}>{errorMessage(inbox.error)}</Text> : null}
      {markError ? <Text style={styles.error}>{markError}</Text> : null}

      {/* first load: keep the row shape so the list does not jump in */}
      {inbox.isLoading ? (
        <>
          {[0, 1, 2].map((i) => (
            <View key={`inbox-skel-${i}`} style={styles.row}>
              <Skeleton width="65%" height={16} />
              <Skeleton width="40%" height={12} />
            </View>
          ))}
        </>
      ) : null}

      {items.length === 0 && !inbox.isLoading && !inbox.isError ? (
        <EmptyState icon="notifications-outline" title={en.inbox.title} message={en.inbox.empty} />
      ) : null}

      {items.map((item) => {
        const isUnread = !item.readAt;
        return (
          <View key={item.publicId} style={[styles.row, isUnread && styles.rowUnread]}>
            <View style={styles.rowText}>
              <Text numberOfLines={2} style={styles.rowTitle}>{label(item.eventKey, item.titleKey)}</Text>
              <Text numberOfLines={2} style={styles.rowMeta}>
                {`${item.createdAt.slice(0, 10)} ${item.createdAt.slice(11, 16)}${isUnread ? ` — ${en.inbox.unread}` : ''}`}
              </Text>
              {item.bodyParams && typeof item.bodyParams.status === 'string' ? (
                <Text numberOfLines={1} style={styles.rowStatus}>{String(item.bodyParams.status)}</Text>
              ) : null}
            </View>
          </View>
        );
      })}

      <Button label={en.prefs.open} variant="outline" onPress={() => router.push('/prefs')} />
      <Button label={en.common.back} variant="ghost" onPress={goHome} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  /** Count = an outlined mint chip, not a filled badge. */
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.30)',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    minHeight: 24,
  },
  pillText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: Colors.light.accentInk,
  },

  /** Rows stay flat inside a long list: a hairline, never 30 floating cards. */
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.mid,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: SoftLine.rule,
  },
  rowUnread: {
    borderLeftWidth: 2,
    borderLeftColor: Colors.light.accent,
    paddingLeft: 12,
    backgroundColor: 'rgba(20,184,166,0.04)',
  },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: {
    ...TypeScale.cardTitle,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  rowMeta: {
    ...TypeScale.caption,
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.light.textMuted,
    fontVariant: ['tabular-nums'],
  },
  rowStatus: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: Colors.light.accentInk,
  },

  error: { ...TypeScale.bodySm, color: Colors.light.danger },
});
