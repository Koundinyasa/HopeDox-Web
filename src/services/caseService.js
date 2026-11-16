import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

export const caseService = {
  /** GET /cases?page=1&limit=20 */
  getCases: async ({ page = 1, limit = 20 } = {}) => {
    return apiClient.get(endpoints.cases.list, {
      params: { page, limit },
    });
  },

  /** GET /cases/:id */
  getCaseById: async (id) => {
    return apiClient.get(endpoints.cases.detail(id));
  },

  /** POST /cases */
  createCase: async ({ subject = 'New Medical Treatment', description = 'Support request', priority = 'NORMAL' }) => {
    return apiClient.post(endpoints.cases.create, {
      subject,
      description,
      priority,
    });
  },

  /** GET /cases/:id/messages */
  getCaseMessages: async (id) => {
    return apiClient.get(endpoints.cases.messages(id));
  },

  /** POST /cases/:id/messages */
  sendCaseMessage: async (id, { messageText }) => {
    return apiClient.post(endpoints.cases.messages(id), {
      messageText,
    });
  },

  /** PATCH /cases/:id/status */
  updateCaseStatus: async (id, { status }) => {
    return apiClient.patch(endpoints.cases.status(id), { status });
  },

  // Aliases for compatibility
  coordinator: () => Promise.resolve({ name: 'Anita Sharma', role: 'Senior Care Coordinator', online: true }),
  messages: async () => {
    const casesRes = await caseService.getCases();
    const casesList = Array.isArray(casesRes) ? casesRes : casesRes?.items || [];
    if (!casesList.length) return [];
    return caseService.getCaseMessages(casesList[0].id || casesList[0].case_id);
  },
  send: async (text) => {
    let casesRes = await caseService.getCases();
    let casesList = Array.isArray(casesRes) ? casesRes : casesRes?.items || [];
    let activeCase = casesList[0];
    if (!activeCase) {
      activeCase = await caseService.createCase({
        subject: 'General Health Support',
        description: 'Patient initiated chat',
        priority: 'NORMAL',
      });
    }
    const caseId = activeCase?.id || activeCase?.case_id || activeCase?.data?.id;
    return caseService.sendCaseMessage(caseId, { messageText: text });
  },
};

export default caseService;

