import { lazy } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import DoctorLayout from '../layouts/DoctorLayout';

const DoctorDashboard = lazy(() => import('../pages/DoctorDashboard'));
const DoctorAppointments = lazy(() => import('../pages/DoctorAppointments'));
const DoctorCases = lazy(() => import('../pages/DoctorCases'));
const DoctorProfile = lazy(() => import('../pages/DoctorProfile'));
const DoctorSettings = lazy(() => import('../pages/DoctorSettings'));

export default function DoctorRoutes() {
  return (
    <Routes>
      <Route element={<DoctorLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DoctorDashboard />} />
        <Route path="appointments" element={<DoctorAppointments />} />
        <Route path="cases" element={<DoctorCases />} />
        <Route path="profile" element={<DoctorProfile />} />
        <Route path="settings" element={<DoctorSettings />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
