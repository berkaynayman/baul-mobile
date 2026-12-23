import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { Performance } from '@/api/types';
import { ActiveSessionCard } from '@/features/liveSession/ActiveSessionCard';
import { SpontaneousSessionModal } from '@/features/liveSession/SpontaneousSessionModal';
import { formatDateTime } from '@/features/performance/DateTimeField';
import { PerformanceFormModal } from '@/features/performance/PerformanceFormModal';
import { useAuth } from '@/providers/AuthProvider';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  planned: { bg: '#dbeafe', text: '#1d4ed8' },
  active: { bg: '#dcfce7', text: '#15803d' },
  ended: { bg: '#e5e7eb', text: '#374151' },
  expired: { bg: '#f3f4f6', text: '#6b7280' },
  cancelled: { bg: '#fee2e2', text: '#b91c1c' },
  hidden: { bg: '#fef3c7', text: '#92400e' },
};

export default function ScheduleTabScreen() {
  const { session, account, isInitializing } = useAuth();
  const qc = useQueryClient();

  const [formVisible, setFormVisible] = useState(false);
  const [editingPerf, setEditingPerf] = useState<Performance | null>(null);
  const [spontaneousVisible, setSpontaneousVisible] = useState(false);
  const [cancellingPerf, setCancellingPerf] = useState<Performance | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const isMusician = Boolean(account?.musicianProfileId);

  const liveSessionQuery = useQuery({
    queryKey: ['my-live-session'],
    queryFn: baulApi.getMyLiveSession,
    enabled: Boolean(session && isMusician),
  });

  const performancesQuery = useQuery({
    queryKey: ['my-performances'],
    queryFn: () => baulApi.getMyPerformances({ limit: 50 }),
    enabled: Boolean(session && isMusician),
  });

  const startPlannedMutation = useMutation({
    mutationFn: (perfId: string) => {
      const idempotencyKey = `start-${perfId}-${Date.now()}`;
      return baulApi.startPlannedPerformance(perfId, {}, idempotencyKey);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-live-session'] });
      qc.invalidateQueries({ queryKey: ['my-performances'] });
      qc.invalidateQueries({ queryKey: ['nearby-sessions'] });
      Alert.alert('Performance Started', 'Your planned performance is now live on the map.');
    },
    onError: (err) => Alert.alert('Could Not Start', getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      baulApi.cancelPerformance(id, reason ? { reason } : {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-performances'] });
      setCancellingPerf(null);
      setCancelReason('');
      Alert.alert('Cancelled', 'The planned performance has been cancelled.');
    },
    onError: (err) => Alert.alert('Cancellation Failed', getErrorMessage(err)),
  });

  if (isInitializing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>Musician Studio</Text>
        <Text style={styles.emptyDesc}>
          Sign in to schedule street performances and manage live sessions.
        </Text>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  if (!isMusician) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>Musician Profile Required</Text>
        <Text style={styles.emptyDesc}>
          Create your musician profile in the Profile tab to schedule performances or go live.
        </Text>
        <Link href="/(tabs)/profile" asChild>
          <Pressable style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Go to Profile</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const activeSession = liveSessionQuery.data ?? null;
  const items = performancesQuery.data?.items ?? [];
  const refreshing = liveSessionQuery.isRefetching || performancesQuery.isRefetching;

  const handleRefresh = () => {
    liveSessionQuery.refetch();
    performancesQuery.refetch();
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <View>
            {activeSession ? (
              <ActiveSessionCard session={activeSession} />
            ) : (
              <View style={styles.topActions}>
                <Pressable
                  style={styles.goLiveBtn}
                  onPress={() => setSpontaneousVisible(true)}
                >
                  <Text style={styles.goLiveBtnText}>Go Live Now</Text>
                </Pressable>
                <Pressable
                  style={styles.scheduleBtn}
                  onPress={() => {
                    setEditingPerf(null);
                    setFormVisible(true);
                  }}
                >
                  <Text style={styles.scheduleBtnText}>+ Schedule Plan</Text>
                </Pressable>
              </View>
            )}

            {activeSession && (
              <Pressable
                style={[styles.scheduleBtn, { marginBottom: 16 }]}
                onPress={() => {
                  setEditingPerf(null);
                  setFormVisible(true);
                }}
              >
                <Text style={styles.scheduleBtnText}>+ Schedule Future Plan</Text>
              </Pressable>
            )}

            <Text style={styles.sectionHeader}>My Performance Plans</Text>
          </View>
        }
        ListEmptyComponent={
          performancesQuery.isLoading ? (
            <ActivityIndicator style={{ marginTop: 24 }} />
          ) : (
            <Text style={styles.emptyListText}>
              No planned performances yet. Tap &quot;+ Schedule Plan&quot; to publish one.
            </Text>
          )
        }
        renderItem={({ item }) => {
          const badge = STATUS_COLORS[item.status] ?? STATUS_COLORS.ended;
          const isPlanned = item.status === 'planned';

          return (
            <View style={styles.planCard}>
              <View style={styles.planHeader}>
                <Text style={styles.planTitle}>{item.title}</Text>
                <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.statusText, { color: badge.text }]}>
                    {item.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={styles.planMeta}>
                {formatDateTime(item.startsAt)} — {formatDateTime(item.endsAt)}
              </Text>
              <Text style={styles.planMeta}>
                {item.location.label ? `${item.location.label} • ` : ''}
                {item.location.latitude.toFixed(4)}, {item.location.longitude.toFixed(4)}
              </Text>

              {item.cancellationReason ? (
                <Text style={styles.cancelNote}>Reason: {item.cancellationReason}</Text>
              ) : null}

              {isPlanned && (
                <View style={styles.planActions}>
                  <Pressable
                    style={[
                      styles.startBtn,
                      (Boolean(activeSession) || startPlannedMutation.isPending) && styles.disabled,
                    ]}
                    disabled={Boolean(activeSession) || startPlannedMutation.isPending}
                    onPress={() =>
                      Alert.alert(
                        'Start Planned Performance?',
                        'This confirms the session is live and notifies your followers.',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Start Live',
                            onPress: () => startPlannedMutation.mutate(item.id),
                          },
                        ]
                      )
                    }
                  >
                    <Text style={styles.startBtnText}>Start Live</Text>
                  </Pressable>

                  <Pressable
                    style={styles.outlineBtn}
                    onPress={() => {
                      setEditingPerf(item);
                      setFormVisible(true);
                    }}
                  >
                    <Text style={styles.outlineBtnText}>Edit</Text>
                  </Pressable>

                  <Pressable
                    style={styles.dangerOutlineBtn}
                    onPress={() => {
                      setCancellingPerf(item);
                      setCancelReason('');
                    }}
                  >
                    <Text style={styles.dangerOutlineText}>Cancel</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />

      <PerformanceFormModal
        visible={formVisible}
        editingPerformance={editingPerf}
        onClose={() => setFormVisible(false)}
      />

      <SpontaneousSessionModal
        visible={spontaneousVisible}
        onClose={() => setSpontaneousVisible(false)}
      />

      {/* Cross-platform Cancel Reason Modal */}
      <Modal
        visible={Boolean(cancellingPerf)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancellingPerf(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Performance?</Text>
            <Text style={styles.modalSub}>
              Interested listeners will be notified about this cancellation.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Optional reason (e.g. Heavy rain)"
              value={cancelReason}
              onChangeText={setCancelReason}
              maxLength={500}
            />
            <View style={styles.modalButtons}>
              <Pressable
                style={styles.outlineBtn}
                onPress={() => setCancellingPerf(null)}
              >
                <Text style={styles.outlineBtnText}>Back</Text>
              </Pressable>
              <Pressable
                style={[styles.dangerBtn, cancelMutation.isPending && styles.disabled]}
                disabled={cancelMutation.isPending}
                onPress={() => {
                  if (!cancellingPerf) return;
                  const trimmed = cancelReason.trim();
                  cancelMutation.mutate({
                    id: cancellingPerf.id,
                    reason: trimmed || undefined,
                  });
                }}
              >
                <Text style={styles.dangerBtnText}>
                  {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#fff' },
  listContent: { padding: 16, paddingBottom: 32 },
  emptyTitle: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: '#4b5563', textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  primaryBtn: {
    backgroundColor: '#111827',
    paddingVertical: 13,
    paddingHorizontal: 28,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  topActions: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  goLiveBtn: {
    flex: 1,
    backgroundColor: '#dc2626',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  goLiveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  scheduleBtn: {
    flex: 1,
    backgroundColor: '#111827',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  scheduleBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  sectionHeader: { fontSize: 17, fontWeight: '700', marginBottom: 12, color: '#111827' },
  emptyListText: { color: '#6b7280', fontSize: 14, textAlign: 'center', marginTop: 24 },
  planCard: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  planTitle: { fontSize: 16, fontWeight: '700', color: '#111827', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '700' },
  planMeta: { fontSize: 13, color: '#4b5563', marginBottom: 2 },
  cancelNote: { fontSize: 12, color: '#b91c1c', marginTop: 4, fontStyle: 'italic' },
  planActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  startBtn: {
    flex: 1.2,
    backgroundColor: '#15803d',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  startBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  outlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  outlineBtnText: { color: '#111827', fontWeight: '600', fontSize: 13 },
  dangerOutlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#fca5a5',
    backgroundColor: '#fff',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  dangerOutlineText: { color: '#b91c1c', fontWeight: '600', fontSize: 13 },
  disabled: { opacity: 0.45 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#4b5563', marginBottom: 12 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 14,
  },
  modalButtons: { flexDirection: 'row', gap: 10 },
  dangerBtn: {
    flex: 1,
    backgroundColor: '#dc2626',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  dangerBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
