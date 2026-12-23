import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { LocationPoint } from '@/api/types';
import { DateTimeField } from '@/features/performance/DateTimeField';
import { LocationPickerModal } from '@/features/performance/LocationPickerModal';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
      Alert,
      Modal,
      Pressable,
      SafeAreaView,
      ScrollView,
      StyleSheet,
      Text,
      TextInput,
      View,
} from 'react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function SpontaneousSessionModal({ visible, onClose }: Props) {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [endsAt, setEndsAt] = useState<Date>(() => new Date(Date.now() + 60 * 60_000));
  const [location, setLocation] = useState<LocationPoint | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle('');
      const end = new Date(Date.now() + 60 * 60_000);
      end.setSeconds(0, 0);
      setEndsAt(end);
      setLocation(null);
    }
  }, [visible]);

  const mutation = useMutation({
    mutationFn: (payload: { title: string; location: LocationPoint; endsAt: string }) => {
      const idempotencyKey = `spontaneous-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      return baulApi.startSpontaneousSession(payload, idempotencyKey);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-live-session'] });
      qc.invalidateQueries({ queryKey: ['nearby-sessions'] });
      Alert.alert('You Are Live', 'Your spontaneous session is now visible on the live map.');
      onClose();
    },
    onError: (err) => Alert.alert('Could Not Go Live', getErrorMessage(err)),
  });

  const handleStart = () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter a session title.');
      return;
    }
    if (!location) {
      Alert.alert('Validation Error', 'Please select your current performance location.');
      return;
    }
    if (endsAt.getTime() <= Date.now()) {
      Alert.alert('Validation Error', 'End time must be in the future.');
      return;
    }

    mutation.mutate({
      title: title.trim(),
      location,
      endsAt: endsAt.toISOString(),
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Go Live Now (Spontaneous)</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.info}>
            A spontaneous session appears on the live map immediately and ends automatically at the
            selected end time unless you stop or extend it.
          </Text>

          <Text style={styles.label}>Session Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Acoustic Guitar at Stary Rynek"
            value={title}
            onChangeText={setTitle}
            maxLength={120}
          />

          <DateTimeField label="Session End Time *" value={endsAt} onChange={setEndsAt} />

          <Text style={styles.label}>Live Location *</Text>
          <Pressable style={styles.locationBox} onPress={() => setPickerOpen(true)}>
            {location ? (
              <View>
                <Text style={styles.locationTitle}>
                  {location.label || 'Selected Map Coordinates'}
                </Text>
                <Text style={styles.locationCoords}>
                  {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                </Text>
              </View>
            ) : (
              <Text style={styles.locationPlaceholder}>Tap to pick location or use GPS</Text>
            )}
          </Pressable>

          <Pressable
            style={[styles.liveButton, mutation.isPending && styles.disabled]}
            onPress={handleStart}
            disabled={mutation.isPending}
          >
            <Text style={styles.liveButtonText}>
              {mutation.isPending ? 'Starting...' : 'Start Live Session'}
            </Text>
          </Pressable>
        </ScrollView>

        <LocationPickerModal
          visible={pickerOpen}
          title="Select Live Location"
          initialLocation={location}
          onClose={() => setPickerOpen(false)}
          onConfirm={(picked) => {
            setLocation(picked);
            setPickerOpen(false);
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  cancelText: { fontSize: 15, color: '#dc2626', fontWeight: '600' },
  content: { padding: 16 },
  info: { fontSize: 13, color: '#4b5563', marginBottom: 16, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 14,
  },
  locationBox: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    padding: 14,
    backgroundColor: '#f9fafb',
    marginBottom: 20,
  },
  locationTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  locationCoords: { fontSize: 12, color: '#6b7280', marginTop: 2, fontFamily: 'monospace' },
  locationPlaceholder: { fontSize: 14, color: '#2563eb', fontWeight: '600' },
  liveButton: {
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabled: { opacity: 0.6 },
  liveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
