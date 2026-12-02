import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authService } from '../services/authService';
import { patientService } from '../services/patientService';
import { authService as legacyAuthService } from '../api/services';
import { tokenStore } from '../api/tokenStore';
import { apiClient, LOGOUT_EVENT } from '../services/api';
import { getAppleCredentials, getGoogleIdToken } from '../api/socialAuth';
import { doctorAuthService, isDoctorEmail } from '../portals/doctor/services/doctorAuthService';
import { doctorProfileService } from '../portals/doctor/services/doctorProfileService';
import { doctorTokenStore } from '../portals/doctor/services/doctorTokenStore';
import doctorApiClient, { DOCTOR_LOGOUT_EVENT } from '../portals/doctor/services/doctorApi';
import { mapDoctorProfile } from '../portals/doctor/utils/doctorMappers';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (doctorTokenStore.access && doctorTokenStore.user) {
      return doctorTokenStore.user;
    }
    return tokenStore.user;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [ready, setReady] = useState(false);

  // Helper to extract and persist session tokens and user data
  const applySession = useCallback((session) => {
    if (!session) return null;

    const token =
      session.sessionToken ||
      session.accessToken ||
      session.token ||
      session.tokens?.sessionToken ||
      session.tokens?.accessToken ||
      session.tokens?.token ||
      tokenStore.access;

    const refreshToken =
      session.refreshToken ||
      session.tokens?.refreshToken ||
      tokenStore.refresh;

    const userData =
      session.user ||
      session.profile ||
      (session.id && !session.accessToken && !session.sessionToken ? session : null);

    if (token) {
      tokenStore.set({
        accessToken: token,
        sessionToken: token,
        refreshToken,
        user: userData || user,
      });
      apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
    }

    if (userData) {
      setUser(userData);
    }
    return userData;
  }, [user]);

  // Session lifecycle: validate existing session with GET /auth/me strictly once on mount
  const hasInitRef = useRef(false);
  useEffect(() => {
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    let isMounted = true;
    async function initSession() {
      // 1. Check isolated Doctor Portal session first
      const doctorToken = doctorTokenStore.access;
      if (doctorToken) {
        doctorApiClient.defaults.headers.common.Authorization = `Bearer ${doctorToken}`;
        const cachedDoctor = doctorTokenStore.user;
        if (cachedDoctor && isMounted) {
          setUser({ ...cachedDoctor, role: 'doctor' });
        }
        setIsLoading(true);
        try {
          const profileData = await doctorProfileService.getProfile();
          const mapped = mapDoctorProfile(profileData);
          if (isMounted && mapped) {
            const merged = { ...cachedDoctor, ...mapped, role: 'doctor' };
            doctorTokenStore.set({ user: merged });
            setUser(merged);
          }
        } catch (err) {
          if (isMounted && err?.status === 401) {
            doctorTokenStore.clear();
            delete doctorApiClient.defaults.headers.common.Authorization;
            setUser(null);
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
            setReady(true);
          }
        }
        return;
      }

      // 2. Existing Patient Portal session lifecycle (unchanged)
      const token = tokenStore.access;
      if (!token) {
        if (isMounted) setReady(true);
        return;
      }

      // Pre-seed Authorization header
      apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
      setIsLoading(true);

      try {
        const [authMeRes, patientProfRes] = await Promise.allSettled([
          authService.me(),
          patientService.getProfile(),
        ]);
        const authData = authMeRes.status === 'fulfilled' ? authMeRes.value : null;
        const patientData = patientProfRes.status === 'fulfilled' ? patientProfRes.value : null;

        if (isMounted && (authData || patientData)) {
          const resolvedName =
            patientData?.fullName ||
            patientData?.full_name ||
            patientData?.name ||
            authData?.fullName ||
            authData?.full_name ||
            authData?.name ||
            (authData?.email ? authData.email.split('@')[0] : '');

          const combinedUser = {
            ...authData,
            ...patientData,
            fullName: resolvedName,
            full_name: resolvedName,
          };
          tokenStore.set({ user: combinedUser });
          setUser(combinedUser);
        }
      } catch (err) {
        // If profile fetch fails with 401 and refresh expired, clear storage
        if (isMounted && err?.response?.status === 401) {
          tokenStore.clear();
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setReady(true);
        }
      }
    }

    initSession();
    return () => { isMounted = false; };
  }, []);

  // Listen for global logout events (from 401 refresh failures, etc.)
  useEffect(() => {
    const onLogout = () => {
      tokenStore.clear();
      delete apiClient.defaults.headers.common.Authorization;
      setUser((prev) => (prev?.role === 'doctor' ? prev : null));
    };
    const onDoctorLogout = () => {
      doctorTokenStore.clear();
      delete doctorApiClient.defaults.headers.common.Authorization;
      setUser((prev) => (prev?.role === 'doctor' ? null : prev));
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    window.addEventListener(DOCTOR_LOGOUT_EVENT, onDoctorLogout);
    return () => {
      window.removeEventListener(LOGOUT_EVENT, onLogout);
      window.removeEventListener(DOCTOR_LOGOUT_EVENT, onDoctorLogout);
    };
  }, []);

  const login = useCallback(async (identifierOrPayload, password, deviceName = 'Web Browser') => {
    setIsLoading(true);
    try {
      const payload = typeof identifierOrPayload === 'object'
        ? identifierOrPayload
        : { identifier: identifierOrPayload, password, deviceName };

      const cleanIdentifier = String(payload.identifier || '').trim();
      const enteredPassword = String(payload.password || '');

      // Doctor Portal Login Flow (isolated from Patient authentication)
      if (isDoctorEmail(cleanIdentifier)) {
        const authRes = await doctorAuthService.login({
          identifier: cleanIdentifier,
          password: enteredPassword,
          deviceName: 'Doctor Portal Web',
        });

        let doctorProfile = authRes.user ? mapDoctorProfile(authRes.user) : null;
        try {
          const fetchedProfile = await doctorProfileService.getProfile();
          if (fetchedProfile) {
            doctorProfile = mapDoctorProfile(fetchedProfile);
          }
        } catch {
          // Profile fetch may fail if onboarding is incomplete; preserve minimal doctor identity
        }

        const doctorUser = {
          ...(doctorProfile || {}),
          email: doctorProfile?.email || cleanIdentifier,
          fullName: doctorProfile?.fullName || cleanIdentifier.split('@')[0],
          name: doctorProfile?.fullName || cleanIdentifier.split('@')[0],
          role: 'doctor',
        };

        doctorTokenStore.set({
          sessionToken: authRes.sessionToken,
          refreshToken: authRes.refreshToken,
          user: doctorUser,
        });
        setUser(doctorUser);
        return doctorUser;
      }

      const res = await authService.login(payload);

      // Extract tokens from backend response (supports sessionToken, accessToken, etc.)
      const token =
        res?.sessionToken ||
        res?.accessToken ||
        res?.token ||
        res?.tokens?.sessionToken ||
        res?.tokens?.accessToken;

      const refresh = res?.refreshToken || res?.tokens?.refreshToken;

      if (token) {
        tokenStore.set({
          accessToken: token,
          sessionToken: token,
          refreshToken: refresh,
        });
        apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
      }

      // User profile might be in login response, or fetched via GET /auth/me & /patient/profile
      let userData = res?.user || res?.profile;

      if (!userData && token) {
        try {
          const [authMeRes, patientProfRes] = await Promise.allSettled([
            authService.me(),
            patientService.getProfile(),
          ]);
          const authData = authMeRes.status === 'fulfilled' ? authMeRes.value : null;
          const patientData = patientProfRes.status === 'fulfilled' ? patientProfRes.value : null;
          const resolvedName =
            patientData?.fullName ||
            patientData?.full_name ||
            patientData?.name ||
            authData?.fullName ||
            authData?.full_name ||
            authData?.name ||
            (authData?.email ? authData.email.split('@')[0] : payload.identifier?.split('@')[0]);

          userData = {
            ...authData,
            ...patientData,
            fullName: resolvedName,
            full_name: resolvedName,
            role: authData?.role || patientData?.role || 'patient',
          };
          tokenStore.set({ user: userData });
          setUser(userData);
        } catch (meErr) {
          console.error('Failed to fetch profile after login:', meErr);
          // Fallback minimal user object so state is authenticated
          userData = { email: payload.identifier, fullName: payload.identifier.split('@')[0], role: 'patient' };
          tokenStore.set({ user: userData });
          setUser(userData);
        }
      } else if (userData) {
        const resolvedName = userData.fullName || userData.full_name || userData.name;
        if (resolvedName) {
          userData.fullName = resolvedName;
          userData.full_name = resolvedName;
        }
        if (!userData.role) {
          userData.role = 'patient';
        }
        tokenStore.set({ user: userData });
        setUser(userData);
      }

      return userData || res;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async ({ fullName, email, password }) => {
    setIsLoading(true);
    try {
      return await authService.register({ fullName, email, password });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyRegistration = useCallback(async ({ userId, destination, purpose = 'REGISTRATION', code }) => {
    setIsLoading(true);
    try {
      const res = await authService.verifyRegistration({ userId, destination, purpose, code });

      // If verification returns tokens, auto-login
      const token =
        res?.sessionToken ||
        res?.accessToken ||
        res?.token ||
        res?.tokens?.sessionToken ||
        res?.tokens?.accessToken;

      const refresh = res?.refreshToken || res?.tokens?.refreshToken;

      if (token) {
        tokenStore.set({
          accessToken: token,
          sessionToken: token,
          refreshToken: refresh,
        });
        apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;

        try {
          const profile = await authService.me();
          if (profile) {
            tokenStore.set({ user: profile });
            setUser(profile);
          }
        } catch {
          // ignore profile fetch error
        }
      }
      return res;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resendOtp = useCallback(async ({ email }) => {
    return authService.resendVerification({ email });
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      if (user?.role === 'doctor') {
        await doctorAuthService.logout();
      } else {
        await authService.logout().catch(() => true);
        tokenStore.clear();
        delete apiClient.defaults.headers.common.Authorization;
      }
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  }, [user]);

  const forgotPassword = useCallback(async (emailOrPayload) => {
    const payload = typeof emailOrPayload === 'object' ? emailOrPayload : { email: emailOrPayload };
    return authService.forgotPassword(payload);
  }, []);

  const resetPassword = useCallback(async ({ token, newPassword }) => {
    return authService.resetPassword({ token, newPassword });
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = await getGoogleIdToken();
      const res = await legacyAuthService.loginWithGoogle(token);
      return applySession(res);
    } finally {
      setIsLoading(false);
    }
  }, [applySession]);

  const loginWithApple = useCallback(async () => {
    setIsLoading(true);
    try {
      const creds = await getAppleCredentials();
      const res = await legacyAuthService.loginWithApple(creds);
      return applySession(res);
    } finally {
      setIsLoading(false);
    }
  }, [applySession]);

  const updateUser = useCallback((newData) => {
    if (!newData) return;
    setUser((prev) => {
      const resolvedName =
        newData.fullName ||
        newData.full_name ||
        newData.name ||
        prev?.fullName ||
        prev?.full_name ||
        prev?.name ||
        '';
      const updated = {
        ...prev,
        ...newData,
        fullName: resolvedName,
        full_name: resolvedName,
      };
      if (updated.role === 'doctor') {
        doctorTokenStore.set({ user: updated });
      } else {
        tokenStore.set({ user: updated });
      }
      return updated;
    });
  }, []);

  const isDoctor = user?.role === 'doctor';
  const activeAccessToken = isDoctor ? doctorTokenStore.access : tokenStore.access;
  const activeRefreshToken = isDoctor ? doctorTokenStore.refresh : tokenStore.refresh;

  const value = useMemo(() => ({
    user,
    accessToken: activeAccessToken,
    refreshToken: activeRefreshToken,
    isAuthenticated: Boolean(user && activeAccessToken),
    isLoading,
    ready,
    login,
    register,
    verifyRegistration,
    resendOtp,
    logout,
    forgotPassword,
    resetPassword,
    loginWithGoogle,
    loginWithApple,
    updateUser,
  }), [user, activeAccessToken, activeRefreshToken, isLoading, ready, login, register, verifyRegistration, resendOtp, logout, forgotPassword, resetPassword, loginWithGoogle, loginWithApple, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default AuthContext;
