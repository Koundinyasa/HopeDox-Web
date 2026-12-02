import doctorApiClient, { unwrapDoctorPaginated } from './doctorApi';

/**
 * Doctor Appointments Service
 * Endpoint: GET /doctor-portal/appointments/upcoming?pageNumber=1&pageSize=10
 */
export const doctorAppointmentService = {
  getUpcomingAppointments: async ({ pageNumber = 1, pageSize = 10 } = {}) => {
    const res = await doctorApiClient.get('/doctor-portal/appointments/upcoming', {
      params: { pageNumber, pageSize },
    });
    return unwrapDoctorPaginated(res);
  },
};

export default doctorAppointmentService;
