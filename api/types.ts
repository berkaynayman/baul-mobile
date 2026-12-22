export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_REQUEST'
  | 'INVALID_TIME_RANGE'
  | 'UNAUTHENTICATED'
  | 'EMAIL_NOT_VERIFIED'
  | 'MUSICIAN_PROFILE_REQUIRED'
  | 'PUBLISHING_SUSPENDED'
  | 'NOT_OWNER'
  | 'RESOURCE_UNAVAILABLE'
  | 'PERFORMANCE_NOT_EDITABLE'
  | 'ACTIVE_SESSION_EXISTS'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'PERFORMANCE_ALREADY_STARTED'
  | 'PERFORMANCE_NOT_STARTABLE'
  | 'SESSION_NOT_EDITABLE'
  | 'CANNOT_FOLLOW_SELF'
  | 'PUSH_INSTALLATION_CONFLICT'
  | 'REPORT_ALREADY_SUBMITTED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'DATABASE_UNAVAILABLE'
  | 'AUTH_UNAVAILABLE';

export interface ApiErrorBody {
  code: ApiErrorCode | string;
  message: string;
  requestId: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}

export interface PaginationParams {
  cursor?: string;
  limit?: number;
}

export interface AccountMe {
  id: string;
  email: string | null;
  emailVerified: boolean;
  musicianProfileId?: string;
}

export interface MusicianSummary {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface MusicianProfile {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  bio: string;
  genres: string[];
  activeSessionId?: string;
  isFollowing?: boolean;
}

export interface UpsertMusicianProfileInput {
  displayName: string;
  bio: string;
  genres: string[];
  avatarUrl?: string | null;
}

export interface LocationPoint {
  latitude: number;
  longitude: number;
  label?: string;
}

export type PerformanceStatus =
  | 'planned'
  | 'active'
  | 'ended'
  | 'expired'
  | 'cancelled'
  | 'hidden';

export interface Performance {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: LocationPoint;
  musician: MusicianSummary;
  status: PerformanceStatus;
  liveSessionId?: string;
  isInterested?: boolean;
  cancellationReason?: string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePerformanceInput {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: LocationPoint;
}

export type UpdatePerformanceInput = Partial<CreatePerformanceInput>;

export interface CancelPerformanceInput {
  reason?: string;
}

export type LiveSessionStatus = 'active' | 'ended' | 'expired' | 'hidden';

export interface LiveSession {
  id: string;
  title: string;
  musician: MusicianSummary;
  location: LocationPoint;
  endsAt: string;
  locationUpdatedAt: string;
  performanceId?: string;
  startedAt: string;
  endedAt?: string;
  status: LiveSessionStatus;
}

export interface NearbyLiveSession {
  id: string;
  title: string;
  musician: MusicianSummary;
  location: LocationPoint;
  endsAt: string;
  locationUpdatedAt: string;
  distanceMeters: number;
}

export interface StartPlannedPerformanceInput {
  location?: LocationPoint;
}

export interface StartSpontaneousSessionInput {
  title: string;
  location: LocationPoint;
  endsAt: string;
}

export interface UpdateLiveSessionInput {
  location?: LocationPoint;
  endsAt?: string;
}

export interface NearbySessionsInput {
  latitude: number;
  longitude: number;
  limit?: number;
}

export type NotificationType =
  | 'plan_created'
  | 'plan_reminder'
  | 'plan_changed'
  | 'plan_cancelled'
  | 'session_started';

export type TargetType = 'performance' | 'liveSession';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  targetType: TargetType;
  targetId: string;
  createdAt: string;
  readAt: string | null;
}

export interface RegisterAndroidPushInput {
  channel: 'expo';
  platform: 'android';
  expoPushToken: string;
}

export type ReportReason = 'no_performance' | 'wrong_location' | 'spam' | 'other';

export interface CreateReportInput {
  targetType: TargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
}

export interface ReportItem {
  id: string;
  targetType: TargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
  createdAt: string;
  resolution?: 'dismiss' | 'hide_target';
  resolvedAt?: string;
}
