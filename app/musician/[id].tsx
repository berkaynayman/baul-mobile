import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import { formatDateTime } from '@/features/performance/DateTimeField';
import { useAuth } from '@/providers/AuthProvider';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function PublicMusicianProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { session, account } = useAuth();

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

  const followMutation = useMutation({
    mutationFn: (currentlyFollowing: boolean) =>
      currentlyFollowing ? baulApi.unfollowMusician(id!) : baulApi.followMusician(id!),
    onSuccess: (res) => {
      qc.setQueryData(['musician', id], (old: any) =>
        old ? { ...old, isFollowing: res.isFollowing } : old
      );
    },
    onError: (err) => Alert.alert('Follow Action Failed', getErrorMessage(err)),
  });

  const interestMutation = useMutation({
    mutationFn: ({ perfId, isInterested }: { perfId: string; isInterested: boolean }) =>
      isInterested ? baulApi.clearInterest(perfId) : baulApi.markInterest(perfId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['musician-performances', id] });
    },
    onError: (err) => Alert.alert('Interest Action Failed', getErrorMessage(err)),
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
  const isOwnProfile = account?.musicianProfileId === musician.id;
  const isFollowing = Boolean(musician.isFollowing);

  const handleFollowPress = () => {
    if (!session) {
      router.push('/(auth)/sign-in');
      return;
    }
    followMutation.mutate(isFollowing);
  };

  const handleInterestPress = (perfId: string, currentlyInterested: boolean) => {
    if (!session) {
      router.push('/(auth)/sign-in');
      return;
    }
    interestMutation.mutate({ perfId, isInterested: currentlyInterested });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.name}>{musician.displayName}</Text>

        {!isOwnProfile && (
          <Pressable
            style={[
              isFollowing ? styles.followingBtn : styles.followBtn,
              followMutation.isPending && styles.disabled,
            ]}
            onPress={handleFollowPress}
            disabled={followMutation.isPending}
          >
            <Text style={isFollowing ? styles.followingBtnText : styles.followBtnText}>
              {followMutation.isPending
                ? '...'
                : isFollowing
                  ? 'Following'
                  : '+ Follow'}
            </Text>
          </Pressable>
        )}
      </View>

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
        upcoming.map((plan) => {
          const isInterested = Boolean(plan.isInterested);
          return (
            <View key={plan.id} style={styles.planCard}>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/performance/[id]', params: { id: plan.id } })
                }
              >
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
              </Pressable>

              <View style={styles.planFooter}>
                <Pressable
                  style={isInterested ? styles.interestedBtnActive : styles.interestedBtn}
                  onPress={() => handleInterestPress(plan.id, isInterested)}
                  disabled={interestMutation.isPending}
                >
                  <Text
                    style={
                      isInterested ? styles.interestedTextActive : styles.interestedText
                    }
                  >
                    {isInterested ? '✓ Interested' : 'Mark Interested'}
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.detailsLink}
                  onPress={() =>
                    router.push({ pathname: '/performance/[id]', params: { id: plan.id } })
                  }
                >
                  <Text style={styles.detailsLinkText}>Details →</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#fff' },
  errorText: { color: '#b91c1c', fontSize: 14, textAlign: 'center' },
  container: { padding: 18, backgroundColor: '#fff', flexGrow: 1 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  name: { fontSize: 24, fontWeight: '700', color: '#111827', flex: 1 },
  followBtn: {
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
  },
  followBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  followingBtn: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
  },
  followingBtnText: { color: '#1d4ed8', fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.6 },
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
    marginBottom: 12,
  },
  planTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 4 },
  planMeta: { fontSize: 12, color: '#4b5563', marginBottom: 2 },
  planDesc: { fontSize: 13, color: '#374151', marginTop: 6 },
  planFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
  },
  interestedBtn: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  interestedBtnActive: {
    borderWidth: 1,
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  interestedText: { fontSize: 12, fontWeight: '600', color: '#111827' },
  interestedTextActive: { fontSize: 12, fontWeight: '700', color: '#1d4ed8' },
  detailsLink: { paddingVertical: 6, paddingHorizontal: 4 },
  detailsLinkText: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
});
