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
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  planned: { bg: '#dbeafe', text: '#1d4ed8' },
  active: { bg: '#dcfce7', text: '#15803d' },
  ended: { bg: '#e5e7eb', text: '#374151' },
  expired: { bg: '#f3f4f6', text: '#6b7280' },
  cancelled: { bg: '#fee2e2', text: '#b91c1c' },
  hidden: { bg: '#fef3c7', text: '#92400e' },
};

export default function PerformanceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useAuth();

  const perfQuery = useQuery({
    queryKey: ['performance', id],
    queryFn: () => baulApi.getPerformance(id!),
    enabled: Boolean(id),
    staleTime: 0, // Always fetch current status when opened from a notification (UC14)
  });

  const interestMutation = useMutation({
    mutationFn: (currentlyInterested: boolean) =>
      currentlyInterested ? baulApi.clearInterest(id!) : baulApi.markInterest(id!),
    onSuccess: (res) => {
      qc.setQueryData(['performance', id], (old: any) =>
        old ? { ...old, isInterested: res.isInterested } : old
      );
      qc.invalidateQueries({ queryKey: ['musician-performances'] });
    },
    onError: (err) => Alert.alert('Action Failed', getErrorMessage(err)),
  });

  if (perfQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (perfQuery.isError || !perfQuery.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{getErrorMessage(perfQuery.error)}</Text>
        <Pressable style={styles.primaryBtn} onPress={() => perfQuery.refetch()}>
          <Text style={styles.primaryBtnText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const perf = perfQuery.data;
  const badge = STATUS_STYLES[perf.status] ?? STATUS_STYLES.ended;
  const isInterested = Boolean(perf.isInterested);

  const handleToggleInterest = () => {
    if (!session) {
      router.push('/(auth)/sign-in');
      return;
    }
    interestMutation.mutate(isInterested);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {perf.status === 'cancelled' && (
        <View style={styles.cancelledBanner}>
          <Text style={styles.cancelledTitle}>This Performance Was Cancelled</Text>
          {perf.cancellationReason ? (
            <Text style={styles.cancelledText}>Reason: {perf.cancellationReason}</Text>
          ) : null}
          {perf.cancelledAt ? (
            <Text style={styles.cancelledText}>
              Cancelled at {formatDateTime(perf.cancelledAt)}
            </Text>
          ) : null}
        </View>
      )}

      {(perf.status === 'ended' || perf.status === 'expired') && (
        <View style={styles.endedBanner}>
          <Text style={styles.endedTitle}>Performance No Longer Active</Text>
          <Text style={styles.endedText}>Current status: {perf.status.toUpperCase()}.</Text>
        </View>
      )}

      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.text }]}>
            {perf.status.toUpperCase()}
          </Text>
        </View>
        <Pressable onPress={() => perfQuery.refetch()}>
          <Text style={styles.refreshText}>Refresh status</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>{perf.title}</Text>
      <Pressable
        onPress={() =>
          router.push({ pathname: '/musician/[id]', params: { id: perf.musician.id } })
        }
      >
        <Text style={styles.artistLink}>by {perf.musician.displayName}</Text>
      </Pressable>

      {perf.description ? <Text style={styles.description}>{perf.description}</Text> : null}

      <View style={styles.infoCard}>
        <Text style={styles.infoLine}>Starts: {formatDateTime(perf.startsAt)}</Text>
        <Text style={styles.infoLine}>Ends: {formatDateTime(perf.endsAt)}</Text>
        <Text style={styles.infoLine}>
          Location: {perf.location.label ? `${perf.location.label} • ` : ''}
          {perf.location.latitude.toFixed(5)}, {perf.location.longitude.toFixed(5)}
        </Text>
      </View>

      <View style={styles.miniMap}>
        <MapView
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_GOOGLE}
          scrollEnabled={false}
          zoomEnabled={false}
          region={{
            latitude: perf.location.latitude,
            longitude: perf.location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
        >
          <Marker
            coordinate={{
              latitude: perf.location.latitude,
              longitude: perf.location.longitude,
            }}
          />
        </MapView>
      </View>

      {perf.status === 'active' && perf.liveSessionId && (
        <Pressable
          style={styles.liveBtn}
          onPress={() =>
            router.push({ pathname: '/session/[id]', params: { id: perf.liveSessionId! } })
          }
        >
          <Text style={styles.liveBtnText}>View Active Live Session</Text>
        </Pressable>
      )}

      {perf.status === 'planned' && (
        <Pressable
          style={[
            isInterested ? styles.interestedActiveBtn : styles.primaryBtn,
            interestMutation.isPending && styles.disabled,
          ]}
          onPress={handleToggleInterest}
          disabled={interestMutation.isPending}
        >
          <Text style={isInterested ? styles.interestedActiveText : styles.primaryBtnText}>
            {interestMutation.isPending
              ? 'Updating...'
              : isInterested
                ? '✓ Interested (Tap to Remove)'
                : 'Mark as Interested'}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#fff' },
  errorText: { color: '#b91c1c', marginBottom: 14, textAlign: 'center' },
  container: { padding: 18, backgroundColor: '#fff', flexGrow: 1 },
  cancelledBanner: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  cancelledTitle: { fontWeight: '700', color: '#991b1b', marginBottom: 2 },
  cancelledText: { color: '#991b1b', fontSize: 13 },
  endedBanner: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  endedTitle: { fontWeight: '700', color: '#92400e', marginBottom: 2 },
  endedText: { color: '#92400e', fontSize: 13 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  refreshText: { color: '#2563eb', fontSize: 13, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: '#111827' },
  artistLink: { fontSize: 15, color: '#2563eb', fontWeight: '600', marginTop: 4, marginBottom: 12 },
  description: { fontSize: 14, color: '#374151', lineHeight: 20, marginBottom: 14 },
  infoCard: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    gap: 6,
  },
  infoLine: { fontSize: 13, color: '#374151' },
  miniMap: {
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 18,
  },
  liveBtn: {
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  liveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  primaryBtn: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  interestedActiveBtn: {
    backgroundColor: '#eff6ff',
    borderWidth: 1.5,
    borderColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  interestedActiveText: { color: '#1d4ed8', fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
