import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { ReportReason, TargetType } from '@/api/types';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import {
      Alert,
      Modal,
      Pressable,
      StyleSheet,
      Text,
      TextInput,
      View,
} from 'react-native';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'no_performance', label: 'No performance at this location' },
  { value: 'wrong_location', label: 'Wrong map location' },
  { value: 'spam', label: 'Spam or misleading listing' },
  { value: 'other', label: 'Other issue' },
];

interface Props {
  visible: boolean;
  targetType: TargetType;
  targetId: string;
  onClose: () => void;
}

export function ReportModal({ visible, targetType, targetId, onClose }: Props) {
  const [reason, setReason] = useState<ReportReason>('no_performance');
  const [details, setDetails] = useState('');

  const mutation = useMutation({
    mutationFn: baulApi.createReport,
    onSuccess: () => {
      Alert.alert('Report Submitted', 'Thank you. Your report has been recorded for review.');
      setDetails('');
      setReason('no_performance');
      onClose();
    },
    onError: (err) => Alert.alert('Could Not Submit Report', getErrorMessage(err)),
  });

  const handleSubmit = () => {
    const trimmed = details.trim();
    mutation.mutate({
      targetType,
      targetId,
      reason,
      ...(trimmed ? { details: trimmed } : {}),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>
            Report {targetType === 'liveSession' ? 'Live Session' : 'Performance Plan'}
          </Text>
          <Text style={styles.subtitle}>
            Help keep the live map accurate by reporting outdated or misleading entries.
          </Text>

          {REASONS.map((item) => {
            const selected = reason === item.value;
            return (
              <Pressable
                key={item.value}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => setReason(item.value)}
              >
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          <TextInput
            style={styles.input}
            placeholder="Optional details (max 1000 chars)"
            value={details}
            onChangeText={setDetails}
            multiline
            maxLength={1000}
          />

          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.submitBtn, mutation.isPending && styles.disabled]}
              onPress={handleSubmit}
              disabled={mutation.isPending}
            >
              <Text style={styles.submitText}>
                {mutation.isPending ? 'Submitting...' : 'Submit Report'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  title: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#4b5563', marginBottom: 14 },
  option: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  optionSelected: { borderColor: '#111827', backgroundColor: '#f3f4f6' },
  optionText: { fontSize: 14, color: '#374151' },
  optionTextSelected: { color: '#111827', fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    minHeight: 70,
    textAlignVertical: 'top',
    fontSize: 14,
    marginTop: 4,
    marginBottom: 14,
  },
  actions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  submitBtn: {
    flex: 1,
    backgroundColor: '#b91c1c',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  submitText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  disabled: { opacity: 0.6 },
});
