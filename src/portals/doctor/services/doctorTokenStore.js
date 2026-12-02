/**
 * HopeDox Doctor Portal – Isolated Token & Session Store
 * Strictly separated from Patient Portal tokenStore (hd_access_token, hd_user, etc.)
 * so Doctor and Patient sessions never overwrite or interfere with each other.
 */

const DOCTOR_KEYS = {
  access: 'hd_doctor_access_token',
  refresh: 'hd_doctor_refresh_token',
  user: 'hd_doctor_user',
};

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    /* storage unavailable (e.g. private browsing) */
  }
}

export const doctorTokenStore = {
  get access() {
    return safeGet(DOCTOR_KEYS.access) || null;
  },
  get refresh() {
    return safeGet(DOCTOR_KEYS.refresh) || null;
  },
  get user() {
    const raw = safeGet(DOCTOR_KEYS.user);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  set({ accessToken, sessionToken, token, refreshToken, user } = {}) {
    const authToken = sessionToken || accessToken || token;
    if (authToken !== undefined) {
      safeSet(DOCTOR_KEYS.access, authToken);
    }
    if (refreshToken !== undefined) {
      safeSet(DOCTOR_KEYS.refresh, refreshToken);
    }
    if (user !== undefined) {
      safeSet(DOCTOR_KEYS.user, user ? JSON.stringify(user) : null);
    }
  },
  clear() {
    Object.values(DOCTOR_KEYS).forEach((k) => safeSet(k, null));
  },
};

export default doctorTokenStore;
