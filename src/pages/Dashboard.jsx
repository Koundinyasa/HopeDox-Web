import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCalendar, FiFileText, FiClipboard, FiMessageCircle, FiVideo, FiPhone, FiMapPin, FiUploadCloud } from 'react-icons/fi';
import { MdOutlineFlight, MdOutlineMedicalServices } from 'react-icons/md';
import { Avatar, Button, Card, ErrorState, IconBubble, Skeleton, Tag } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { patientService } from '../services/patientService';
import { appointmentService } from '../services/appointmentService';
import { reportService } from '../services/reportService';
import { REPORT_CATEGORIES, capitalizeName, firstName, formatDate, formatDateTime } from '../utils/format';
import doctorThumb from '../assets/images/doctor_thumb.jpg';
import '../styles/pages/dashboard.css';

const ACTIONS = [
  { to: '/consultations/new', icon: <FiClipboard />, title: 'Book a Consultation', text: 'Consult with trusted doctors online' },
  { to: '/appointments', icon: <FiCalendar />, title: 'My Appointments', text: 'View & manage appointments' },
  { to: '/reports/upload', icon: <FiUploadCloud />, title: 'Upload Reports', text: 'Add medical records and test results' },
  { to: '/doctors', icon: <MdOutlineMedicalServices />, title: 'Treatment Options', text: 'Explore hospitals and treatment plans' },
  { to: '/travel', icon: <MdOutlineFlight />, title: 'Travel & Visa Support', text: 'Get assistance for travel and visa' },
  { to: '/care', icon: <FiMessageCircle />, title: 'Case Manager', text: 'Chat with your care coordinator' },
];

const TYPE_ICON = { video: <FiVideo />, phone: <FiPhone />, in_person: <FiMapPin /> };

function CarePlan({ plan }) {
  const steps = plan?.steps || [
    { key: 'consultation', label: 'Consultation', status: 'Done' },
    { key: 'reports', label: 'Reports', status: 'Uploaded' },
    { key: 'treatment', label: 'Treatment', status: 'Options' },
    { key: 'visit', label: 'Plan Visit', status: 'Pending' },
  ];
  const currentStep = plan?.currentStep !== undefined ? plan.currentStep : 2;
  const progress = steps.length > 1 ? Math.min(currentStep / (steps.length - 1), 1) : 0.5;

  return (
    <Card className="careplan">
      <div className="careplan__body">
        <span className="careplan__eyebrow">My Care Plan</span>
        <h2 className="careplan__title">{plan?.title || plan?.name || 'Liver Treatment Evaluation'}</h2>
        <div className="careplan__track" style={{ '--p': progress }}>
          {steps.map((s, i) => (
            <div key={s.key || i} className={`careplan__step ${i < currentStep ? 'is-done' : i === currentStep ? 'is-current' : ''}`}>
              <span className="careplan__dot" />
              <span className="careplan__label">{s.label || s.title}<br /><small>{s.status || s.state}</small></span>
            </div>
          ))}
        </div>
        <Link to="/care" className="careplan__link">View Details <FiArrowRight /></Link>
      </div>
      <div className="careplan__art" aria-hidden="true">
        <img src={doctorThumb} alt="Care doctor" className="careplan__doctor-img" />
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [carePlan, setCarePlan] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [recentReports, setRecentReports] = useState([]);
  const [coordinator, setCoordinator] = useState({ name: 'Anita Sharma', role: 'Care Coordinator', online: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, profileRes, planRes, apptsRes, reportsRes] = await Promise.allSettled([
        patientService.getDashboard(),
        patientService.getProfile(),
        patientService.getTreatmentPlans(),
        appointmentService.getAppointments({ limit: 5 }),
        reportService.getMedicalReports({ limit: 5 }),
      ]);

      // 1. Profile
      if (profileRes.status === 'fulfilled' && profileRes.value) {
        setProfile(profileRes.value);
        updateUser?.(profileRes.value);
      }

      // 2. Care Plan
      if (planRes.status === 'fulfilled' && planRes.value) {
        const plans = Array.isArray(planRes.value) ? planRes.value : planRes.value?.items || [planRes.value];
        if (plans.length) setCarePlan(plans[0]);
      } else if (dashRes.status === 'fulfilled' && dashRes.value?.carePlan) {
        setCarePlan(dashRes.value.carePlan);
      } else {
        setCarePlan({ title: 'Liver Treatment Evaluation', currentStep: 2 });
      }

      // 3. Upcoming Appointments
      let loadedAppts = [];
      if (apptsRes.status === 'fulfilled' && apptsRes.value) {
        const raw = Array.isArray(apptsRes.value) ? apptsRes.value : apptsRes.value?.items || [];
        loadedAppts = raw;
      } else if (dashRes.status === 'fulfilled' && dashRes.value?.upcomingAppointments) {
        loadedAppts = dashRes.value.upcomingAppointments;
      }

      setUpcoming(loadedAppts.map((a) => ({
        id: a.id || a.appointment_id,
        doctorName: a.doctor_name || a.doctorName || a.doctor?.full_name || 'Dr. Kavita Sharma',
        specialty: a.specialty || a.doctor?.specialty || 'Hepatologist',
        dateTime: a.appointment_date || a.dateTime || new Date().toISOString(),
        type: a.type || 'video',
        status: a.status || 'Confirmed',
      })));

      // 4. Recent Reports
      let loadedReports = [];
      if (reportsRes.status === 'fulfilled' && reportsRes.value) {
        const raw = Array.isArray(reportsRes.value) ? reportsRes.value : reportsRes.value?.items || [];
        loadedReports = raw;
      } else if (dashRes.status === 'fulfilled' && dashRes.value?.recentReports) {
        loadedReports = dashRes.value.recentReports;
      }

      setRecentReports(loadedReports.map((r) => ({
        id: r.id || r.report_id,
        name: r.report_name || r.reportName || r.name || 'Medical Document',
        date: r.report_date || r.reportDate || r.date || new Date().toISOString(),
        category: r.category || 'other',
      })));

      // 5. Coordinator
      if (dashRes.status === 'fulfilled' && dashRes.value?.coordinator) {
        setCoordinator(dashRes.value.coordinator);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    loadDashboardData();
  }, []);

  const rawDisplayName =
    profile?.full_name ||
    profile?.fullName ||
    profile?.name ||
    user?.fullName ||
    user?.full_name ||
    user?.name ||
    'John Smith';

  const displayName = capitalizeName(rawDisplayName);

  return (
    <div className="dash">
      <div className="dash__greet">
        <p className="muted">Welcome back,</p>
        <h1>{displayName}</h1>
        <p className="muted text-sm">Your health journey, our priority.</p>
      </div>

      {error ? <ErrorState error={error} onRetry={loadDashboardData} /> : (
        <div className="dash__grid">
          <div className="dash__main">
            {loading ? <Skeleton h={190} r={18} /> : <CarePlan plan={carePlan} />}

            <div className="actions">
              {ACTIONS.map((a) => (
                <Link key={a.to + a.title} to={a.to} className="action card">
                  <IconBubble>{a.icon}</IconBubble>
                  <span className="grow">
                    <strong>{a.title}</strong>
                    <span className="action__text">{a.text}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="dash__side">
            <Card className="panel">
              <div className="row-between panel__head">
                <h3>Upcoming</h3>
                <Link to="/appointments" className="text-sm fw-600">See all</Link>
              </div>
              {loading ? <Skeleton h={56} /> : upcoming.length ? (
                <ul className="mini-list">
                  {upcoming.map((a) => (
                    <li key={a.id}>
                      <IconBubble size={38}>{TYPE_ICON[a.type] || <FiCalendar />}</IconBubble>
                      <div className="grow">
                        <strong>{a.doctorName}</strong>
                        <span className="muted text-xs">{formatDateTime(a.dateTime)} · {a.specialty}</span>
                      </div>
                      <Tag tone="green">{a.status}</Tag>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted text-sm">No upcoming appointments. <Link to="/consultations/new">Book one</Link></p>
              )}
            </Card>

            <Card className="panel">
              <div className="row-between panel__head">
                <h3>Recent reports</h3>
                <Link to="/reports" className="text-sm fw-600">View all</Link>
              </div>
              {loading ? <Skeleton h={56} /> : recentReports.length ? (
                <ul className="mini-list">
                  {recentReports.map((r) => (
                    <li key={r.id}>
                      <span className="file-row__icon file-row__icon--pdf"><FiFileText /></span>
                      <div className="grow">
                        <strong>{r.name}</strong>
                        <span className="muted text-xs">{formatDate(r.date)}</span>
                      </div>
                      <Tag tone={REPORT_CATEGORIES[r.category]?.tone || 'blue'}>{REPORT_CATEGORIES[r.category]?.label || 'Medical'}</Tag>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted text-sm">No reports uploaded yet. <Link to="/reports/upload">Upload reports</Link></p>
              )}
            </Card>

            <Card className="help">
              <Avatar name={coordinator?.name || 'Anita Sharma'} size={56} online={coordinator?.online} />
              <div className="grow">
                <strong>Need Help?</strong>
                <p className="muted text-sm">Your care coordinator, {firstName(coordinator?.name || 'Anita')}, is here to assist you.</p>
                <Button as="link" to="/care" variant="outline" size="sm" icon={<FiMessageCircle />} style={{ marginTop: 10 }}>Chat Now</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
