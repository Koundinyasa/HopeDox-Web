import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiCalendar, FiClock, FiVideo, FiMapPin, FiGlobe, FiInfo } from 'react-icons/fi';
import { doctorAvailabilityService, CONFIRMED_CONSULTATION_TYPE } from '../services/doctorAvailabilityService';
import { doctorCalendarService, CALENDAR_PROVIDERS } from '../services/doctorCalendarService';
import { doctorProfileService } from '../services/doctorProfileService';

const WEEKDAYS = [
  { dayOfWeek: 1, label: 'Mon' },
  { dayOfWeek: 2, label: 'Tue' },
  { dayOfWeek: 3, label: 'Wed' },
  { dayOfWeek: 4, label: 'Thu' },
  { dayOfWeek: 5, label: 'Fri' },
  { dayOfWeek: 6, label: 'Sat' },
  { dayOfWeek: 7, label: 'Sun' },
];

const START_TIME_OPTIONS = ['08:00', '09:00', '10:00', '11:00', '12:00'];
const END_TIME_OPTIONS = ['14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

function formatTime24To12(time24 = '09:00') {
  const [hStr, mStr] = String(time24).split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr || '0', 10);
  if (Number.isNaN(h)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function generateSlots(startTime, endTime, slotDurationMinutes = 30) {
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(eh)) return [];
  const startMins = sh * 60 + (sm || 0);
  const endMins = eh * 60 + (em || 0);
  if (endMins <= startMins) return [];

  const slots = [];
  for (let t = startMins; t + slotDurationMinutes <= endMins; t += slotDurationMinutes) {
    const h = Math.floor(t / 60);
    const m = t % 60;
    slots.push(formatTime24To12(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`));
  }
  return slots;
}

function formatCalendarStatusLabel(status) {
  switch (status) {
    case 'CONNECTED':
      return 'Status: Connected (OAuth sync pending)';
    case 'EXPIRED':
      return 'Status: Expired';
    case 'ERROR':
      return 'Status: Error';
    case 'DISCONNECTED':
      return 'Status: Disconnected';
    case 'NOT_CONNECTED':
    default:
      return 'Not connected';
  }
}

export default function DoctorSettings() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [calendarUpdating, setCalendarUpdating] = useState('');
  const [error, setError] = useState(null);

  const [selectedDays, setSelectedDays] = useState([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [slotDurationMinutes] = useState(30);

  const [calendarStatuses, setCalendarStatuses] = useState({
    GOOGLE: 'NOT_CONNECTED',
    MICROSOFT: 'NOT_CONNECTED',
    APPLE: 'NOT_CONNECTED',
  });

  const loadSettingsData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [availRes, calRes] = await Promise.allSettled([
        doctorAvailabilityService.getAvailability(),
        doctorCalendarService.getCalendarIntegrations(),
      ]);

      if (availRes.status === 'fulfilled' && Array.isArray(availRes.value) && availRes.value.length > 0) {
        const activeRows = availRes.value.filter((r) => r.is_active !== false);
        const rows = activeRows.length > 0 ? activeRows : availRes.value;
        const days = [...new Set(rows.map((r) => Number(r.day_of_week)).filter((d) => !Number.isNaN(d)))];
        if (days.length > 0) setSelectedDays(days);
        if (rows[0]?.start_time) setStartTime(rows[0].start_time.slice(0, 5));
        if (rows[0]?.end_time) setEndTime(rows[0].end_time.slice(0, 5));
      }

      if (calRes.status === 'fulfilled' && Array.isArray(calRes.value)) {
        const nextStatuses = {
          GOOGLE: 'NOT_CONNECTED',
          MICROSOFT: 'NOT_CONNECTED',
          APPLE: 'NOT_CONNECTED',
        };
        calRes.value.forEach((item) => {
          const code = String(item.providerCode || item.provider_code || '').toUpperCase();
          const st = String(item.connectionStatus || item.connection_status || 'NOT_CONNECTED').toUpperCase();
          if (code && code in nextStatuses) {
            nextStatuses[code] = st;
          }
        });
        setCalendarStatuses(nextStatuses);
      }

      if (availRes.status === 'rejected' && calRes.status === 'rejected') {
        setError(availRes.reason?.message || 'Unable to load availability settings.');
      }
    } catch (err) {
      setError(err.message || 'Unable to load availability settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  const timeSlots = useMemo(
    () => generateSlots(startTime, endTime, slotDurationMinutes),
    [startTime, endTime, slotDurationMinutes]
  );

  const toggleDay = (dayOfWeek) => {
    setSelectedDays((prev) =>
      prev.includes(dayOfWeek)
        ? prev.filter((d) => d !== dayOfWeek)
        : [...prev, dayOfWeek].sort((a, b) => a - b)
    );
  };

  const handleCalendarStatusChange = async (providerCode) => {
    const current = calendarStatuses[providerCode] || 'NOT_CONNECTED';
    // Toggle between NOT_CONNECTED / DISCONNECTED and CONNECTED (status record only)
    const nextStatus = current === 'CONNECTED' ? 'DISCONNECTED' : 'NOT_CONNECTED';
    setCalendarUpdating(providerCode);
    try {
      await doctorCalendarService.updateCalendarStatus({
        providerCode,
        connectionStatus: nextStatus,
      });
      setCalendarStatuses((prev) => ({ ...prev, [providerCode]: nextStatus }));
      toast.success(`Updated ${providerCode} calendar status to ${nextStatus}.`);
    } catch (err) {
      toast.error(err.message || `Failed to update ${providerCode} calendar status.`);
    } finally {
      setCalendarUpdating('');
    }
  };

  const buildAvailabilityPayload = () => {
    const today = new Date();
    const effectiveFrom = today.toISOString().slice(0, 10);
    const nextYear = new Date(today);
    nextYear.setMonth(nextYear.getMonth() + 2);
    const effectiveTo = nextYear.toISOString().slice(0, 10);

    return selectedDays.map((dayOfWeek) => ({
      dayOfWeek,
      startTime,
      endTime,
      slotDurationMinutes,
      consultationTypeId: CONFIRMED_CONSULTATION_TYPE.id,
      effectiveFrom,
      effectiveTo,
    }));
  };

  const handleFinishSetup = async () => {
    if (selectedDays.length === 0) {
      toast.error('Please select at least one working weekday.');
      return;
    }
    if (timeSlots.length === 0) {
      toast.error('End time must be after start time.');
      return;
    }

    setSaving(true);
    try {
      await doctorAvailabilityService.saveAvailability(buildAvailabilityPayload());
      // Complete onboarding (no request body per documented endpoint)
      await doctorProfileService.completeOnboarding().catch(() => null);
      toast.success('Availability saved successfully!');
      navigate('/doctor/dashboard');
    } catch (err) {
      toast.error(err.message || 'Failed to save availability.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="doctor-main">
      <div className="doctor-page-container">
        {/* Stepper & Need help */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
          <div className="doctor-stepper" style={{ marginBottom: 0 }}>
            <div
              className="doctor-stepper__step"
              onClick={() => navigate('/doctor/profile')}
              style={{ cursor: 'pointer' }}
            >
              <span className="doctor-stepper__num" style={{ background: '#e8f3ec', color: '#144e3f' }}>✓</span>
              <span>Profile</span>
            </div>
            <div className="doctor-stepper__line" style={{ backgroundColor: '#144e3f', width: 48 }} />
            <div className="doctor-stepper__step is-active">
              <span className="doctor-stepper__num">2</span>
              <span>Calendar</span>
            </div>
          </div>

          <a
            href="mailto:support@hopedox.com"
            style={{ fontSize: 13.5, fontWeight: 600, color: '#144e3f', textDecoration: 'none' }}
          >
            Need help?
          </a>
        </div>

        <div style={{ marginBottom: 24 }}>
          <h1 className="doctor-welcome__heading" style={{ fontSize: '1.85rem', marginBottom: 6 }}>
            Set your availability
          </h1>
          <p className="doctor-welcome__date">
            Patients can book 30-minute appointments only inside the hours you choose here.
          </p>
        </div>

        {error && (
          <div className="doctor-error-box" style={{ marginBottom: 18 }}>
            <span>{error}</span>
            <button type="button" className="doctor-pagination__btn" onClick={loadSettingsData}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="doctor-card">
            <div className="doctor-empty-state">Loading availability settings…</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Card 1: Calendar integration */}
            <section className="doctor-card">
              <h2 className="doctor-form-section__title" style={{ borderBottom: 0, marginBottom: 4 }}>
                Calendar integration
              </h2>
              <p style={{ fontSize: 13, color: '#718096', marginBottom: 16 }}>
                Sync your calendar so HopeDox never books you over an existing commitment.
              </p>

              {CALENDAR_PROVIDERS.map((provider) => {
                const status = calendarStatuses[provider.code] || 'NOT_CONNECTED';
                const isUpdating = calendarUpdating === provider.code;

                return (
                  <div key={provider.code} className="calendar-integration-item">
                    <div className="calendar-integration-left">
                      <div className="calendar-integration-icon">
                        <FiCalendar />
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#1a202c' }}>{provider.name}</div>
                        <div style={{ fontSize: 12.5, color: '#718096' }}>
                          {formatCalendarStatusLabel(status)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--sm btn--outline"
                      disabled={isUpdating}
                      onClick={() => handleCalendarStatusChange(provider.code)}
                    >
                      {isUpdating ? 'Updating…' : status === 'CONNECTED' ? 'Disconnect' : 'Set Not Connected'}
                    </button>
                  </div>
                );
              })}

              <p style={{ fontSize: 12, color: '#6b7a70', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FiInfo /> Live OAuth authentication and external calendar event synchronization are not yet enabled.
              </p>
            </section>

            {/* Card 2: Weekly hours */}
            <section className="doctor-card">
              <h2 className="doctor-form-section__title" style={{ borderBottom: 0, marginBottom: 4 }}>
                Weekly hours
              </h2>
              <p style={{ fontSize: 13, color: '#718096' }}>
                Choose the days you consult and your working hours.
              </p>

              <div style={{ marginTop: 14 }}>
                <label className="field__label">Week days</label>
                <div className="days-selector">
                  {WEEKDAYS.map((day) => {
                    const isActive = selectedDays.includes(day.dayOfWeek);
                    return (
                      <button
                        key={day.dayOfWeek}
                        type="button"
                        className={`day-pill ${isActive ? 'is-active' : ''}`}
                        onClick={() => toggleDay(day.dayOfWeek)}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginTop: 16 }}>
                <div>
                  <label className="field__label" htmlFor="time-from">Timings — from</label>
                  <select
                    id="time-from"
                    className="select field__control"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    style={{ width: '100%' }}
                  >
                    {START_TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>{formatTime24To12(t)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field__label" htmlFor="time-to">Timings — to</label>
                  <select
                    id="time-to"
                    className="select field__control"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    style={{ width: '100%' }}
                  >
                    {END_TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>{formatTime24To12(t)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="field__label">Slot length</span>
                  <div style={{ height: 42, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', borderRadius: 10, background: '#f5f7f5', border: '1px solid #e2e8e3', fontSize: 13.5, fontWeight: 500, color: '#3c4a41' }}>
                    <FiClock /> 30 mins per slot
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span className="field__label">Bookable slots per day</span>
                  <span style={{ fontSize: 12.5, color: '#718096' }}>
                    {timeSlots.length} slots/day · {selectedDays.length} days · {timeSlots.length * selectedDays.length} slots/week
                  </span>
                </div>

                <div className="time-slots-grid">
                  {timeSlots.map((slot) => (
                    <div key={slot} className="time-slot-badge">
                      {slot}
                    </div>
                  ))}
                  {timeSlots.length === 0 && (
                    <span style={{ fontSize: 12.5, color: '#9b2c2c', gridColumn: '1 / -1' }}>
                      Select an end time later than the start time to generate 30-minute slots.
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Card 3: Consultation type */}
            <section className="doctor-card">
              <h2 className="doctor-form-section__title" style={{ borderBottom: 0, marginBottom: 4 }}>
                Consultation type
              </h2>
              <p style={{ fontSize: 13, color: '#718096', marginBottom: 14 }}>
                How patients can meet you.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                {[
                  { key: 'VIDEO', icon: <FiVideo />, title: 'Video', desc: 'Patients join a secure video call from the HopeDox app.', supported: true },
                  { key: 'IN_PERSON', icon: <FiMapPin />, title: 'In-person', desc: 'Patients visit you at your primary affiliation.', supported: false },
                  { key: 'BOTH', icon: <FiGlobe />, title: 'Both', desc: 'Patients choose video or in-person when booking.', supported: false },
                ].map((opt) => {
                  const isSelected = opt.key === 'VIDEO';
                  return (
                    <div
                      key={opt.key}
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        border: `1.5px solid ${isSelected ? '#144e3f' : '#e2e8e3'}`,
                        background: isSelected ? '#f7fbf8' : '#fafafa',
                        opacity: opt.supported ? 1 : 0.65,
                        cursor: opt.supported ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 18, color: isSelected ? '#144e3f' : '#718096' }}>{opt.icon}</span>
                        {opt.supported ? (
                          <span style={{ width: 18, height: 18, borderRadius: '50%', border: '2px solid #144e3f', display: 'grid', placeItems: 'center' }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#144e3f' }} />
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, fontWeight: 600, color: '#718096', background: '#eef1ef', padding: '2px 8px', borderRadius: 999 }}>
                            Coming soon
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#1a202c', marginBottom: 4 }}>{opt.title}</div>
                      <div style={{ fontSize: 12.5, color: '#718096', lineHeight: 1.4 }}>{opt.desc}</div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bottom Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
              <button
                type="button"
                className="btn btn--secondary"
                disabled={saving}
                onClick={() => navigate('/doctor/profile')}
              >
                &larr; Back
              </button>

              <button
                type="button"
                className="btn btn--primary"
                disabled={saving}
                onClick={handleFinishSetup}
              >
                {saving ? 'Saving…' : 'Finish setup →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
