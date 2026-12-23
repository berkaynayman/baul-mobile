import { baulApi } from '@/api/baulApi';
import { useAuth } from '@/providers/AuthProvider';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MusicianProfileForm } from '../../features/musician/MusicianProfileForm';

export default function ProfileTabScreen() {
  const { session, account, isInitializing, isAccountLoading, signOut, refreshAccount } = useAuth();

  const musicianId = account?.musicianProfileId;
  const { data: musicianProfile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['musician', musicianId],
    queryFn: () => baulApi.getMusician(musicianId!),
    enabled: Boolean(musicianId),
  });

  if (isInitializing || isAccountLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Account</Text>
        <Text style={styles.description}>
          Sign in to follow street musicians, mark interest in upcoming sets, or create a musician
          profile.
        </Text>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Sign In</Text>
          </Pressable>
        </Link>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Create Account</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Account</Text>
          <Text style={styles.email}>{account?.email ?? session.user.email}</Text>
        </View>
        <Pressable style={styles.signOutButton} onPress={signOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>

      {account && !account.emailVerified && (
        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>Email Verification Required</Text>
          <Text style={styles.warningText}>
            Please verify your email address before scheduling performances or starting live
            sessions.
          </Text>
          <Pressable onPress={refreshAccount}>
            <Text style={styles.refreshLink}>I&apos;ve verified my email — Refresh</Text>
          </Pressable>
        </View>
      )}

      {isProfileLoading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <MusicianProfileForm initialProfile={musicianProfile} onSaved={refreshAccount} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#fff' },
  container: { padding: 20, backgroundColor: '#fff', flexGrow: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '700' },
  email: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  description: { textAlign: 'center', color: '#4b5563', marginVertical: 16, lineHeight: 20 },
  primaryButton: {
    backgroundColor: '#111827',
    paddingVertical: 13,
    paddingHorizontal: 32,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 13,
    paddingHorizontal: 32,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#111827', fontSize: 16, fontWeight: '600' },
  signOutButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#fee2e2',
  },
  signOutText: { color: '#b91c1c', fontWeight: '600', fontSize: 13 },
  warningBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  warningTitle: { fontWeight: '700', color: '#92400e', marginBottom: 4 },
  warningText: { color: '#92400e', fontSize: 13, lineHeight: 18 },
  refreshLink: { color: '#b45309', fontWeight: '700', marginTop: 8, fontSize: 13 },
});
