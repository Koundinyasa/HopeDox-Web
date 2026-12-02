import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FiVideo, FiMapPin, FiSearch } from 'react-icons/fi';
import { doctorAppointmentService } from '../services/doctorAppointmentService';
import { mapAppointment } from '../utils/doctorMappers';

export default function DoctorAppointments() {
  const { openCaseModal } = useOutletContext() || {};
  const [appointments, setAppointments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'today' | 'upcoming'
  const [search, setSearch] = useState('');

  const loadAppointments = useCallback(async (page = pageNumber) => {
    setLoading(true);
    setError(null);
    try {
      const res = await doctorAppointmentService.getUpcomingAppointments({
        pageNumber: page,
        pageSize: 10,
      });
      setAppointments(res.items.map(mapAppointment));
      setMeta(res.meta);
    } catch (err) {
      setError(err.message || 'Unable to load upcoming appointments.');
    } finally {
      setLoading(false);
    }
  }, [pageNumber]);

  useEffect(() => {
    loadAppointments(pageNumber);
  }, [pageNumber, loadAppointments]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      if (activeTab === 'today' && !appt.isToday) return false;
      if (activeTab === 'upcoming' && appt.isToday) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const patient = (appt.patientName || '').toLowerCase();
        const diagnosis = (appt.diagnosis || '').toLowerCase();
        const caseNo = (appt.caseNumber || '').toLowerCase();
        return patient.includes(q) || diagnosis.includes(q) || caseNo.includes(q);
      }

      return true;
    });
  }, [appointments, activeTab, search]);

  const totalPages = meta?.totalPages || 1;

  return (
    <main className="doctor-main">
      <div className="doctor-welcome" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="doctor-welcome__heading">Appointments Schedule</h1>
          <p className="doctor-welcome__date" style={{ marginTop: 4 }}>
            Manage upcoming consultations, patient visits, and video calls.
          </p>
        </div>

        <div className="doctor-search-box">
          <FiSearch className="doctor-search-box__icon" />
          <input
            type="search"
            className="doctor-search-box__input"
            placeholder="Search patient or diagnosis"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`doctor-nav__link ${activeTab === 'all' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Appointments ({meta?.totalCount ?? appointments.length})
        </button>
        <button
          type="button"
          className={`doctor-nav__link ${activeTab === 'today' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('today')}
        >
          Today
        </button>
        <button
          type="button"
          className={`doctor-nav__link ${activeTab === 'upcoming' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          Upcoming
        </button>
      </div>

      {loading ? (
        <div className="doctor-card">
          <div className="doctor-empty-state">Loading appointments…</div>
        </div>
      ) : error ? (
        <div className="doctor-card">
          <div className="doctor-error-box">
            <span>{error}</span>
            <button type="button" className="doctor-pagination__btn" onClick={() => loadAppointments(pageNumber)}>
              Retry
            </button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {filteredAppointments.map((appt) => {
              const isToday = appt.isToday || appt.status?.toLowerCase() === 'today';

              return (
                <div key={appt.id} className="doctor-card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div className={`doctor-date-badge ${isToday ? 'doctor-date-badge--today' : 'doctor-date-badge--default'}`}>
                      <span className="doctor-date-badge__month">{appt.month}</span>
                      <span className="doctor-date-badge__day">{appt.dayNum}</span>
                      <span className="doctor-date-badge__weekday">{appt.dayName}</span>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontSize: 16, fontWeight: 700, color: '#1a202c' }}>{appt.time}</span>
                        {isToday && <span className="doctor-tag--today">Today</span>}
                      </div>

                      <div style={{ fontSize: 14, fontWeight: 700, color: '#1a202c', marginTop: 4 }}>
                        {appt.patientName}
                      </div>

                      {appt.diagnosis && (
                        <div style={{ fontSize: 12.5, color: '#718096', marginTop: 2 }}>
                          {appt.diagnosis}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #f0f4f2', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, color: '#4a5568' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {String(appt.type).toLowerCase().includes('video') ? (
                        <FiVideo style={{ color: '#2e6b3e' }} />
                      ) : (
                        <FiMapPin style={{ color: '#2e6b3e' }} />
                      )}
                      {appt.type}
                    </span>

                    {appt.caseId && openCaseModal && (
                      <button
                        type="button"
                        className="view-reports-btn"
                        onClick={() => openCaseModal(appt.caseId)}
                      >
                        Case {appt.caseNumber || `#${appt.caseId}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredAppointments.length === 0 && (
              <div className="doctor-card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 48 }}>
                <p className="doctor-empty-state">No appointments found matching your filter criteria.</p>
              </div>
            )}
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
    </main>
  );
}
