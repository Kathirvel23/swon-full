import { Quicksand_500Medium, Quicksand_600SemiBold, Quicksand_700Bold } from '@expo-google-fonts/quicksand';
import { Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { NotoSansDevanagari_500Medium, NotoSansDevanagari_700Bold } from '@expo-google-fonts/noto-sans-devanagari';
import { NotoSansTamil_500Medium, NotoSansTamil_700Bold } from '@expo-google-fonts/noto-sans-tamil';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as NativeSplash from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSession } from '@/store/session';
import { Colors, Motion } from '@/constants/theme';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SplashScreen } from '@/components/SplashScreen';
import { LocaleProvider, useT } from '@/i18n';

/**
 * Hold the OS splash from the earliest module evaluation. Without this the
 * native splash is released at the first committed frame, and the frame below
 * (`!fontsLoaded`) paints nothing — so on a cold start the window background
 * flashes before the animated splash appears. Both surfaces are #0B4540, so
 * holding it makes the hand-off invisible.
 *
 * Fails silently on platforms where the API is a no-op (web).
 */
void NativeSplash.preventAutoHideAsync().catch(() => undefined);

/**
 * Holds the navigator until the saved language has been read, so the first frame
 * is never painted in the wrong language. The splash (rendered outside this gate)
 * covers the few milliseconds it takes.
 */
function ReadyGate({ children }: { children: ReactNode }) {
  const { ready } = useT();
  return ready ? <>{children}</> : null;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * Root layout: the two app-wide providers (server state + session hydration)
 * and the top-level navigator (architecture §6/§10). Role screens live in
 * (auth)/, worker/, employer/ — headers stay hidden in the foundation;
 * production navigation chrome arrives with the UI/UX phase.
 *
 * V3 (plan U1): the display + body families load here once, before first
 * paint, so every screen can use `Fonts.display` / `Fonts.body` safely.
 */
export default function RootLayout() {
  const hydrate = useSession((state) => state.hydrate);
  const hydrated = useSession((state) => state.hydrated);
  const [splashHidden, setSplashHidden] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold,
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    NotoSansTamil_500Medium,
    NotoSansTamil_700Bold,
    NotoSansDevanagari_500Medium,
    NotoSansDevanagari_700Bold,
  });

  // A font failure must never trap the app behind a splash: proceed with the
  // platform fallback family rather than blocking every screen forever.
  const appReady = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Release the OS splash only AFTER the commit that paints the animated
  // splash, so the hand-off is teal → teal with no window-background frame
  // between them. NativeSplash.hideAsync is a no-op where unsupported.
  useEffect(() => {
    if (!appReady) return;
    void NativeSplash.hideAsync().catch(() => undefined);
  }, [appReady]);

  // Fonts load in well under a second. Paint the brand field rather than null
  // so that even if the OS splash was already released (or the platform ignores
  // the hold), the visible frame is #0B4540 and never the white window
  // background.
  if (!appReady) return <View style={styles.bootCover} />;

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <SafeAreaProvider>
          <StatusBar style="auto" />
          <OfflineBanner />
          <ReadyGate>
            <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: Motion.screen, gestureEnabled: true }}>
              {/* Tab-level routes fade: a tab switch is lateral, not a drill-down.
                  Detail routes keep the platform push slide. */}
              <Stack.Screen name="worker/index" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="jobs" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="attendance" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="earnings" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="worker/profile" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              {/* Host tabs — same lateral fade so hiring doesn't feel like the older app */}
              <Stack.Screen name="employer/index" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="employer/jobs" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="employer/job/[publicId]" options={{ animation: 'slide_from_right', gestureEnabled: true }} />
              <Stack.Screen name="employer/workers" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="employer/payments" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
              <Stack.Screen name="employer/profile" options={{ animation: 'fade', animationDuration: Motion.screen, gestureEnabled: false }} />
            </Stack>
          </ReadyGate>
          {!splashHidden ? (
            <SplashScreen ready={hydrated} onHidden={() => setSplashHidden(true)} />
          ) : null}
        </SafeAreaProvider>
      </LocaleProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  /** The brand field shown while fonts load — identical to the OS splash colour. */
  bootCover: {
    flex: 1,
    backgroundColor: Colors.light.primaryDeep,
  },
});
