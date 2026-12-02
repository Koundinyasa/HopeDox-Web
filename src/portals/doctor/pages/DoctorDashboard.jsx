import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import UpcomingAppointments from '../components/UpcomingAppointments';
import CaseManagementTable from '../components/CaseManagementTable';
import { doctorDashboardService } from '../services/doctorDashboardService';
import { doctorAppointmentService } from '../services/doctorAppointmentService';
import { doctorCaseService } from '../services/doctorCaseService';
import { mapDashboardSummary, mapAppointment, mapCase } from '../utils/doctorMappers';

function getFormattedCurrentDate() {
  const now = new Date();
  const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' });
  const day = now.getDate();
  const month = now.toLocaleDateString('en-GB', { month: 'long' });
  const year = now.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

export default function DoctorDashboard() {
  const { user } = useAuth();
  const {
    notifications = [],
    setDashboardUnreadCount,
    openCaseModal,
  } = useOutletContext() || {};

  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [apptLoading, setApptLoading] = useState(true);
  const [apptError, setApptError] = useState(null);

  const [cases, setCases] = useState([]);
  const [caseMeta, setCaseMeta] = useState(null);
  const [casePage, setCasePage] = useState(1);
  const [casesLoading, setCasesLoading] = useState(true);
  const [casesError, setCasesError] = useState(null);

  const doctorName = user?.fullName || user?.name || 'Doctor';

  const loadDashboardSummary = useCallback(async () => {
    try {
      const raw = await doctorDashboardService.getDashboard();
      const mapped = mapDashboardSummary(raw);
      setSummary(mapped);
      if (setDashboardUnreadCount && typeof mapped.unreadNotificationsCount === 'number') {
        setDashboardUnreadCount(mapped.unreadNotificationsCount);
      }
    } catch {
      // Summary pill values fall back to loaded list lengths if dashboard endpoint fails
    }
  }, [setDashboardUnreadCount]);

  const loadAppointments = useCallback(async () => {
    setApptLoading(true);
    setApptError(null);
    try {
      const res = await doctorAppointmentService.getUpcomingAppointments({
        pageNumber: 1,
        pageSize: 10,
      });
      setAppointments(res.items.map(mapAppointment));
    } catch (err) {
      setApptError(err.message || 'Unable to load upcoming appointments.');
    } finally {
      setApptLoading(false);
    }
  }, []);

  const loadCases = useCallback(async (page = casePage) => {
    setCasesLoading(true);
    setCasesError(null);
    try {
      const res = await doctorCaseService.getCases({
        pageNumber: page,
        pageSize: 10,
      });
      setCases(res.items.map(mapCase));
      setCaseMeta(res.meta);
    } catch (err) {
      setCasesError(err.message || 'Unable to load assigned cases.');
    } finally {
      setCasesLoading(false);
    }
  }, [casePage]);

  useEffect(() => {
    loadDashboardSummary();
    loadAppointments();
  }, [loadDashboardSummary, loadAppointments]);

  useEffect(() => {
    loadCases(casePage);
  }, [casePage, loadCases]);

  const handleViewCaseReports = (caseOrId) => {
    if (!openCaseModal) return;
    if (typeof caseOrId === 'object') {
      openCaseModal(caseOrId);
    } else {
      const found = cases.find((c) => String(c.id) === String(caseOrId));
      openCaseModal(found || { id: caseOrId, caseNumber: `#${caseOrId}` });
    }
  };

  return (
    <main className="doctor-main" id="main-content">
      {/* Welcome Section */}
      <section className="doctor-welcome" aria-label="Welcome banner">
        <p className="doctor-welcome__date">{getFormattedCurrentDate()}</p>
        <h1 className="doctor-welcome__heading">
          Welcome, <span className="doctor-welcome__name">{doctorName}</span>
        </h1>
      </section>

      {/* Dashboard Summary Counts (GET /doctor-portal/dashboard) */}
      <section className="doctor-stats-row" aria-label="Dashboard summary">
        <div className="doctor-stat-pill">
          <span className="doctor-stat-pill__label">Upcoming appointments</span>
          <span className="doctor-stat-pill__value">
            {summary?.upcomingAppointmentsCount ?? appointments.length}
          </span>
        </div>
        <div className="doctor-stat-pill">
          <span className="doctor-stat-pill__label">Assigned cases</span>
          <span className="doctor-stat-pill__value">
            {summary?.assignedCasesCount ?? caseMeta?.totalCount ?? cases.length}
          </span>
        </div>
        <div className="doctor-stat-pill">
          <span className="doctor-stat-pill__label">Unread notifications</span>
          <span className="doctor-stat-pill__value">
            {summary?.unreadNotificationsCount ?? notifications.filter((n) => n.unread).length}
          </span>
        </div>
      </section>

      {/* Main Grid: Upcoming Appointments + Case Management */}
      <div className="doctor-grid">
        <UpcomingAppointments
          appointments={appointments}
          loading={apptLoading}
          error={apptError}
          onRetry={loadAppointments}
          onSelectAppointment={(appt) => {
            if (appt.caseId) handleViewCaseReports(appt.caseId);
          }}
        />

        <CaseManagementTable
          cases={cases}
          loading={casesLoading}
          error={casesError}
          onRetry={() => loadCases(casePage)}
          onViewReports={handleViewCaseReports}
          onSelectCase={handleViewCaseReports}
          pageNumber={casePage}
          totalPages={caseMeta?.totalPages || 1}
          onPageChange={setCasePage}
        />
      </div>
    </main>
  );
}
