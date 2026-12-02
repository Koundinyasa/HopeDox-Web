import doctorApiClient, { unwrapDoctorData } from './doctorApi';
import { doctorTokenStore } from './doctorTokenStore';

/**
 * Known doctor account identifiers for automatic role routing on /login.
 * Additional doctor emails can be configured via VITE_DOCTOR_EMAILS (comma-separated).
 */
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const EXTRA_DOCTOR_EMAILS = String(env.VITE_DOCTOR_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const KNOWN_DOCTOR_EMAILS = new Set([
  'hopedox.doctor.test@example.com',
  'doctor@hopedox.com',
  ...EXTRA_DOCTOR_EMAILS,
]);

export function isDoctorEmail(identifier = '') {
  const clean = String(identifier).trim().toLowerCase();
  return KNOWN_DOCTOR_EMAILS.has(clean);
}

/**
 * Doctor Portal Authentication Service
 * Endpoint: POST /auth/login
 */
export const doctorAuthService = {
  /**
   * Authenticate doctor using POST /auth/login
   * Body: { identifier, password, deviceName: "Doctor Portal Web" }
   */
  login: async ({ identifier, password, deviceName = 'Doctor Portal Web' }) => {
    const response = await doctorApiClient.post(
      '/auth/login',
      {
        identifier: String(identifier).trim(),
        password: String(password),
        deviceName: deviceName || 'Doctor Portal Web',
      },
      { _skipAuth: true }
    );

    const data = unwrapDoctorData(response);
    const sessionToken = data?.sessionToken || data?.accessToken || data?.token;
    const refreshToken = data?.refreshToken;

    if (!sessionToken) {
      throw new Error('Authentication succeeded but no session token was returned.');
    }

    doctorTokenStore.set({
      sessionToken,
      refreshToken,
    });
    doctorApiClient.defaults.headers.common.Authorization = `Bearer ${sessionToken}`;

    return {
      sessionToken,
      refreshToken,
      tokenType: data?.tokenType || 'Bearer',
      expiresInMinutes: data?.expiresInMinutes,
      user: data?.user || null,
      raw: response,
    };
  },

  /**
   * Clears Doctor Portal session locally.
   */
  logout: async () => {
    try {
      await doctorApiClient.post('/auth/logout', {}).catch(() => null);
    } finally {
      doctorTokenStore.clear();
      delete doctorApiClient.defaults.headers.common.Authorization;
    }
  },
};

export default doctorAuthService;
