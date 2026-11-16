const KEYS = {
  access: 'hd_access_token',
  refresh: 'hd_refresh_token',
  user: 'hd_user',
  sessionToken: 'sessionToken',
  stdAccess: 'accessToken',
  stdRefresh: 'refreshToken',
};

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function safeSet(key, value) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* storage unavailable (e.g. private mode) */ }
}

export const tokenStore = {
  get access() {
    return (
      safeGet(KEYS.access) ||
      safeGet(KEYS.sessionToken) ||
      safeGet(KEYS.stdAccess) ||
      null
    );
  },
  get refresh() {
    return (
      safeGet(KEYS.refresh) ||
      safeGet(KEYS.stdRefresh) ||
      null
    );
  },
  get user() {
    const raw = safeGet(KEYS.user);
    try { return raw ? JSON.parse(raw) : null; } catch { return null; }
  },
  set({ accessToken, sessionToken, token, refreshToken, user } = {}) {
    const authToken = sessionToken || accessToken || token;
    if (authToken !== undefined) {
      safeSet(KEYS.access, authToken);
      safeSet(KEYS.sessionToken, authToken);
      safeSet(KEYS.stdAccess, authToken);
    }
    if (refreshToken !== undefined) {
      safeSet(KEYS.refresh, refreshToken);
      safeSet(KEYS.stdRefresh, refreshToken);
    }
    if (user !== undefined) {
      safeSet(KEYS.user, user ? JSON.stringify(user) : null);
    }
  },
  clear() {
    Object.values(KEYS).forEach((k) => safeSet(k, null));
  },
};
