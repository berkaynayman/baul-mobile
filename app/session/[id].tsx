import { baulApi } from '@/api/baulApi';
import { BaulApiError } from '@/api/client';
import { getErrorMessage } from '@/api/errorMessages';
import { formatDateTime } from '@/features/performance/DateTimeField';
import ReportModal from '@/features/report/ReportModal';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

export default function LiveSessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [reportOpen, setReportOpen] = useState(false);

  const { data: session, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['live-session', id],
    queryFn: () => baulApi.getLiveSession(id!),
    enabled: Boolean(id),
    staleTime: 0, // Always fetch current state on open (UC10)
  });

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (isError || !session) {
    const isGone = error instanceof BaulApiError && error.status === 404;
    return (
      <View style={styles.centered}>
        <Text style={styles.inactiveTitle}>
          {isGone ? 'Session No Longer Available' : 'Unable to Load Session'}
        </Text>
        <Text style={styles.inactiveDesc}>
          {isGone
            ? 'This live session has ended or is no longer visible.'
            : getErrorMessage(error)}
        </Text>
        <Pressable style={styles.primaryBtn} onPress={() => refetch()}>
          <Text style={styles.primaryBtnText}>Refresh</Text>
        </Pressable>
      </View>
    );
  }

  const isActive = session.status === 'active';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {!isActive && (
        <View style={styles.inactiveBanner}>
          <Text style={styles.inactiveBannerTitle}>Session No Longer Active</Text>
          <Text style={styles.inactiveBannerText}>
            Current status: {session.status.toUpperCase()}.
            {session.endedAt ? ` Ended at ${formatDateTime(session.endedAt)}.` : ''}
          </Text>
        </View>
      )}

      <View style={styles.statusRow}>
        <View style={[styles.badge, isActive ? styles.badgeActive : styles.badgeInactive]}>
          <Text style={styles.badgeText}>{session.status.toUpperCase()}</Text>
        </View>
        <Pressable onPress={() => refetch()}>
          <Text style={styles.refreshText}>Refresh status</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>{session.title}</Text>
      <Text style={styles.artist}>Performed by {session.musician.displayName}</Text>

      <View style={styles.infoCard}>
        <Text style={styles.infoLine}>Started: {formatDateTime(session.startedAt)}</Text>
        <Text style={styles.infoLine}>Scheduled end: {formatDateTime(session.endsAt)}</Text>
        <Text style={styles.infoLine}>
          Position updated: {formatDateTime(session.locationUpdatedAt)}
        </Text>
        <Text style={styles.infoLine}>
          Location: {session.location.label ? `${session.location.label} • ` : ''}
          {session.location.latitude.toFixed(5)}, {session.location.longitude.toFixed(5)}
        </Text>
      </View>

      <View style={styles.miniMap}>
        <MapView
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_GOOGLE}
          scrollEnabled={false}
          zoomEnabled={false}
          region={{
            latitude: session.location.latitude,
            longitude: session.location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
        >
          <Marker
            coordinate={{
              latitude: session.location.latitude,
              longitude: session.location.longitude,
            }}
            pinColor={isActive ? '#dc2626' : '#6b7280'}
          />
        </MapView>
      </View>

      <Pressable
        style={styles.primaryBtn}
        onPress={() =>
          router.push({
            pathname: '/musician/[id]',
            params: { id: session.musician.id },
          })
        }
      >
        <Text style={styles.primaryBtnText}>View Musician Profile</Text>
      </Pressable>

      <Pressable
        style={{ marginTop: 12, alignItems: 'center', paddingVertical: 10 }}
        onPress={() => {
          if (!session) {
            router.push('/(auth)/sign-in');
            return;
          }
          setReportOpen(true);
        }}
      >
        <Text style={{ color: '#b91c1c', fontSize: 13, fontWeight: '600' }}>
          Report Issue
        </Text>
      </Pressable>

      <ReportModal
        visible={reportOpen}
        targetType="liveSession" // performance/[id].tsx içinde "performance"
        targetId={id!}
        onClose={() => setReportOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#fff' },
  container: { padding: 18, backgroundColor: '#fff', flexGrow: 1 },
  inactiveBanner: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  inactiveBannerTitle: { fontWeight: '700', color: '#92400e', marginBottom: 2 },
  inactiveBannerText: { color: '#92400e', fontSize: 13 },
  inactiveTitle: { fontSize: 19, fontWeight: '700', marginBottom: 8 },
  inactiveDesc: { fontSize: 14, color: '#4b5563', textAlign: 'center', marginBottom: 18 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeActive: { backgroundColor: '#dc2626' },
  badgeInactive: { backgroundColor: '#6b7280' },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  refreshText: { color: '#2563eb', fontSize: 13, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: '#111827' },
  artist: { fontSize: 15, color: '#4b5563', marginTop: 4, marginBottom: 16 },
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
    height: 190,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 18,
  },
  primaryBtn: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
