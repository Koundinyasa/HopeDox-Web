import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import { tokenStore } from '../api/tokenStore';

export const LOGOUT_EVENT = 'hopedox:logout';

// Determine initial base URL: API_BASE_URL (defaults to same-origin /api/v1 to avoid preflight OPTIONS)
export const BASE_URL = API_BASE_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30000,
});

// Refresh token concurrency queue state
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

/** Request Interceptor: Attach Bearer token */
apiClient.interceptors.request.use(
  (config) => {
    if (!config._skipAuth) {
      const token = tokenStore.access;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/** Response Interceptor: Unwrap data & Auto-refresh 401 */
apiClient.interceptors.response.use(
  (response) => {
    // If response matches { success: boolean, message: string, data: any, meta: object }
    // unwrapping response.data.data per specification
    if (
      response.data &&
      typeof response.data === 'object' &&
      'data' in response.data &&
      ('success' in response.data || 'meta' in response.data)
    ) {
      return response.data.data !== undefined ? response.data.data : response.data;
    }
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // Normalize error message from NestJS / Backend
    if (error.response?.data) {
      const respData = error.response.data;
      if (Array.isArray(respData.message)) {
        error.message = respData.message.join(', ');
      } else if (respData.message) {
        error.message = respData.message;
      } else if (respData.error) {
        error.message = respData.error;
      }
      error.status = error.response.status;
      error.data = respData;
    }

    // 401 Unauthorized handling
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const isAuthEndpoint =
        originalRequest.url?.includes('/auth/refresh') ||
        originalRequest.url?.includes('/auth/login') ||
        originalRequest._skipAuthRefresh;

      if (isAuthEndpoint) {
        tokenStore.clear();
        window.dispatchEvent(new Event(LOGOUT_EVENT));
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue pending request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = tokenStore.refresh;
      if (!refreshToken) {
        isRefreshing = false;
        tokenStore.clear();
        window.dispatchEvent(new Event(LOGOUT_EVENT));
        return Promise.reject(error);
      }

      try {
        // Direct call to refresh endpoint bypassing interceptors to avoid loops
        const refreshResponse = await axios.post(
          `${BASE_URL}/auth/refresh`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const resBody = refreshResponse.data?.data || refreshResponse.data;
        const newAccessToken =
          resBody?.sessionToken ||
          resBody?.accessToken ||
          resBody?.token ||
          resBody?.tokens?.sessionToken ||
          resBody?.tokens?.accessToken ||
          resBody?.tokens?.token;

        const newRefreshToken =
          resBody?.refreshToken ||
          resBody?.tokens?.refreshToken ||
          refreshToken;

        if (!newAccessToken) {
          throw new Error('Refresh response missing access token');
        }

        tokenStore.set({
          accessToken: newAccessToken,
          sessionToken: newAccessToken,
          refreshToken: newRefreshToken,
        });

        apiClient.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        tokenStore.clear();
        window.dispatchEvent(new Event(LOGOUT_EVENT));
        if (
          typeof window !== 'undefined' &&
          window.location.pathname !== '/login' &&
          window.location.pathname !== '/register'
        ) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const http = {
  get: (url, config) => apiClient.get(url, config),
  post: (url, data, config) => apiClient.post(url, data, config),
  put: (url, data, config) => apiClient.put(url, data, config),
  patch: (url, data, config) => apiClient.patch(url, data, config),
  delete: (url, config) => apiClient.delete(url, config),
};

export default apiClient;
