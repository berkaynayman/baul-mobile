import { apiClient } from './client';
import type {
  AccountMe,
  CancelPerformanceInput,
  CreatePerformanceInput,
  CreateReportInput,
  LiveSession,
  MusicianProfile,
  NearbyLiveSession,
  NearbySessionsInput,
  NotificationItem,
  PaginatedResponse,
  PaginationParams,
  Performance,
  RegisterAndroidPushInput,
  ReportItem,
  StartPlannedPerformanceInput,
  StartSpontaneousSessionInput,
  UpdateLiveSessionInput,
  UpdatePerformanceInput,
  UpsertMusicianProfileInput,
} from './types';

export const baulApi = {
  // Health & Account
  healthz: () => apiClient.get<{ status: 'ok' }>('/healthz').then((r) => r.data),
  getMe: () => apiClient.get<AccountMe>('/v1/me').then((r) => r.data),

  // Musicians
  upsertMusicianProfile: (input: UpsertMusicianProfileInput) =>
    apiClient.put<MusicianProfile>('/v1/me/musician-profile', input).then((r) => r.data),
  getMusician: (id: string) =>
    apiClient.get<MusicianProfile>(`/v1/musicians/${id}`).then((r) => r.data),
  followMusician: (id: string) =>
    apiClient
      .put<{ isFollowing: boolean }>(`/v1/musicians/${id}/follow`, undefined, {
        headers: { 'Content-Type': null },
      })
      .then((r) => r.data),
  unfollowMusician: (id: string) =>
    apiClient.delete<{ isFollowing: boolean }>(`/v1/musicians/${id}/follow`).then((r) => r.data),

  // Performances
  createPerformance: (input: CreatePerformanceInput) =>
    apiClient.post<Performance>('/v1/performances', input).then((r) => r.data),
  getPerformance: (id: string) =>
    apiClient.get<Performance>(`/v1/performances/${id}`).then((r) => r.data),
  updatePerformance: (id: string, input: UpdatePerformanceInput) =>
    apiClient.patch<Performance>(`/v1/performances/${id}`, input).then((r) => r.data),
  cancelPerformance: (id: string, input?: CancelPerformanceInput) =>
    apiClient
      .post<Performance>(`/v1/performances/${id}/cancel`, input ?? {})
      .then((r) => r.data),
  getMyPerformances: (params?: PaginationParams) =>
    apiClient
      .get<PaginatedResponse<Performance>>('/v1/me/performances', { params })
      .then((r) => r.data),
  getMusicianPerformances: (musicianId: string, params?: PaginationParams) =>
    apiClient
      .get<PaginatedResponse<Performance>>(`/v1/musicians/${musicianId}/performances`, { params })
      .then((r) => r.data),
  markInterest: (performanceId: string) =>
  apiClient
    .put<{ isInterested: boolean }>(`/v1/performances/${performanceId}/interest`, undefined, {
      headers: { 'Content-Type': null },
    })
    .then((r) => r.data),
  clearInterest: (performanceId: string) =>
    apiClient
      .delete<{ isInterested: boolean }>(`/v1/performances/${performanceId}/interest`, {
        headers: { 'Content-Type': null },
      })
      .then((r) => r.data),

  // Live Sessions
  startPlannedPerformance: (
    performanceId: string,
    input?: StartPlannedPerformanceInput,
    idempotencyKey?: string
  ) =>
    apiClient
      .post<LiveSession>(`/v1/performances/${performanceId}/start`, input ?? {}, {
        headers: idempotencyKey ? { 'idempotency-key': idempotencyKey } : undefined,
      })
      .then((r) => r.data),
  startSpontaneousSession: (input: StartSpontaneousSessionInput, idempotencyKey?: string) =>
    apiClient
      .post<LiveSession>('/v1/live-sessions', input, {
        headers: idempotencyKey ? { 'idempotency-key': idempotencyKey } : undefined,
      })
      .then((r) => r.data),
  getMyLiveSession: () =>
    apiClient.get<LiveSession | null>('/v1/me/live-session').then((r) => r.data),
  getLiveSession: (id: string) =>
    apiClient.get<LiveSession>(`/v1/live-sessions/${id}`).then((r) => r.data),
  updateLiveSession: (id: string, input: UpdateLiveSessionInput) =>
    apiClient.patch<LiveSession>(`/v1/live-sessions/${id}`, input).then((r) => r.data),
  endLiveSession: (id: string) =>
  apiClient
    .post<LiveSession>(`/v1/live-sessions/${id}/end`, undefined, {
      headers: { 'Content-Type': null },
    })
    .then((r) => r.data),
  getNearbySessions: (input: NearbySessionsInput) =>
    apiClient.post<NearbyLiveSession[]>('/v1/live-sessions/nearby', input).then((r) => r.data),

  // Notifications & Push
  getMyNotifications: (params?: PaginationParams) =>
    apiClient
      .get<PaginatedResponse<NotificationItem>>('/v1/me/notifications', { params })
      .then((r) => r.data),
  getNotification: (id: string) =>
    apiClient.get<NotificationItem>(`/v1/me/notifications/${id}`).then((r) => r.data),
  setNotificationRead: (id: string, read: boolean) =>
    apiClient
      .patch<NotificationItem>(`/v1/me/notifications/${id}`, { read })
      .then((r) => r.data),
  registerAndroidPush: (installationId: string, input: RegisterAndroidPushInput) =>
    apiClient
      .put<{ ok: true }>(`/v1/me/push-subscriptions/${installationId}`, input)
      .then((r) => r.data),
  disableAndroidPush: (installationId: string) =>
    apiClient
      .delete<{ ok: true }>(`/v1/me/push-subscriptions/${installationId}`)
      .then((r) => r.data),

  // Reports
  createReport: (input: CreateReportInput) =>
    apiClient.post<ReportItem>('/v1/reports', input).then((r) => r.data),
};
