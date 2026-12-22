import axios, { AxiosError } from 'axios';
import { supabase } from '@/lib/supabase';
import type { ApiErrorBody } from './types';

export class BaulApiError extends Error {
  status: number;
  code: string;
  requestId?: string;

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message);
    this.name = 'BaulApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    if (error.response?.data?.code) {
      const { code, message, requestId } = error.response.data;
      throw new BaulApiError(error.response.status, code, message, requestId);
    }

      throw new BaulApiError(
            error.response?.status ?? 0,
            'NETWORK_ERROR',
            error.message || 'Unable to reach the server'
      );
  }
);
