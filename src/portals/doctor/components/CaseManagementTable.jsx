import { useState, useMemo } from 'react';
import { FiSearch, FiFileText } from 'react-icons/fi';

export default function CaseManagementTable({
  cases = [],
  loading = false,
  error = null,
  onRetry,
  onViewReports,
  onSelectCase,
  pageNumber = 1,
  totalPages = 1,
  onPageChange,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCases = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return cases;

    return cases.filter((c) => {
      const caseNo = (c.caseNumber || '').toLowerCase().replace('#', '');
      const patient = (c.patientName || '').toLowerCase();
      const diagnosis = (c.diagnosis || '').toLowerCase();
      const queryClean = q.replace('#', '');

      return (
        caseNo.includes(queryClean) ||
        patient.includes(q) ||
        diagnosis.includes(q)
      );
    });
  }, [cases, searchTerm]);

  return (
    <section className="doctor-card" aria-labelledby="case-management-heading">
      <div className="doctor-card__header">
        <h2 id="case-management-heading" className="doctor-card__title">
          Case management
        </h2>

        <div className="doctor-search-box">
          <FiSearch className="doctor-search-box__icon" aria-hidden="true" />
          <input
            type="search"
            className="doctor-search-box__input"
            placeholder="Search case or patient"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search case or patient"
          />
        </div>
      </div>

      {loading ? (
        <div className="doctor-empty-state">Loading assigned cases…</div>
      ) : error ? (
        <div className="doctor-error-box">
          <span>{error}</span>
          {onRetry && (
            <button type="button" className="doctor-pagination__btn" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="doctor-table-container">
            <table className="doctor-table" aria-label="Cases table">
              <thead>
                <tr>
                  <th scope="col">Case no.</th>
                  <th scope="col">Date</th>
                  <th scope="col">Patient name</th>
                  <th scope="col">Diagnosis</th>
                  <th scope="col">Reports</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <button
                        type="button"
                        className="case-no-cell link-btn"
                        onClick={() => (onSelectCase ? onSelectCase(c) : onViewReports?.(c))}
                        title={`View details for Case ${c.caseNumber}`}
                      >
                        {c.caseNumber}
                      </button>
                    </td>

                    <td>{c.date}</td>

                    <td className="patient-name-cell">{c.patientName}</td>

                    <td>
                      <span className="diagnosis-pill">{c.diagnosis}</span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="view-reports-btn"
                        onClick={() => onViewReports?.(c)}
                        aria-label={`View reports for ${c.patientName}`}
                      >
                        <FiFileText aria-hidden="true" />
                        <span>View reports</span>
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredCases.length === 0 && (
                  <tr>
                    <td colSpan="5" className="doctor-empty-state">
                      {searchTerm
                        ? `No cases found matching "${searchTerm}".`
                        : 'No assigned cases available.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && onPageChange && (
            <div className="doctor-pagination">
              <span>Page {pageNumber} of {totalPages}</span>
              <div className="doctor-pagination__controls">
                <button
                  type="button"
                  className="doctor-pagination__btn"
                  disabled={pageNumber <= 1}
                  onClick={() => onPageChange(pageNumber - 1)}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="doctor-pagination__btn"
                  disabled={pageNumber >= totalPages}
                  onClick={() => onPageChange(pageNumber + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
