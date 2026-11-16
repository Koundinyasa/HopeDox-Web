import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

/**
 * HopeDox Authentication Service
 * Communicates with backend endpoints (/api/v1/auth/*).
 * Adheres strictly to NestJS ValidationPipe whitelist constraints.
 */
export const authService = {
  /**
   * Register a new patient account
   * POST /api/v1/auth/register
   * Body: { fullName, email, password }
   */
  register: async ({ fullName, email, password }) => {
    return apiClient.post(
      endpoints.auth.register,
      {
        fullName: String(fullName).trim(),
        email: String(email).trim().toLowerCase(),
        password: String(password),
      },
      { _skipAuth: true }
    );
  },

  /**
   * Verifies registration OTP sent to user
   * POST /api/v1/auth/verify-registration
   * Body: { userId, destination, purpose: "REGISTRATION", code }
   */
  verifyRegistration: async ({ userId, destination, purpose = 'REGISTRATION', code }) => {
    return apiClient.post(
      endpoints.auth.verifyRegistration,
      {
        userId: Number(userId),
        destination: String(destination).trim().toLowerCase(),
        purpose: 'REGISTRATION',
        code: String(code).trim(),
      },
      { _skipAuth: true }
    );
  },

  /**
   * Resend verification OTP code to user's email
   * POST /api/v1/auth/resend-verification
   * Body: { email }
   */
  resendVerification: async ({ email }) => {
    return apiClient.post(
      endpoints.auth.resendVerification,
      {
        email: String(email).trim().toLowerCase(),
      },
      { _skipAuth: true }
    );
  },

  /**
   * Login user with identifier and password
   * POST /api/v1/auth/login
   * Body: { identifier, password, deviceName }
   */
  login: async ({ identifier, password, deviceName = 'Web Browser' }) => {
    return apiClient.post(
      endpoints.auth.login,
      {
        identifier: String(identifier).trim(),
        password: String(password),
        deviceName: deviceName || 'Web Browser',
      },
      { _skipAuth: true }
    );
  },

  /**
   * Retrieves currently authenticated user profile
   * GET /api/v1/auth/me
   */
  me: async () => {
    return apiClient.get(endpoints.auth.me);
  },

  /**
   * Logs out current user session
   * POST /api/v1/auth/logout
   */
  logout: async () => {
    return apiClient.post(endpoints.auth.logout, {}, { _skipAuthRefresh: true });
  },

  /**
   * Refresh token
   * POST /api/v1/auth/refresh
   * Body: { refreshToken }
   */
  refresh: async ({ refreshToken }) => {
    return apiClient.post(
      endpoints.auth.refresh,
      { refreshToken },
      { _skipAuth: true }
    );
  },

  /**
   * Initiates forgot password flow
   * POST /api/v1/auth/forgot-password
   * Body: { email }
   */
  forgotPassword: async ({ email }) => {
    return apiClient.post(
      endpoints.auth.forgotPassword,
      {
        email: String(email).trim().toLowerCase(),
      },
      { _skipAuth: true }
    );
  },

  /**
   * Resets user password using reset token
   * POST /api/v1/auth/reset-password
   * Body: { token, newPassword }
   */
  resetPassword: async ({ token, newPassword }) => {
    return apiClient.post(
      endpoints.auth.resetPassword,
      {
        token: String(token).trim(),
        newPassword: String(newPassword),
      },
      { _skipAuth: true }
    );
  },
};

// Aliases matching mobile app source references
export const registerUser = authService.register;
export const verifyRegistrationOtp = authService.verifyRegistration;
export const resendVerificationOtp = authService.resendVerification;
export const loginUser = authService.login;
export const fetchCurrentUser = authService.me;
export const logoutUser = authService.logout;
export const forgotPasswordRequest = authService.forgotPassword;
export const resetPasswordRequest = authService.resetPassword;

export default authService;

