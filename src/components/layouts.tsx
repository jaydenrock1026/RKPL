import { Platform } from 'react-native';
import { Redirect, router, Stack, Tabs } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/lib/theme';
import { IconButton, Ionicons, Loading, type IconName } from './ui';

/** Stack for a role: guards the role and styles pushed screens' headers. */
export function RoleStack({ role }: { role: 'coach' | 'athlete' }) {
  const { loading, session, profile } = useAuth();
  if (loading || (session && !profile)) return <Loading />;
  if (!session) return <Redirect href="/sign-in" />;
  if (profile?.role !== role) return <Redirect href="/" />;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.bold },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        headerLeft: ({ canGoBack }) =>
          canGoBack ? <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} /> : null,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

export function RoleTabs({ tabs }: { tabs: { name: string; title: string; icon: IconName; badge?: number }[] }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: '#0E0E10', borderTopColor: colors.border, ...(Platform.OS === 'web' ? { height: 68, paddingTop: 6, paddingBottom: 10 } : {}) },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, paddingBottom: 2, overflow: 'visible' },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarBadge: t.badge ? t.badge : undefined,
            tabBarBadgeStyle: { backgroundColor: colors.blue },
            tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} size={size} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
