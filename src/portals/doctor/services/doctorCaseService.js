import doctorApiClient, { unwrapDoctorPaginated } from './doctorApi';

/**
 * Doctor Case Management Service
 * Endpoints:
 * - GET  /doctor-portal/cases?pageNumber=1&pageSize=10
 * - GET  /doctor-portal/cases/{caseId}/reports?pageNumber=1&pageSize=10
 * - POST /doctor-portal/cases/{caseId}/diagnosis   (Pending backend DTO confirmation)
 * - POST /doctor-portal/cases/{caseId}/reports     (Pending backend DTO confirmation)
 */
export const doctorCaseService = {
  /**
   * 6.1 Get Cases
   */
  getCases: async ({ pageNumber = 1, pageSize = 10 } = {}) => {
    const res = await doctorApiClient.get('/doctor-portal/cases', {
      params: { pageNumber, pageSize },
    });
    return unwrapDoctorPaginated(res);
  },

  /**
   * 6.2 Get Case Reports
   */
  getCaseReports: async (caseId, { pageNumber = 1, pageSize = 10 } = {}) => {
    if (!caseId) throw new Error('Case ID is required');
    const res = await doctorApiClient.get(`/doctor-portal/cases/${caseId}/reports`, {
      params: { pageNumber, pageSize },
    });
    return unwrapDoctorPaginated(res);
  },

  /**
   * 6.3 Save Case Diagnosis
   * NOTE: Exact request DTO field names are pending backend controller/DTO confirmation.
   */
  saveCaseDiagnosis: async (caseId, payload) => {
    if (!caseId) throw new Error('Case ID is required');
    if (!payload || typeof payload !== 'object') {
      throw new Error('Diagnosis payload is required.');
    }
    return doctorApiClient.post(`/doctor-portal/cases/${caseId}/diagnosis`, payload);
  },

  /**
   * 6.4 Link Medical Report to Case
   * NOTE: Exact request DTO field names are pending backend controller/DTO confirmation.
   */
  linkReportToCase: async (caseId, payload) => {
    if (!caseId) throw new Error('Case ID is required');
    if (!payload || typeof payload !== 'object') {
      throw new Error('Report linking payload is required.');
    }
    return doctorApiClient.post(`/doctor-portal/cases/${caseId}/reports`, payload);
  },
};

export default doctorCaseService;
