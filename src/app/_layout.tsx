import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, TitanOne_400Regular } from '@expo-google-fonts/titan-one';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_900Black } from '@expo-google-fonts/inter';
import { AuthProvider } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Platform } from 'react-native';
import { DEMO } from '@/lib/supabase';
import { demoRole } from '@/lib/demo';
import { DemoShowcase } from '@/components/DemoShowcase';
import { startAutoUpdate } from '@/lib/autoUpdate';

if (!DEMO) startAutoUpdate();

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({ TitanOne_400Regular, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_900Black });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;
  if (DEMO && Platform.OS === 'web' && !demoRole) return <DemoShowcase />;

  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </AuthProvider>
  );
}
