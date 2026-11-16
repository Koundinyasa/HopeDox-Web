const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

// In browser / dev, use relative '/api/v1' to proxy through Vite dev server
// This eliminates all cross-origin CORS preflight (OPTIONS) requests in the browser.
export const API_BASE_URL = env.VITE_API_BASE_URL || '/api/v1';
export const USE_MOCK = String(env.VITE_USE_MOCK ?? 'false') === 'true';
export const GOOGLE_CLIENT_ID = env.VITE_GOOGLE_CLIENT_ID || '';
export const APPLE_CLIENT_ID = env.VITE_APPLE_CLIENT_ID || '';
export const APPLE_REDIRECT_URI = env.VITE_APPLE_REDIRECT_URI || '';

/** Upload rules — keep in sync with the mobile app / backend. */
export const UPLOAD_RULES = {
  maxSizeMB: 50,
  accept: '.pdf,.jpg,.jpeg,.png,.dcm,application/pdf,image/jpeg,image/png,application/dicom',
  extensions: ['pdf', 'jpg', 'jpeg', 'png', 'dcm'],
};
