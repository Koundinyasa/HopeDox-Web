import { useEffect, useState, useCallback } from 'react';
import { FiX, FiFileText, FiDownload, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { doctorCaseService } from '../services/doctorCaseService';
import { mapCaseReport } from '../utils/doctorMappers';

export default function CaseReportsModal({ caseData, onClose }) {
  const [reports, setReports] = useState([]);
  const [meta, setMeta] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const caseId = caseData?.id;

  const fetchReports = useCallback(async (page = 1) => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await doctorCaseService.getCaseReports(caseId, {
        pageNumber: page,
        pageSize: 10,
      });
      setReports(res.items.map(mapCaseReport));
      setMeta(res.meta);
    } catch (err) {
      setError(err.message || 'Unable to load reports for this case.');
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    setPageNumber(1);
    fetchReports(1);
  }, [fetchReports]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!caseData) return null;

  const handleOpenReport = (report) => {
    if (report.url) {
      window.open(report.url, '_blank', 'noopener,noreferrer');
    } else {
      toast('Report file preview URL is not provided by the backend yet.', { icon: 'ℹ️' });
    }
  };

  const totalPages = meta?.totalPages || 1;

  return (
    <div className="case-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="case-modal" onClick={(e) => e.stopPropagation()}>
        <div className="case-modal__head">
          <div className="case-modal__title-wrap">
            <span className="case-modal__case-num">{caseData.caseNumber || `#${caseId}`}</span>
            <h3 className="case-modal__patient-name">{caseData.patientName || 'Case Reports'}</h3>
          </div>
          <button
            type="button"
            className="doctor-alert__close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FiX />
          </button>
        </div>

        {(caseData.diagnosis || caseData.date || caseData.status) && (
          <div className="case-modal__meta-row">
            {caseData.diagnosis && (
              <div className="case-modal__meta-item">
                <strong>Diagnosis:</strong> <span>{caseData.diagnosis}</span>
              </div>
            )}
            {caseData.date && (
              <div className="case-modal__meta-item">
                <strong>Date:</strong> <span>{caseData.date}</span>
              </div>
            )}
            {caseData.patientAge && (
              <div className="case-modal__meta-item">
                <strong>Age:</strong> <span>{caseData.patientAge} yrs</span>
              </div>
            )}
            {caseData.patientGender && (
              <div className="case-modal__meta-item">
                <strong>Gender:</strong> <span>{caseData.patientGender}</span>
              </div>
            )}
            {caseData.status && (
              <div className="case-modal__meta-item">
                <strong>Status:</strong> <span>{caseData.status}</span>
              </div>
            )}
          </div>
        )}

        {caseData.summary && (
          <div>
            <div className="case-modal__section-title">Clinical Overview</div>
            <div className="case-modal__summary">{caseData.summary}</div>
          </div>
        )}

        <div>
          <div className="case-modal__section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Diagnostic Reports ({meta?.totalCount ?? reports.length})</span>
            <span style={{ fontSize: 12, color: 'var(--primary, #2e6b3e)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <FiCheckCircle /> Case #{caseId}
            </span>
          </div>

          {loading ? (
            <div className="doctor-empty-state">Loading case reports…</div>
          ) : error ? (
            <div className="doctor-error-box">
              <span><FiAlertCircle style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
              <button type="button" className="doctor-pagination__btn" onClick={() => fetchReports(pageNumber)}>
                Retry
              </button>
            </div>
          ) : (
            <div className="case-modal__reports-list">
              {reports.map((rep) => (
                <div key={rep.id} className="case-modal__report-item">
                  <div className="case-modal__report-info">
                    <div className="case-modal__report-icon">
                      <FiFileText />
                    </div>
                    <div className="case-modal__report-text">
                      <div className="case-modal__report-name">{rep.name}</div>
                      <div className="case-modal__report-sub">
                        {[rep.category, rep.size, rep.date ? `Uploaded on ${rep.date}` : ''].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="case-modal__report-action-btn"
                    onClick={() => handleOpenReport(rep)}
                  >
                    <FiDownload style={{ marginRight: 4 }} /> View
                  </button>
                </div>
              ))}

              {reports.length === 0 && (
                <p className="doctor-empty-state">No uploaded documents found for this case.</p>
              )}
            </div>
          )}

          {totalPages > 1 && (
            <div className="doctor-pagination">
              <span>Page {pageNumber} of {totalPages}</span>
              <div className="doctor-pagination__controls">
                <button
                  type="button"
                  className="doctor-pagination__btn"
                  disabled={pageNumber <= 1 || loading}
                  onClick={() => {
                    const next = pageNumber - 1;
                    setPageNumber(next);
                    fetchReports(next);
                  }}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="doctor-pagination__btn"
                  disabled={pageNumber >= totalPages || loading}
                  onClick={() => {
                    const next = pageNumber + 1;
                    setPageNumber(next);
                    fetchReports(next);
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="doctor-pending-notice">
          <strong>Diagnosis &amp; Report Linking:</strong> Submission forms for{' '}
          <code>POST /doctor-portal/cases/{caseId}/diagnosis</code> and{' '}
          <code>POST /doctor-portal/cases/{caseId}/reports</code> are pending backend DTO field confirmation.
        </div>
      </div>
    </div>
  );
}
