import { apiClient } from './api';
import { endpoints } from '../api/endpoints';

export const reportService = {
  /**
   * Upload medical report
   * POST /medical-reports (multipart/form-data)
   */
  uploadMedicalReport: async ({ file, reportName, reportDate }, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('reportName', reportName || file.name);
    formData.append('reportDate', reportDate || new Date().toISOString().slice(0, 10));

    return apiClient.post(endpoints.medicalReports.upload, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });
  },

  /** GET /medical-reports?page=1&limit=20 */
  getMedicalReports: async ({ page = 1, limit = 20 } = {}) => {
    return apiClient.get(endpoints.medicalReports.list, {
      params: { page, limit },
    });
  },

  /** GET /medical-reports/:id */
  getMedicalReportById: async (id) => {
    return apiClient.get(endpoints.medicalReports.detail(id));
  },

  /** PATCH /medical-reports/:id */
  updateMedicalReport: async (id, { reportName }) => {
    return apiClient.patch(endpoints.medicalReports.detail(id), { reportName });
  },

  /** DELETE /medical-reports/:id */
  deleteMedicalReport: async (id) => {
    return apiClient.delete(endpoints.medicalReports.detail(id));
  },

  /** POST /medical-reports/:id/share */
  shareMedicalReport: async (id, { sharedWithUserId, permissionCode = 'VIEW', expiresAt }) => {
    const payload = {
      sharedWithUserId: Number(sharedWithUserId),
      permissionCode,
    };
    if (expiresAt) payload.expiresAt = expiresAt;
    return apiClient.post(endpoints.medicalReports.share(id), payload);
  },

  /** GET /medical-reports/shares */
  getReportShares: async () => {
    return apiClient.get(endpoints.medicalReports.shares);
  },

  /** DELETE /medical-reports/shares/:id */
  revokeReportShare: async (id) => {
    return apiClient.delete(endpoints.medicalReports.revokeShare(id));
  },

  /**
   * Browser file download handler
   * GET /medical-reports/:id/file (responseType: blob)
   */
  downloadReportFile: async (id, fileName = 'medical-report.pdf') => {
    const response = await apiClient.get(endpoints.medicalReports.file(id), {
      responseType: 'blob',
    });

    const blob =
      response instanceof Blob
        ? response
        : new Blob([response], {
            type: response?.type || 'application/octet-stream',
          });

    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);

    return true;
  },

  // Aliases for compatibility
  list: (params) => reportService.getMedicalReports(params),
  upload: (file, meta, onProgress) =>
    reportService.uploadMedicalReport({ file, reportName: meta?.name || file.name, reportDate: meta?.date }, onProgress),
  remove: (id) => reportService.deleteMedicalReport(id),
};

export default reportService;
