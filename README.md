# HopeDox Web — Patient Portal (React.js)

The patient-side web version of the HopeDox mobile app: the same 10 screens and the same backend APIs, laid out to work on phones, tablets and desktops in portrait and landscape.

## Quick start

```bash
npm install
cp .env.example .env      # set VITE_API_BASE_URL, keep VITE_USE_MOCK=true to try it without a backend
npm run dev               # http://localhost:5173
npm run build             # production build in dist/
```

With `VITE_USE_MOCK=true` the app runs on built-in sample data, so every screen can be clicked through (any email and password logs you in). Set it to `false` to call the real backend.

## Screens → routes

| # | Mobile screen | Web route | File |
|---|---|---|---|
| 1 | Home | `/` | `pages/Home.jsx` |
| 2 | Register (3 steps) | `/register` | `pages/auth/Register.jsx` |
| 3 | Login | `/login` | `pages/auth/Login.jsx` |
| 4 | Patient Dashboard | `/dashboard` | `pages/Dashboard.jsx` |
| 5 | Find Doctors & Search | `/doctors` | `pages/FindDoctors.jsx` |
| 6 | Book a Consultation (4 steps) | `/consultations/new` | `pages/BookConsultation.jsx` |
| 7 | Upload Reports | `/reports/upload` | `pages/UploadReports.jsx` |
| 8 | Reports Repository | `/reports` | `pages/Reports.jsx` |
| 9 | Travel & Visa Support | `/travel` | `pages/TravelSupport.jsx` |
| 10 | Care Coordinator chat | `/care` | `pages/CareCoordinator.jsx` |
| + | My Appointments (linked from dashboard) | `/appointments` | `pages/Appointments.jsx` |

All routes except `/`, `/login` and `/register` require sign-in. Visitors who aren't signed in are sent to `/login?redirect=…` and returned to that page after login.

## API integration

```
src/api/
  config.js          env vars, upload rules (types, 50 MB limit)
  endpoints.js       ← every backend path in one file. Copy paths from the React Native app here.
  client.js          fetch wrapper: base URL, Bearer token, 401 → refresh token → retry, error parsing,
                     unwraps { success, message, data } envelopes, XHR upload with progress
  tokenStore.js      access/refresh token + user in localStorage
  socialAuth.js      Google Identity Services + Sign in with Apple JS → ID tokens for the backend
  services/          one function per API call (authService, doctorService, reportService, …)
  mock/              sample data used when VITE_USE_MOCK=true
```

**To connect to your backend**

1. Open the RN app's API service file and copy each path into `src/api/endpoints.js`.
2. Check the response shapes in the comments in `services/*.js`. If a field name differs (for example `name` vs `fullName`), map it inside that service function so the pages stay unchanged.
3. Set `VITE_API_BASE_URL` and `VITE_USE_MOCK=false`.
4. CORS: allow the web origin on the backend, or set `VITE_DEV_PROXY_TARGET` for local development.

Expected auth response: `{ accessToken, refreshToken, user: { id, fullName, email, mobile, country } }`.
Refresh: `POST /api/auth/refresh-token { refreshToken }` → `{ accessToken, refreshToken? }`.
Upload: `multipart/form-data` with field `file` (+ optional `category`, `name`).

Chat polls `GET /api/care/messages?since=<iso>` every 5 seconds. If the backend has SignalR or WebSockets, replace the polling `useEffect` in `CareCoordinator.jsx`.

## Responsive behaviour

| Width / orientation | Layout |
|---|---|
| ≥ 1200px | Full sidebar with labels, multi-column dashboard (main + side panels) |
| 768–1199px | Icon rail sidebar, content reflows to 2–3 columns |
| < 768px portrait | Top bar + bottom tab bar (Home, Doctors, Reports, Travel, Support), single column like the app |
| Phones in landscape (height ≤ 520px) | Icon rail instead of bottom bar, compact top bar |
| Auth pages | Split brand panel + form on desktop, centred card on tablet, full-width form on phones |

Fluid type and spacing use `clamp()`, layouts use CSS grid with `minmax(0, 1fr)`, the viewport uses `dvh` units, and safe-area insets handle notched phones. Inputs are 16px, which stops iOS from zooming when a field is focused.

## Theme

The colours are taken from the design and stored as CSS variables in `src/styles/theme.css`: primary `#2E6B3E`, soft green `#E5F0E7`, and report tag colours for Imaging (purple), Lab Test (blue), Summary (orange) and Prescription (sky). Change them there to restyle the whole app.

## Images

The hero, travel banner and "journey" artwork are lightweight inline SVGs in `components/illustrations.jsx`. Doctors and the coordinator show initials until the API returns `photoUrl`. To use your own photography, swap the SVG components for `<img>` tags.
