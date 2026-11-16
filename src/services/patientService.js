import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

export const patientService = {
  /** GET /patient/dashboard */
  getDashboard: async () => {
    return apiClient.get(endpoints.patient.dashboard);
  },

  /** GET /patient/profile */
  getProfile: async () => {
    return apiClient.get(endpoints.patient.profile);
  },

  /** PUT /patient/profile */
  updateProfile: async (data) => {
    return apiClient.put(endpoints.patient.profile, data);
  },

  /** POST /patient/profile/photo */
  uploadPhoto: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(endpoints.patient.photo, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /** GET /patient/treatment-plans */
  getTreatmentPlans: async () => {
    return apiClient.get(endpoints.patient.treatmentPlans);
  },

  /** GET /treatment-plans/:id */
  getTreatmentPlanById: async (id) => {
    return apiClient.get(endpoints.treatmentPlans.detail(id));
  },

  /** GET /patient/favorites/doctors */
  getFavoriteDoctors: async () => {
    return apiClient.get(endpoints.patient.favorites);
  },

  /** POST /patient/favorites/doctors/:id */
  addFavoriteDoctor: async (doctorId) => {
    return apiClient.post(endpoints.patient.favoriteDoctor(doctorId));
  },

  /** DELETE /patient/favorites/doctors/:id */
  removeFavoriteDoctor: async (doctorId) => {
    return apiClient.delete(endpoints.patient.favoriteDoctor(doctorId));
  },

  /** GET /patient/notifications?page=1&limit=20 */
  getNotifications: async ({ page = 1, limit = 20 } = {}) => {
    return apiClient.get(endpoints.patient.notifications, {
      params: { page, limit },
    });
  },

  /** PATCH /patient/notifications/:id/read */
  markNotificationRead: async (id) => {
    return apiClient.patch(endpoints.patient.notificationRead(id));
  },

  /** PATCH /patient/notifications/read-all */
  markAllNotificationsRead: async () => {
    return apiClient.patch(endpoints.patient.notificationsReadAll);
  },

  /** PATCH /patient/notifications/bulk-read */
  markNotificationsBulkRead: async (notificationIds) => {
    return apiClient.patch(endpoints.patient.notificationsBulkRead, { notificationIds });
  },

  // Aliases for compatibility
  dashboard: () => patientService.getDashboard(),
  carePlan: () => patientService.getTreatmentPlans(),
  saveHealthDetails: (payload) => patientService.updateProfile(payload),
};

export default patientService;

