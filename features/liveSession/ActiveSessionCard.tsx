import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { LiveSession, LocationPoint } from '@/api/types';
import { formatDateTime } from '@/features/performance/DateTimeField';
import { LocationPickerModal } from '@/features/performance/LocationPickerModal';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  session: LiveSession;
}

export function ActiveSessionCard({ session }: Props) {
  const qc = useQueryClient();
  const [pickerOpen, setPickerOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (input: { location?: LocationPoint; endsAt?: string }) =>
      baulApi.updateLiveSession(session.id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-live-session'] });
      qc.invalidateQueries({ queryKey: ['nearby-sessions'] });
      Alert.alert('Updated', 'Your active session has been updated.');
    },
    onError: (err) => Alert.alert('Update Failed', getErrorMessage(err)),
  });

  const endMutation = useMutation({
    mutationFn: () => baulApi.endLiveSession(session.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-live-session'] });
      qc.invalidateQueries({ queryKey: ['my-performances'] });
      qc.invalidateQueries({ queryKey: ['nearby-sessions'] });
      Alert.alert('Session Ended', 'Your performance is no longer shown on the live map.');
    },
    onError: (err) => Alert.alert('Could Not End Session', getErrorMessage(err)),
  });

  const handleExtend30Min = () => {
    const nextEnd = new Date(new Date(session.endsAt).getTime() + 30 * 60_000);
    updateMutation.mutate({ endsAt: nextEnd.toISOString() });
  };

  const confirmEnd = () => {
    Alert.alert(
      'End Live Session?',
      'Listeners will immediately stop seeing your live marker on the map.',
      [
        { text: 'Keep Playing', style: 'cancel' },
        { text: 'End Session', style: 'destructive', onPress: () => endMutation.mutate() },
      ]
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.badgeRow}>
        <View style={styles.liveBadge}>
          <Text style={styles.liveBadgeText}>LIVE NOW</Text>
        </View>
        <Text style={styles.endsText}>Ends: {formatDateTime(session.endsAt)}</Text>
      </View>

      <Text style={styles.title}>{session.title}</Text>
      <Text style={styles.meta}>
        Location: {session.location.label ? `${session.location.label} • ` : ''}
        {session.location.latitude.toFixed(5)}, {session.location.longitude.toFixed(5)}
      </Text>
      <Text style={styles.meta}>
        Position updated: {formatDateTime(session.locationUpdatedAt)}
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => setPickerOpen(true)}
          disabled={updateMutation.isPending}
        >
          <Text style={styles.secondaryBtnText}>Move Location</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryBtn}
          onPress={handleExtend30Min}
          disabled={updateMutation.isPending}
        >
          <Text style={styles.secondaryBtnText}>+30 min</Text>
        </Pressable>

        <Pressable
          style={styles.endBtn}
          onPress={confirmEnd}
          disabled={endMutation.isPending}
        >
          <Text style={styles.endBtnText}>
            {endMutation.isPending ? 'Ending...' : 'End Session'}
          </Text>
        </Pressable>
      </View>

      <LocationPickerModal
        visible={pickerOpen}
        title="Update Active Session Location"
        initialLocation={session.location}
        onClose={() => setPickerOpen(false)}
        onConfirm={(picked) => {
          setPickerOpen(false);
          updateMutation.mutate({ location: picked });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 18,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  liveBadge: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  endsText: { fontSize: 12, color: '#7f1d1d', fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 4 },
  meta: { fontSize: 12, color: '#4b5563', marginBottom: 2 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: '#111827' },
  endBtn: {
    flex: 1,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  endBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
});
