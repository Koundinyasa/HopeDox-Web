import doctorApiClient, { unwrapDoctorPaginated } from './doctorApi';

/**
 * Doctor Notifications Service
 * Endpoints:
 * - GET   /doctor-portal/notifications?pageNumber=1&pageSize=10&unreadOnly=false
 * - PATCH /doctor-portal/notifications/{notificationId}/read
 */
export const doctorNotificationService = {
  /**
   * 7.1 Get Notifications
   */
  getNotifications: async ({ pageNumber = 1, pageSize = 10, unreadOnly = false } = {}) => {
    const res = await doctorApiClient.get('/doctor-portal/notifications', {
      params: { pageNumber, pageSize, unreadOnly },
    });
    return unwrapDoctorPaginated(res);
  },

  /**
   * 7.2 Mark Notification as Read
   */
  markAsRead: async (notificationId) => {
    if (!notificationId) throw new Error('Notification ID is required');
    return doctorApiClient.patch(`/doctor-portal/notifications/${notificationId}/read`);
  },
};

export default doctorNotificationService;
