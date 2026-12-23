import { AuthProvider } from '@/providers/AuthProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <QueryProvider>
      <AuthProvider>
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
        </Stack>
      </AuthProvider>
    </QueryProvider>
  );
}
