import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

export const travelService = {
  /** GET /travel/services?page=1&limit=10 */
  getTravelServices: async ({ page = 1, limit = 10 } = {}) => {
    return apiClient.get(endpoints.travel.services, {
      params: { page, limit },
      _skipAuth: true,
    });
  },

  /** GET /travel/services/:id */
  getTravelServiceById: async (id) => {
    return apiClient.get(endpoints.travel.serviceDetail(id), { _skipAuth: true });
  },

  /** GET /travel/requests?page=1&limit=20 */
  getTravelRequests: async ({ page = 1, limit = 20 } = {}) => {
    return apiClient.get(endpoints.travel.requests, {
      params: { page, limit },
    });
  },

  /** GET /travel/requests/:id */
  getTravelRequestById: async (id) => {
    return apiClient.get(endpoints.travel.requestDetail(id));
  },

  /** POST /travel/requests */
  createTravelRequest: async ({
    destinationCountryText = 'India',
    preferredTravelDate,
    visaRequired = true,
    notes,
  }) => {
    const payload = {};
    if (destinationCountryText) payload.destinationCountryText = destinationCountryText;
    if (preferredTravelDate) payload.preferredTravelDate = preferredTravelDate;
    if (visaRequired !== undefined) payload.visaRequired = Boolean(visaRequired);
    if (notes) payload.notes = notes;

    return apiClient.post(endpoints.travel.requests, payload);
  },

  /** PATCH /travel/requests/:id */
  updateTravelRequest: async (id, data) => {
    return apiClient.patch(endpoints.travel.requestDetail(id), data);
  },

  /** POST /travel/requests/:id/documents (multipart/form-data) */
  uploadTravelDocument: async (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(endpoints.travel.documents(id), formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Aliases for compatibility
  services: () => travelService.getTravelServices(),
  request: (payload) => travelService.createTravelRequest(payload),
};

export default travelService;

