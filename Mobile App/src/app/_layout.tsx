import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { NotoSansDevanagari_500Medium, NotoSansDevanagari_700Bold } from '@expo-google-fonts/noto-sans-devanagari';
import { NotoSansTamil_500Medium, NotoSansTamil_700Bold } from '@expo-google-fonts/noto-sans-tamil';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSession } from '@/store/session';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SplashScreen } from '@/components/SplashScreen';
import { LocaleProvider, useT } from '@/i18n';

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
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_800ExtraBold,
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    NotoSansTamil_500Medium,
    NotoSansTamil_700Bold,
    NotoSansDevanagari_500Medium,
    NotoSansDevanagari_700Bold,
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Local fonts load in well under a second; hold the frame so no screen
  // ever paints with a fallback family.
  if (!fontsLoaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <SafeAreaProvider>
          <StatusBar style="auto" />
          <OfflineBanner />
          <ReadyGate>
            <Stack screenOptions={{ headerShown: false }} />
          </ReadyGate>
          {!splashHidden ? (
            <SplashScreen ready={hydrated} onHidden={() => setSplashHidden(true)} />
          ) : null}
        </SafeAreaProvider>
      </LocaleProvider>
    </QueryClientProvider>
  );
}
