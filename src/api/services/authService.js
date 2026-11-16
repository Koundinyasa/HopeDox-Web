import { authService as service } from '../../services/authService';
import { endpoints } from '../endpoints';
import { USE_MOCK } from '../config';
import { mockApi } from '../mock/mockApi';
import { apiClient } from '../../services/api';

export const authService = {
  login: (identifier, password, deviceName) => {
    if (USE_MOCK) return mockApi.login({ email: identifier, password });
    const payload = typeof identifier === 'object'
      ? identifier
      : { identifier, password, deviceName: deviceName || 'Web Browser' };
    return service.login(payload);
  },

  register: (payload) =>
    USE_MOCK ? mockApi.register(payload) : service.register(payload),

  verifyRegistration: (payload) =>
    service.verifyRegistration(payload),

  resendVerification: (payload) =>
    service.resendVerification(payload),

  loginWithGoogle: (idToken) =>
    USE_MOCK
      ? mockApi.social('google')
      : apiClient.post(endpoints.auth.google, { idToken }, { _skipAuth: true }),

  loginWithApple: ({ idToken, code, user }) =>
    USE_MOCK
      ? mockApi.social('apple')
      : apiClient.post(endpoints.auth.apple, { idToken, code, user }, { _skipAuth: true }),

  me: () => (USE_MOCK ? mockApi.me() : service.me()),

  forgotPassword: (email) => {
    const payload = typeof email === 'object' ? email : { email };
    return USE_MOCK ? mockApi.forgotPassword(payload.email) : service.forgotPassword(payload);
  },

  resetPassword: (payload) => service.resetPassword(payload),

  logout: () =>
    USE_MOCK ? Promise.resolve(true) : service.logout().catch(() => true),
};

export default authService;
