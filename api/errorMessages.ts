import { BaulApiError } from './client';

const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Please check the entered fields and try again.',
  INVALID_REQUEST: 'The request could not be processed.',
  INVALID_TIME_RANGE: 'End time must be after the start time.',
  UNAUTHENTICATED: 'Please sign in to continue.',
  EMAIL_NOT_VERIFIED: 'Please verify your email address before publishing.',
  MUSICIAN_PROFILE_REQUIRED: 'Create a musician profile first to publish performances.',
  PUBLISHING_SUSPENDED: 'Publishing is currently suspended for this account.',
  NOT_OWNER: 'You do not have permission to modify this item.',
  RESOURCE_UNAVAILABLE: 'This resource is no longer available.',
  ACTIVE_SESSION_EXISTS: 'You already have an active live session.',
  CANNOT_FOLLOW_SELF: 'You cannot follow your own musician profile.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  NETWORK_ERROR: 'Unable to connect to the server. Check your internet connection.',
  REPORT_ALREADY_SUBMITTED: 'You have already submitted a report for this item.',
};

export function getErrorMessage(error: unknown): string {
  if (error instanceof BaulApiError) {
    return ERROR_MESSAGES[error.code] ?? error.message ?? 'Something went wrong.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred.';
}
