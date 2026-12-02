import doctorApiClient, { unwrapDoctorData } from './doctorApi';

/**
 * Doctor Availability Service
 * Endpoints:
 * - GET /doctor-portal/availability
 * - PUT /doctor-portal/availability
 *
 * Confirmed consultation type in database:
 * ID: 1 | Code: VIDEO | Display name: Video Consultation
 */
export const CONFIRMED_CONSULTATION_TYPE = {
  id: 1,
  code: 'VIDEO',
  label: 'Video',
};

export const doctorAvailabilityService = {
  /**
   * 3.1 Get Availability
   * GET /doctor-portal/availability
   */
  getAvailability: async () => {
    const res = await doctorApiClient.get('/doctor-portal/availability');
    const data = unwrapDoctorData(res);
    return Array.isArray(data) ? data : [];
  },

  /**
   * 3.2 Save Availability
   * PUT /doctor-portal/availability
   * Request body:
   * {
   *   availability: [{
   *     dayOfWeek, startTime, endTime, slotDurationMinutes: 30,
   *     consultationTypeId: 1, effectiveFrom, effectiveTo
   *   }]
   * }
   */
  saveAvailability: async (availability) => {
    const res = await doctorApiClient.put('/doctor-portal/availability', {
      availability,
    });
    return res;
  },
};

export default doctorAvailabilityService;
