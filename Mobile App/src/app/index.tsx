import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppError, errorMessage, refreshSession } from '@/api/client';
import { authApi, type MeDto } from '@/api/auth';
import { isRolePickerArmed } from '@/lib/authFlow';
import { managerApi } from '@/api/manager';
import { Button, Screen } from '@/components/screen';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { useSession } from '@/store/session';

/**
 * Entry router (§10): hydrate tokens →
 *   no token          → /login
 *   token + /me ok     → role null ? /role : /worker | /employer
 *   /me rejected(401)  → refresh already failed → clean login
 * While hydrating/loading: plain status text (no fake UI).
 *
 * V3 reskin: the redirect logic above is byte-identical — only the loading
 * and error panels below changed (centred status card on the warm canvas,
 * teal spinner, primary retry + ghost sign-in).
 */

/** Local, presentation-only status card (prototype .state-box). */
function StatusPanel({ children }: { children: ReactNode }) {
  useT();
  return <View style={styles.panel}>{children}</View>;
}

function LoadingStatus() {
  useT();
  return (
    <StatusPanel>
      <ActivityIndicator size="large" color={Colors.light.primary} />
      <Text style={styles.status}>{en.common.loading}</Text>
    </StatusPanel>
  );
}

export default function Index() {
  useT();
  const router = useRouter();
  const session = useSession();

  // Boot refresh: proactively renew the stored pair once so a cold start stays
  // signed in deterministically, instead of relying on /me to 401 first (which
  // could drop the session on a transient failure).
  const [bootstrapped, setBootstrapped] = useState(false);
  useEffect(() => {
    if (!session.hydrated) return;
    let cancelled = false;
    void (async () => {
      const { refreshToken } = useSession.getState();
      if (refreshToken) {
        await refreshSession();
      }
      if (!cancelled) setBootstrapped(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [session.hydrated]);

  const me = useQuery({
    queryKey: ['me'],
    queryFn: (): Promise<MeDto> => authApi.me(),
    enabled: session.hydrated && session.accessToken !== null && bootstrapped,
    retry: 0,
  });

  // A supervisor is an employer account with no organisation: before sending
  // anyone to the employer dashboard, ask whether they are really a venue desk.
  const mineQ = useQuery({
    queryKey: ['manager', 'jobs'],
    queryFn: managerApi.myJobs,
    enabled: session.hydrated && me.isSuccess && me.data.account.role === 'employer',
    retry: 0,
  });

  useEffect(() => {
    if (!session.hydrated) return;
    if (!session.accessToken) {
      router.replace('/login');
      return;
    }
    if (me.isSuccess) {
      const account = me.data.account;
      session.setAccount({
        publicId: account.publicId,
        role: account.role,
        status: account.status,
      });
      if (!account.role) {
        // Picker only right after an OTP verify in THIS app run. A cold start
        // that finds a role-less account is a dead signup attempt: drop the
        // token and start again at the number screen.
        if (isRolePickerArmed()) router.replace('/role');
        else {
          void session.clearSession().then(() => router.replace('/login'));
        }
      } else if (account.role === 'worker') router.replace('/worker');
      else if (account.role === 'employer') {
        if (!mineQ.isSuccess) return; // wait — they may be a venue supervisor
        router.replace((mineQ.data?.managers.length ?? 0) > 0 ? '/manager' : '/employer');
      }
      else router.replace('/dev'); // admin console lives in the Admin app
    } else if (me.isError) {
      const status = me.error instanceof AppError ? me.error.status : undefined;
      if (status === 401) {
        void session.clearSession().then(() => router.replace('/login'));
      }
      // transient/network failures fall through to the retry UI below
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.hydrated, session.accessToken, me.isSuccess, me.isError, mineQ.isSuccess, mineQ.data]);

  if (!session.hydrated || (session.accessToken && me.isPending)) {
    return (
      <Screen title={en.common.appName}>
        <LoadingStatus />
      </Screen>
    );
  }

  if (session.accessToken && me.isError) {
    const status = me.error instanceof AppError ? me.error.status : undefined;
    if (status === 401) {
      return (
        <Screen title={en.common.appName}>
          <LoadingStatus />
        </Screen>
      );
    }
    return (
      <Screen title={en.common.appName}>
        <StatusPanel>
          <View style={styles.iconTile}>
            <Ionicons name="cloud-offline-outline" size={26} color={Colors.light.warning} />
          </View>
          <Text style={styles.status}>{errorMessage(me.error)}</Text>
          <Button
            variant="primary"
            size="lg"
            label={en.common.retry}
            onPress={() => void me.refetch()}
          />
          <Button variant="ghost" label={en.auth.loginTitle} onPress={() => router.replace('/login')} />
        </StatusPanel>
      </Screen>
    );
  }

  return (
    <Screen title={en.common.appName}>
      <LoadingStatus />
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl,
    padding: Spacing.four,
    ...Elevation.card,
  },
  iconTile: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.backgroundSelected,
  },
  status: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    textAlign: 'center',
    color: Colors.light.text,
  },
});
