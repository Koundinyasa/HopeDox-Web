import { GOOGLE_CLIENT_ID, APPLE_CLIENT_ID, APPLE_REDIRECT_URI, USE_MOCK } from './config';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(s);
  });
}

/** Returns a Google ID token (JWT) to send to the backend for verification. */
export async function getGoogleIdToken() {
  if (USE_MOCK) return 'mock-google-id-token';
  if (!GOOGLE_CLIENT_ID) throw new Error('Google sign-in is not configured (VITE_GOOGLE_CLIENT_ID).');
  await loadScript('https://accounts.google.com/gsi/client');
  return new Promise((resolve, reject) => {
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (resp) => (resp?.credential ? resolve(resp.credential) : reject(new Error('Google sign-in cancelled'))),
      cancel_on_tap_outside: true,
    });
    window.google.accounts.id.prompt((n) => {
      if (n.isNotDisplayed() || n.isSkippedMoment()) reject(new Error('Google sign-in was closed or blocked by the browser.'));
    });
  });
}

/** Returns { idToken, code, user } from Sign in with Apple JS (popup mode). */
export async function getAppleCredentials() {
  if (USE_MOCK) return { idToken: 'mock-apple-id-token', code: 'mock-code' };
  if (!APPLE_CLIENT_ID) throw new Error('Apple sign-in is not configured (VITE_APPLE_CLIENT_ID).');
  await loadScript('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js');
  window.AppleID.auth.init({
    clientId: APPLE_CLIENT_ID,
    scope: 'name email',
    redirectURI: APPLE_REDIRECT_URI || window.location.origin,
    usePopup: true,
  });
  const res = await window.AppleID.auth.signIn();
  return { idToken: res.authorization.id_token, code: res.authorization.code, user: res.user };
}
