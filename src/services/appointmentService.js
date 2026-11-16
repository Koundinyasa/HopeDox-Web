import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

export const appointmentService = {
  /** POST /appointments/availability */
  checkAvailability: async ({ doctorId, date }) => {
    return apiClient.post(endpoints.appointments.availability, {
      doctorId: Number(doctorId),
      date: String(date),
    });
  },

  /** POST /appointments */
  createAppointment: async ({
    doctorId,
    consultationTypeId = 1,
    appointmentDate,
    startTime,
    endTime,
    hospitalId,
    reason,
  }) => {
    // Ensure startTime & endTime format is HH:mm:ss
    const formatTime = (t) => {
      if (!t) return '10:00:00';
      if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
      if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
      return t;
    };

    const payload = {
      doctorId: Number(doctorId),
      consultationTypeId: Number(consultationTypeId) || 1,
      appointmentDate: String(appointmentDate),
      startTime: formatTime(startTime),
      endTime: formatTime(endTime),
    };

    if (hospitalId) payload.hospitalId = Number(hospitalId);
    if (reason) payload.reason = String(reason);

    return apiClient.post(endpoints.appointments.create, payload);
  },

  /** GET /appointments?page=1&limit=20 */
  getAppointments: async ({ page = 1, limit = 20 } = {}) => {
    return apiClient.get(endpoints.appointments.list, {
      params: { page, limit },
    });
  },

  /** GET /appointments/:id */
  getAppointmentById: async (id) => {
    return apiClient.get(endpoints.appointments.detail(id));
  },

  /** PATCH /appointments/:id/reschedule */
  rescheduleAppointment: async (id, { newDate, newStartTime, newEndTime }) => {
    const formatTime = (t) => {
      if (!t) return '10:00:00';
      if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
      if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
      return t;
    };

    return apiClient.patch(endpoints.appointments.reschedule(id), {
      newDate: String(newDate),
      newStartTime: formatTime(newStartTime),
      newEndTime: formatTime(newEndTime),
    });
  },

  /** PATCH /appointments/:id/cancel */
  cancelAppointment: async (id, { reason = 'Patient request' } = {}) => {
    return apiClient.patch(endpoints.appointments.cancel(id), { reason });
  },

  /** GET /consultations/:id */
  getConsultationById: async (id) => {
    return apiClient.get(endpoints.consultations.detail(id));
  },
};

export default appointmentService;

