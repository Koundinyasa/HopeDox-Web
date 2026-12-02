import doctorApiClient, { unwrapDoctorData } from './doctorApi';

export const CALENDAR_PROVIDERS = [
  { code: 'GOOGLE', name: 'Google Calendar' },
  { code: 'MICROSOFT', name: 'Microsoft Outlook' },
  { code: 'APPLE', name: 'Apple iCloud Calendar' },
];

export const CALENDAR_STATUSES = [
  'NOT_CONNECTED',
  'CONNECTED',
  'EXPIRED',
  'ERROR',
  'DISCONNECTED',
];

/**
 * Doctor Calendar Integration Service
 * Endpoints:
 * - GET   /doctor-portal/calendar
 * - PATCH /doctor-portal/calendar/status
 *
 * Note: Updates stored connection status only. Does not perform real OAuth or live event sync.
 */
export const doctorCalendarService = {
  /**
   * 4.1 Get Calendar Integrations
   * GET /doctor-portal/calendar
   */
  getCalendarIntegrations: async () => {
    const res = await doctorApiClient.get('/doctor-portal/calendar');
    const data = unwrapDoctorData(res);
    return Array.isArray(data) ? data : [];
  },

  /**
   * 4.2 Update Calendar Connection Status
   * PATCH /doctor-portal/calendar/status
   */
  updateCalendarStatus: async ({ providerCode, connectionStatus }) => {
    const res = await doctorApiClient.patch('/doctor-portal/calendar/status', {
      providerCode,
      connectionStatus,
    });
    return res;
  },
};

export default doctorCalendarService;
