import { apiClient, http, LOGOUT_EVENT, BASE_URL } from '../services/api';
import { tokenStore } from './tokenStore';

export { apiClient, http, LOGOUT_EVENT, BASE_URL };

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/** Unified request handler powered by the central Axios client */
export async function request(path, { method = 'GET', body, params, headers = {}, auth = true, signal } = {}) {
  try {
    const config = {
      method: method.toLowerCase(),
      url: path,
      params,
      headers,
      signal,
      _skipAuth: !auth,
    };
    if (body !== undefined) {
      config.data = body;
    }
    const response = await apiClient(config);
    return response;
  } catch (err) {
    throw new ApiError(err.message || 'Request failed', err.status || err.response?.status || 0, err.data || err.response?.data);
  }
}

/** Multipart upload with progress */
export function uploadWithProgress(path, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fullUrl = /^https?:\/\//.test(path) ? path : `${BASE_URL}${path}`;
    xhr.open('POST', fullUrl);
    if (tokenStore.access) xhr.setRequestHeader('Authorization', `Bearer ${tokenStore.access}`);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try { data = JSON.parse(xhr.responseText); } catch { data = xhr.responseText; }
      if (xhr.status >= 200 && xhr.status < 300) {
        const unwrapped = data && typeof data === 'object' && 'data' in data ? data.data : data;
        resolve(unwrapped);
      } else {
        const msg = (data && (data.message || data.error)) || xhr.statusText || 'Upload failed';
        reject(new ApiError(Array.isArray(msg) ? msg.join(', ') : msg, xhr.status, data));
      }
    };
    xhr.onerror = () => reject(new ApiError('Network error during upload', 0));
    xhr.send(formData);
  });
}
