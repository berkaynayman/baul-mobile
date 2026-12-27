import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { NearbyLiveSession } from '@/api/types';
import { LocationPermissionFallback } from '@/features/map/LocationPermissionFallback';
import { formatDateTime } from '@/features/performance/DateTimeField';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Circle, Marker, PROVIDER_GOOGLE } from 'react-native-maps';

type LocationState =
  | { status: 'loading' }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' }
  | { status: 'ready'; latitude: number; longitude: number };

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m away`;
  }
  return `${(meters / 1000).toFixed(2)} km away`;
}

export default function LiveMapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView | null>(null);
  const [locState, setLocState] = useState<LocationState>({ status: 'loading' });
  const [selectedSession, setSelectedSession] = useState<NearbyLiveSession | null>(null);

  const fetchLocation = useCallback(async (requestPermissionIfNeeded: boolean) => {
    try {
      let perm = await Location.getForegroundPermissionsAsync();

      if (perm.status !== 'granted' && requestPermissionIfNeeded) {
        perm = await Location.requestForegroundPermissionsAsync();
      }

      if (perm.status !== 'granted') {
        setSelectedSession(null);
        setLocState({ status: 'denied', canAskAgain: perm.canAskAgain });
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocState({
        status: 'ready',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch {
      setSelectedSession(null);
      setLocState({ status: 'unavailable' });
    }
  }, []);

  // Request location when the Live Map tab is first opened
  useEffect(() => {
    fetchLocation(true);
  }, [fetchLocation]);

  // Re-check permission whenever returning from device Settings (T07)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        fetchLocation(false);
      }
    });
    return () => sub.remove();
  }, [fetchLocation]);

  // Re-check permission and refresh when focusing the Map tab
  useFocusEffect(
    useCallback(() => {
      if (locState.status === 'ready') {
        fetchLocation(false);
      }
    }, [fetchLocation, locState.status])
  );

  const nearbyQuery = useQuery({
    queryKey: [
      'nearby-sessions',
      locState.status === 'ready' ? locState.latitude.toFixed(4) : null,
      locState.status === 'ready' ? locState.longitude.toFixed(4) : null,
    ],
    queryFn: () => {
      if (locState.status !== 'ready') return Promise.resolve([]);
      return baulApi.getNearbySessions({
        latitude: locState.latitude,
        longitude: locState.longitude,
        limit: 100,
      });
    },
    enabled: locState.status === 'ready',
    refetchInterval: 30_000,
  });

  if (locState.status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Obtaining your current location...</Text>
      </View>
    );
  }

  if (locState.status === 'denied') {
    return (
      <LocationPermissionFallback
        reason="denied"
        canAskAgain={locState.canAskAgain}
        onRetry={() => fetchLocation(true)}
      />
    );
  }

  if (locState.status === 'unavailable') {
    return (
      <LocationPermissionFallback
        reason="unavailable"
        onRetry={() => fetchLocation(true)}
      />
    );
  }

  const sessions = nearbyQuery.data ?? [];

  const handleRecenterAndRefresh = async () => {
    await fetchLocation(false);
    await nearbyQuery.refetch();
    mapRef.current?.animateToRegion(
      {
        latitude: locState.latitude,
        longitude: locState.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      },
      400
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={{
          latitude: locState.latitude,
          longitude: locState.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        onPress={() => setSelectedSession(null)}
      >
        <Circle
          center={{ latitude: locState.latitude, longitude: locState.longitude }}
          radius={10_000}
          strokeColor="rgba(37, 99, 235, 0.45)"
          fillColor="rgba(37, 99, 235, 0.06)"
          strokeWidth={1.5}
        />

        {sessions.map((item) => (
          <Marker
            key={item.id}
            coordinate={{
              latitude: item.location.latitude,
              longitude: item.location.longitude,
            }}
            pinColor="#dc2626"
            title={item.title}
            description={`${item.musician.displayName} • ${formatDistance(item.distanceMeters)}`}
            onPress={(e) => {
              e.stopPropagation();
              setSelectedSession(item);
            }}
          />
        ))}
      </MapView>

      {/* Top Status Pill */}
      <View style={styles.topOverlay}>
        <View style={styles.statusPill}>
          <Text style={styles.statusTitle}>
            {nearbyQuery.isLoading
              ? 'Searching within 10 km...'
              : `${sessions.length} live ${sessions.length === 1 ? 'session' : 'sessions'} within 10 km`}
          </Text>
          <Text style={styles.statusCoords}>
            Your pos: {locState.latitude.toFixed(4)}, {locState.longitude.toFixed(4)}
          </Text>
        </View>

        <Pressable
          style={styles.refreshBtn}
          onPress={handleRecenterAndRefresh}
          disabled={nearbyQuery.isRefetching}
        >
          {nearbyQuery.isRefetching ? (
            <ActivityIndicator size="small" color="#111827" />
          ) : (
            <Ionicons name="refresh" size={20} color="#111827" />
          )}
        </Pressable>
      </View>

      {/* Error Banner */}
      {nearbyQuery.isError && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{getErrorMessage(nearbyQuery.error)}</Text>
        </View>
      )}

      {/* Selected Marker Preview Card */}
      {selectedSession && (
        <View style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <View style={styles.liveTag}>
              <Text style={styles.liveTagText}>LIVE</Text>
            </View>
            <Text style={styles.distanceText}>
              {formatDistance(selectedSession.distanceMeters)}
            </Text>
          </View>

          <Text style={styles.previewTitle}>{selectedSession.title}</Text>
          <Text style={styles.previewArtist}>by {selectedSession.musician.displayName}</Text>
          <Text style={styles.previewMeta}>
            {selectedSession.location.label ? `${selectedSession.location.label} • ` : ''}
            Ends {formatDateTime(selectedSession.endsAt)}
          </Text>

          <View style={styles.previewActions}>
            <Pressable
              style={styles.detailBtn}
              onPress={() =>
                router.push({
                  pathname: '/session/[id]',
                  params: { id: selectedSession.id },
                })
              }
            >
              <Text style={styles.detailBtnText}>Session Details</Text>
            </Pressable>
            <Pressable
              style={styles.profileBtn}
              onPress={() =>
                router.push({
                  pathname: '/musician/[id]',
                  params: { id: selectedSession.musician.id },
                })
              }
            >
              <Text style={styles.profileBtnText}>Musician Profile</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingText: { marginTop: 12, color: '#4b5563', fontSize: 14 },
  topOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  statusTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  statusCoords: { fontSize: 11, color: '#6b7280', marginTop: 2, fontFamily: 'monospace' },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  errorBanner: {
    position: 'absolute',
    top: 76,
    left: 12,
    right: 12,
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: { color: '#991b1b', fontSize: 13, fontWeight: '500' },
  previewCard: {
    position: 'absolute',
    bottom: 16,
    left: 14,
    right: 14,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  liveTag: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveTagText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  distanceText: { fontSize: 12, fontWeight: '600', color: '#2563eb' },
  previewTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  previewArtist: { fontSize: 14, color: '#374151', marginTop: 2 },
  previewMeta: { fontSize: 12, color: '#6b7280', marginTop: 4, marginBottom: 12 },
  previewActions: { flexDirection: 'row', gap: 8 },
  detailBtn: {
    flex: 1,
    backgroundColor: '#111827',
    paddingVertical: 11,
    borderRadius: 9,
    alignItems: 'center',
  },
  detailBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  profileBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 11,
    borderRadius: 9,
    alignItems: 'center',
  },
  profileBtnText: { color: '#111827', fontSize: 13, fontWeight: '600' },
});
