import doctorApiClient, { unwrapDoctorData } from './doctorApi';

/**
 * Doctor Dashboard Service
 * Endpoint: GET /doctor-portal/dashboard
 * Provides summary counts: upcoming appointments, assigned cases, unread notifications.
 */
export const doctorDashboardService = {
  getDashboard: async () => {
    const res = await doctorApiClient.get('/doctor-portal/dashboard');
    return unwrapDoctorData(res);
  },
};

export default doctorDashboardService;
