import axios from 'axios';
import { doctorTokenStore } from './doctorTokenStore';

export const DOCTOR_LOGOUT_EVENT = 'hopedox:doctor:logout';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

/**
 * Doctor Portal API Base URL
 * Uses VITE_DOCTOR_API_BASE_URL if configured, otherwise defaults to
 * http://192.168.0.251:3009/api/v1
 */
export const DOCTOR_API_BASE_URL =
  (env.VITE_DOCTOR_API_BASE_URL || 'http://192.168.0.251:3009/api/v1').replace(/\/+$/, '');

export const doctorApiClient = axios.create({
  baseURL: DOCTOR_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30000,
});

/**
 * Request Interceptor: Attach Doctor Bearer token from isolated doctorTokenStore.
 */
doctorApiClient.interceptors.request.use(
  (config) => {
    if (!config._skipAuth) {
      const token = doctorTokenStore.access;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor:
 * - Normalizes NestJS responses { success, message, data, meta }
 * - Handles 401 Unauthorized by clearing only the Doctor session
 * - Maps network and server errors to user-friendly messages
 */
doctorApiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const respData = error.response?.data;

    if (respData) {
      if (Array.isArray(respData.message)) {
        error.message = respData.message.join(', ');
      } else if (respData.message) {
        error.message = respData.message;
      } else if (respData.error) {
        error.message = respData.error;
      }
      error.status = status;
      error.data = respData;
    } else if (error.code === 'ECONNABORTED') {
      error.message = 'Request timed out. Please try again.';
    } else if (!error.response) {
      error.message = 'Unable to connect to the Doctor Portal server. Please check that the backend is running.';
    }

    const isAuthRequest = error.config?.url?.includes('/auth/login');
    if (status === 401 && !isAuthRequest) {
      doctorTokenStore.clear();
      delete doctorApiClient.defaults.headers.common.Authorization;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(DOCTOR_LOGOUT_EVENT));
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Helper to extract payload and pagination meta safely from NestJS response envelopes.
 */
export function unwrapDoctorData(response) {
  if (!response || typeof response !== 'object') return response;
  if ('data' in response) return response.data;
  return response;
}

export function unwrapDoctorPaginated(response) {
  if (!response || typeof response !== 'object') {
    return { items: [], meta: null };
  }
  const raw = 'data' in response ? response.data : response;
  const items = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.records)
        ? raw.records
        : [];
  const meta = response.meta || raw?.meta || {
    pageNumber: raw?.pageNumber || 1,
    pageSize: raw?.pageSize || 10,
    totalCount: raw?.totalCount ?? raw?.total ?? items.length,
    totalPages: raw?.totalPages || 1,
  };
  return { items, meta };
}

export default doctorApiClient;
