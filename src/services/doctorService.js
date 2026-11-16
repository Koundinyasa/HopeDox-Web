import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

export const doctorService = {
  /** GET /doctors?page=1&limit=20 */
  getDoctors: async (params = {}) => {
    return apiClient.get(endpoints.doctors.list, { params });
  },

  /** GET /doctors/:id */
  getDoctorById: async (id) => {
    return apiClient.get(endpoints.doctors.detail(id));
  },

  /** GET /doctors/:doctorId/availability */
  getDoctorAvailability: async (doctorId) => {
    return apiClient.get(endpoints.doctors.availability(doctorId));
  },

  /** GET /doctors/:doctorId/reviews */
  getDoctorReviews: async (doctorId) => {
    return apiClient.get(endpoints.doctors.reviews(doctorId));
  },

  /** POST /doctors/:doctorId/reviews */
  submitDoctorReview: async (doctorId, { rating, appointmentId, reviewText }) => {
    return apiClient.post(endpoints.doctors.reviews(doctorId), {
      rating,
      appointmentId,
      reviewText,
    });
  },

  /** GET /specialties?page=1&limit=50 */
  getSpecialties: async (params = { page: 1, limit: 50 }) => {
    return apiClient.get(endpoints.specialties.list, { params, _skipAuth: true });
  },

  /** GET /specialties/:id */
  getSpecialtyById: async (id) => {
    return apiClient.get(endpoints.specialties.detail(id), { _skipAuth: true });
  },

  /** GET /hospitals?page=1&limit=50 */
  getHospitals: async (params = { page: 1, limit: 50 }) => {
    return apiClient.get(endpoints.hospitals.list, { params, _skipAuth: true });
  },

  /** GET /hospitals/:id */
  getHospitalById: async (id) => {
    return apiClient.get(endpoints.hospitals.detail(id), { _skipAuth: true });
  },

  /** GET /hospitals/:hospitalId/doctors */
  getHospitalDoctors: async (hospitalId) => {
    return apiClient.get(endpoints.hospitals.doctors(hospitalId), { _skipAuth: true });
  },

  // Aliases for compatibility
  search: (filters) => doctorService.getDoctors(filters),
  get: (id) => doctorService.getDoctorById(id),
  slots: (id) => doctorService.getDoctorAvailability(id),
};

export default doctorService;

