import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import AuthLayout from './components/layout/AuthLayout';
import { GuestOnly, RequireAuth, RequireDoctor } from './components/layout/Guards';
import { Loader } from './components/ui';

// Pages are code-split so each screen loads only when visited.
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const FindDoctors = lazy(() => import('./pages/FindDoctors'));
const BookConsultation = lazy(() => import('./pages/BookConsultation'));
const Appointments = lazy(() => import('./pages/Appointments'));
const UploadReports = lazy(() => import('./pages/UploadReports'));
const Reports = lazy(() => import('./pages/Reports'));
const TravelSupport = lazy(() => import('./pages/TravelSupport'));
const CareCoordinator = lazy(() => import('./pages/CareCoordinator'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Doctor Portal Routes
const DoctorRoutes = lazy(() => import('./portals/doctor/routes/DoctorRoutes'));

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--surface, #ffffff)',
            color: 'var(--text, #1b2a21)',
            boxShadow: 'var(--shadow, 0 8px 24px rgba(20, 45, 28, 0.12))',
            borderRadius: 'var(--radius, 12px)',
            border: '1px solid var(--border, #e2e8e3)',
            fontSize: '14px',
            fontWeight: 500,
          },
          success: {
            iconTheme: {
              primary: 'var(--primary, #2e6b3e)',
              secondary: '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: 'var(--red, #d94848)',
              secondary: '#ffffff',
            },
          },
        }}
      />
      <BrowserRouter>
        <Suspense fallback={<Loader block />}>
          <Routes>
            <Route path="/" element={<Home />} />

            <Route element={<AuthLayout />}>
              <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
              <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
              <Route path="/reset-password" element={<GuestOnly><ResetPassword /></GuestOnly>} />
            </Route>

            <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/doctors" element={<FindDoctors />} />
              <Route path="/consultations/new" element={<BookConsultation />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/reports/upload" element={<UploadReports />} />
              <Route path="/travel" element={<TravelSupport />} />
              <Route path="/care" element={<CareCoordinator />} />
            </Route>

            {/* Doctor Portal Routes */}
            <Route
              path="/doctor/*"
              element={
                <RequireDoctor>
                  <DoctorRoutes />
                </RequireDoctor>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
