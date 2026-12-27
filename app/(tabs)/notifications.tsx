import { baulApi } from '@/api/baulApi';
import { getErrorMessage } from '@/api/errorMessages';
import type { NotificationItem, NotificationType } from '@/api/types';
import { formatDateTime } from '@/features/performance/DateTimeField';
import { useAuth } from '@/providers/AuthProvider';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const TYPE_META: Record<NotificationType, { label: string; bg: string; text: string }> = {
  plan_created: { label: 'NEW PLAN', bg: '#dbeafe', text: '#1d4ed8' },
  plan_reminder: { label: '1H REMINDER', bg: '#fef3c7', text: '#92400e' },
  plan_changed: { label: 'UPDATED', bg: '#e0e7ff', text: '#3730a3' },
  plan_cancelled: { label: 'CANCELLED', bg: '#fee2e2', text: '#b91c1c' },
  session_started: { label: 'LIVE STARTED', bg: '#dcfce7', text: '#15803d' },
};

export default function NotificationsTabScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { session, isInitializing, pushStatus, syncAndroidPush } = useAuth();

  const notificationsQuery = useInfiniteQuery({
    queryKey: ['my-notifications'],
    queryFn: ({ pageParam }) =>
      baulApi.getMyNotifications({ cursor: pageParam, limit: 25 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(session),
  });

  const readMutation = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      baulApi.setNotificationRead(id, read),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications'] });
    },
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
        <Text style={styles.emptyTitle}>Notifications</Text>
        <Text style={styles.emptyDesc}>
          Sign in to receive alerts when followed musicians schedule or start live sessions.
        </Text>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const items = notificationsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.readAt) {
      readMutation.mutate({ id: item.id, read: true });
    }

    if (item.targetType === 'liveSession') {
      router.push({ pathname: '/session/[id]', params: { id: item.targetId } });
    } else {
      router.push({ pathname: '/performance/[id]', params: { id: item.targetId } });
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={notificationsQuery.isRefetching}
            onRefresh={() => notificationsQuery.refetch()}
          />
        }
        ListHeaderComponent={
          <View style={styles.pushBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pushTitle}>
                {Platform.OS === 'android'
                  ? 'Android Push Delivery'
                  : 'In-App Notification History'}
              </Text>
              <Text style={styles.pushSubtitle}>
                {pushStatus?.status === 'registered'
                  ? 'Registered for Android Expo push notifications.'
                  : pushStatus?.reason ??
                    (Platform.OS === 'android'
                      ? 'Checking Android push registration...'
                      : 'Native iOS push requires a paid Apple Developer account; view alerts here.')}
              </Text>
            </View>

            {Platform.OS === 'android' && pushStatus?.status !== 'registered' && (
              <Pressable style={styles.retryPushBtn} onPress={syncAndroidPush}>
                <Text style={styles.retryPushText}>Retry</Text>
              </Pressable>
            )}
          </View>
        }
        ListEmptyComponent={
          notificationsQuery.isLoading ? (
            <ActivityIndicator style={{ marginTop: 24 }} />
          ) : notificationsQuery.isError ? (
            <Text style={styles.errorText}>{getErrorMessage(notificationsQuery.error)}</Text>
          ) : (
            <Text style={styles.emptyListText}>
              No notifications yet. Follow musicians or mark interest in upcoming sets to get
              updates here.
            </Text>
          )
        }
        ListFooterComponent={
          notificationsQuery.hasNextPage ? (
            <Pressable
              style={styles.loadMoreBtn}
              onPress={() => notificationsQuery.fetchNextPage()}
              disabled={notificationsQuery.isFetchingNextPage}
            >
              <Text style={styles.loadMoreText}>
                {notificationsQuery.isFetchingNextPage ? 'Loading...' : 'Load Older Alerts'}
              </Text>
            </Pressable>
          ) : null
        }
        renderItem={({ item }) => {
          const meta = TYPE_META[item.type] ?? TYPE_META.plan_created;
          const isUnread = item.readAt === null;

          return (
            <Pressable
              style={[styles.card, isUnread && styles.cardUnread]}
              onPress={() => handleOpenNotification(item)}
            >
              <View style={styles.cardTop}>
                <View style={[styles.typeBadge, { backgroundColor: meta.bg }]}>
                  <Text style={[styles.typeBadgeText, { color: meta.text }]}>{meta.label}</Text>
                </View>
                <View style={styles.timeWrap}>
                  {isUnread && <View style={styles.unreadDot} />}
                  <Text style={styles.timeText}>{formatDateTime(item.createdAt)}</Text>
                </View>
              </View>

              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.openHint}>
                Tap to view current {item.targetType === 'liveSession' ? 'session' : 'plan'} status
                →
              </Text>
            </Pressable>
          );
        }}
      />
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
  pushBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  pushTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
  pushSubtitle: { fontSize: 12, color: '#4b5563', marginTop: 2 },
  retryPushBtn: {
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  retryPushText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  errorText: { color: '#b91c1c', textAlign: 'center', marginTop: 20 },
  emptyListText: { color: '#6b7280', textAlign: 'center', marginTop: 28, lineHeight: 20 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  cardUnread: {
    backgroundColor: '#f8fafc',
    borderColor: '#93c5fd',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  typeBadgeText: { fontSize: 10, fontWeight: '800' },
  timeWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2563eb' },
  timeText: { fontSize: 11, color: '#6b7280' },
  title: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 3 },
  body: { fontSize: 13, color: '#374151', lineHeight: 19 },
  openHint: { fontSize: 12, color: '#2563eb', fontWeight: '600', marginTop: 8 },
  loadMoreBtn: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 6,
  },
  loadMoreText: { fontSize: 13, fontWeight: '600', color: '#111827' },
});
