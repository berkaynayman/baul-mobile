import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import { formatDateTime } from '@/features/performance/DateTimeField';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
      ActivityIndicator,
      Pressable,
      ScrollView,
      StyleSheet,
      Text,
      View,
} from 'react-native';

export default function PublicMusicianProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const musicianQuery = useQuery({
    queryKey: ['musician', id],
    queryFn: () => baulApi.getMusician(id!),
    enabled: Boolean(id),
  });

  const upcomingQuery = useQuery({
    queryKey: ['musician-performances', id],
    queryFn: () => baulApi.getMusicianPerformances(id!, { limit: 25 }),
    enabled: Boolean(id),
  });

  if (musicianQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (musicianQuery.isError || !musicianQuery.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{getErrorMessage(musicianQuery.error)}</Text>
      </View>
    );
  }

  const musician = musicianQuery.data;
  const upcoming = upcomingQuery.data?.items ?? [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.name}>{musician.displayName}</Text>

      {musician.genres.length > 0 && (
        <View style={styles.genreRow}>
          {musician.genres.map((g) => (
            <View key={g} style={styles.genreChip}>
              <Text style={styles.genreText}>{g}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.bio}>
        {musician.bio?.trim() ? musician.bio : 'No bio provided yet.'}
      </Text>

      {musician.activeSessionId && (
        <Pressable
          style={styles.liveBanner}
          onPress={() =>
            router.push({
              pathname: '/session/[id]',
              params: { id: musician.activeSessionId! },
            })
          }
        >
          <Text style={styles.liveBannerText}>LIVE NOW — View Active Session</Text>
        </Pressable>
      )}

      <Text style={styles.sectionTitle}>Upcoming Planned Performances</Text>

      {upcomingQuery.isLoading ? (
        <ActivityIndicator style={{ marginTop: 12 }} />
      ) : upcoming.length === 0 ? (
        <Text style={styles.emptyText}>No upcoming planned performances.</Text>
      ) : (
        upcoming.map((plan) => (
          <View key={plan.id} style={styles.planCard}>
            <Text style={styles.planTitle}>{plan.title}</Text>
            <Text style={styles.planMeta}>
              {formatDateTime(plan.startsAt)} — {formatDateTime(plan.endsAt)}
            </Text>
            <Text style={styles.planMeta}>
              {plan.location.label ? `${plan.location.label} • ` : ''}
              {plan.location.latitude.toFixed(4)}, {plan.location.longitude.toFixed(4)}
            </Text>
            {plan.description ? (
              <Text style={styles.planDesc}>{plan.description}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#fff' },
  errorText: { color: '#b91c1c', fontSize: 14, textAlign: 'center' },
  container: { padding: 18, backgroundColor: '#fff', flexGrow: 1 },
  name: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 8 },
  genreRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  genreChip: { backgroundColor: '#f3f4f6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  genreText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  bio: { fontSize: 14, color: '#4b5563', lineHeight: 20, marginBottom: 18 },
  liveBanner: {
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  liveBannerText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 10 },
  emptyText: { fontSize: 14, color: '#6b7280' },
  planCard: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  planTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 4 },
  planMeta: { fontSize: 12, color: '#4b5563', marginBottom: 2 },
  planDesc: { fontSize: 13, color: '#374151', marginTop: 6 },
});
