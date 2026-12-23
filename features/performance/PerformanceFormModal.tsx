import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { LocationPoint, Performance, UpdatePerformanceInput } from '@/api/types';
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
import { DateTimeField } from './DateTimeField';
import { LocationPickerModal } from './LocationPickerModal';

interface Props {
  visible: boolean;
  editingPerformance?: Performance | null;
  onClose: () => void;
}

function defaultTimes() {
  const start = new Date(Date.now() + 90 * 60_000); // +1.5h from now
  start.setSeconds(0, 0);
  const end = new Date(start.getTime() + 60 * 60_000); // +1h duration
  return { start, end };
}

export function PerformanceFormModal({ visible, editingPerformance, onClose }: Props) {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState<Date>(() => defaultTimes().start);
  const [endsAt, setEndsAt] = useState<Date>(() => defaultTimes().end);
  const [location, setLocation] = useState<LocationPoint | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (editingPerformance) {
      setTitle(editingPerformance.title);
      setDescription(editingPerformance.description);
      setStartsAt(new Date(editingPerformance.startsAt));
      setEndsAt(new Date(editingPerformance.endsAt));
      setLocation(editingPerformance.location);
    } else {
      const { start, end } = defaultTimes();
      setTitle('');
      setDescription('');
      setStartsAt(start);
      setEndsAt(end);
      setLocation(null);
    }
  }, [visible, editingPerformance]);

  const createMutation = useMutation({
    mutationFn: baulApi.createPerformance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-performances'] });
      Alert.alert('Scheduled', 'Your performance plan has been published.');
      onClose();
    },
    onError: (err) => Alert.alert('Could Not Schedule', getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePerformanceInput }) =>
      baulApi.updatePerformance(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-performances'] });
      Alert.alert('Updated', 'Your performance plan has been updated.');
      onClose();
    },
    onError: (err) => Alert.alert('Update Failed', getErrorMessage(err)),
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert('Validation Error', 'Performance title is required.');
      return;
    }
    if (!location) {
      Alert.alert('Validation Error', 'Please choose a location on the map or via GPS.');
      return;
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      Alert.alert('Validation Error', 'End time must be after start time.');
      return;
    }

    const cleanLocation: LocationPoint = {
      latitude: location.latitude,
      longitude: location.longitude,
      ...(location.label?.trim() ? { label: location.label.trim() } : {}),
    };

    if (editingPerformance) {
      updateMutation.mutate({
        id: editingPerformance.id,
        input: {
          title: trimmedTitle,
          description: description.trim(),
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          location: cleanLocation,
        },
      });
    } else {
      createMutation.mutate({
        title: trimmedTitle,
        description: description.trim(),
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        location: cleanLocation,
      });
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {editingPerformance ? 'Edit Planned Performance' : 'Schedule Performance'}
          </Text>
          <Pressable onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Evening Acoustic Jazz"
            value={title}
            onChangeText={setTitle}
            maxLength={120}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Details about the set, instruments, or meeting point..."
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={2000}
          />

          <DateTimeField label="Start Time *" value={startsAt} onChange={setStartsAt} />
          <DateTimeField label="End Time *" value={endsAt} onChange={setEndsAt} />

          <Text style={styles.label}>Location *</Text>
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
              <Text style={styles.locationPlaceholder}>Tap to choose on map or use GPS</Text>
            )}
          </Pressable>

          <Pressable
            style={[styles.submitButton, isSubmitting && styles.disabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.submitText}>
              {isSubmitting
                ? 'Saving...'
                : editingPerformance
                  ? 'Save Changes'
                  : 'Publish Plan'}
            </Text>
          </Pressable>
        </ScrollView>

        <LocationPickerModal
          visible={pickerOpen}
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
  multiline: { minHeight: 80, textAlignVertical: 'top' },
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
  submitButton: {
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabled: { opacity: 0.6 },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
