import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold } from '@expo-google-fonts/manrope';
import { useEffect } from 'react';

import { TermsGate } from '@/components/terms-gate';
import { ThemePreviewActions } from '@/components/theme-preview-actions';
import { AppThemeProvider, useAppTheme } from '@/features/settings/settings-context';
import { getCatalogService } from '@/features/catalog';
import { TermsProvider, useTerms } from '@/features/terms/terms-context';
import { buildNavigationTheme } from '@/theme/navigation';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  useEffect(() => {
    void getCatalogService().fetchManifestResult().catch(() => undefined);
  }, []);

  return (
    <AppThemeProvider>
      <TermsProvider>
        <RootNavigator />
      </TermsProvider>
    </AppThemeProvider>
  );
}

function RootNavigator() {
  const { palette, settings, hydrated: settingsHydrated } = useAppTheme();
  const { hydrated: termsHydrated } = useTerms();
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
  });
  const ready = settingsHydrated && termsHydrated && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={buildNavigationTheme(palette)}>
      <StatusBar style={palette.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
          animation: settings.reduceMotion ? 'none' : 'default',
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="studio" />
        <Stack.Screen name="hymnals" />
        <Stack.Screen name="metronome" />
        <Stack.Screen name="tuner" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="legal/terms" />
        <Stack.Screen name="legal/privacy" />
        <Stack.Screen name="legal/cookies" />
        <Stack.Screen name="legal/about" />
        <Stack.Screen name="legal/licenses" />
      </Stack>
      <ThemePreviewActions />
      <TermsGate />
    </ThemeProvider>
  );
}
