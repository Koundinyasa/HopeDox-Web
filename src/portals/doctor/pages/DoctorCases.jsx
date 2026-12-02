import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FiSearch, FiFileText } from 'react-icons/fi';
import { doctorCaseService } from '../services/doctorCaseService';
import { mapCase } from '../utils/doctorMappers';

export default function DoctorCases() {
  const { openCaseModal } = useOutletContext() || {};
  const [cases, setCases] = useState([]);
  const [meta, setMeta] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadCases = useCallback(async (page = pageNumber) => {
    setLoading(true);
    setError(null);
    try {
      const res = await doctorCaseService.getCases({
        pageNumber: page,
        pageSize: 10,
      });
      setCases(res.items.map(mapCase));
      setMeta(res.meta);
    } catch (err) {
      setError(err.message || 'Unable to load assigned cases.');
    } finally {
      setLoading(false);
    }
  }, [pageNumber]);

  useEffect(() => {
    loadCases(pageNumber);
  }, [pageNumber, loadCases]);

  const filteredCases = useMemo(() => {
    const q = searchTerm.trim().toLowerCase().replace('#', '');
    if (!q) return cases;

    return cases.filter((c) => {
      const caseNo = (c.caseNumber || '').toLowerCase().replace('#', '');
      const patient = (c.patientName || '').toLowerCase();
      const diagnosis = (c.diagnosis || '').toLowerCase();
      return caseNo.includes(q) || patient.includes(q) || diagnosis.includes(q);
    });
  }, [cases, searchTerm]);

  const totalPages = meta?.totalPages || 1;

  return (
    <main className="doctor-main">
      <div className="doctor-welcome" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="doctor-welcome__heading">Case Management</h1>
          <p className="doctor-welcome__date" style={{ marginTop: 4 }}>
            Review assigned patient cases, uploaded medical documents, and diagnostic reports.
          </p>
        </div>

        <div className="doctor-search-box">
          <FiSearch className="doctor-search-box__icon" />
          <input
            type="search"
            className="doctor-search-box__input"
            placeholder="Search case, patient, or diagnosis"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="doctor-card">
        {loading ? (
          <div className="doctor-empty-state">Loading cases…</div>
        ) : error ? (
          <div className="doctor-error-box">
            <span>{error}</span>
            <button type="button" className="doctor-pagination__btn" onClick={() => loadCases(pageNumber)}>
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="doctor-table-container">
              <table className="doctor-table">
                <thead>
                  <tr>
                    <th>Case no.</th>
                    <th>Date</th>
                    <th>Patient name</th>
                    <th>Diagnosis</th>
                    <th>Status</th>
                    <th>Reports</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCases.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <button
                          type="button"
                          className="case-no-cell link-btn"
                          onClick={() => openCaseModal?.(c)}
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
                        {c.status ? (
                          <span style={{ fontSize: 12, color: '#2e6b3e', fontWeight: 600, background: '#e8f3ec', padding: '3px 8px', borderRadius: 999 }}>
                            {c.status}
                          </span>
                        ) : '—'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="view-reports-btn"
                          onClick={() => openCaseModal?.(c)}
                        >
                          <FiFileText />
                          <span>
                            View reports{typeof c.reportsCount === 'number' ? ` (${c.reportsCount})` : ''}
                          </span>
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredCases.length === 0 && (
                    <tr>
                      <td colSpan="6" className="doctor-empty-state">
                        {searchTerm
                          ? `No cases found matching "${searchTerm}".`
                          : 'No assigned cases available.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="doctor-pagination">
                <span>Page {pageNumber} of {totalPages}</span>
                <div className="doctor-pagination__controls">
                  <button
                    type="button"
                    className="doctor-pagination__btn"
                    disabled={pageNumber <= 1}
                    onClick={() => setPageNumber((p) => p - 1)}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    className="doctor-pagination__btn"
                    disabled={pageNumber >= totalPages}
                    onClick={() => setPageNumber((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
