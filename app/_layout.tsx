import { AuthProvider } from '@/providers/AuthProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function RootStack() {
  const router = useRouter();

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as {
        targetType?: string;
        targetId?: string;
      };

      if (data?.targetType === 'liveSession' && data.targetId) {
        router.push({ pathname: '/session/[id]', params: { id: data.targetId } });
      } else if (data?.targetType === 'performance' && data.targetId) {
        router.push({ pathname: '/performance/[id]', params: { id: data.targetId } });
      } else {
        router.push('/(tabs)/notifications');
      }
    });

    return () => sub.remove();
  }, [router]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="(auth)/sign-in"
        options={{ headerShown: true, title: 'Sign In', presentation: 'modal' }}
      />
      <Stack.Screen
        name="(auth)/sign-up"
        options={{ headerShown: true, title: 'Create Account', presentation: 'modal' }}
      />
      <Stack.Screen
        name="session/[id]"
        options={{ headerShown: true, title: 'Live Session' }}
      />
      <Stack.Screen
        name="musician/[id]"
        options={{ headerShown: true, title: 'Musician Profile' }}
      />
      <Stack.Screen
        name="performance/[id]"
        options={{ headerShown: true, title: 'Performance Plan' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryProvider>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </QueryProvider>
  );
}
