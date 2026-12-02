import { Link } from 'react-router-dom';

export default function UpcomingAppointments({
  appointments = [],
  loading = false,
  error = null,
  onRetry,
  onSelectAppointment,
}) {
  const displayAppointments = appointments.slice(0, 2);

  return (
    <section className="doctor-card" aria-labelledby="upcoming-appointments-heading">
      <div className="doctor-card__header">
        <h2 id="upcoming-appointments-heading" className="doctor-card__title">
          Upcoming appointments
        </h2>
        <Link to="/doctor/appointments" className="doctor-card__action">
          View all
        </Link>
      </div>

      {loading ? (
        <div className="doctor-empty-state">Loading upcoming appointments…</div>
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
        <div className="doctor-appointments-list">
          {displayAppointments.map((appt) => {
            const isToday = appt.isToday || appt.status?.toLowerCase() === 'today';

            return (
              <div
                key={appt.id}
                className="doctor-appointment-card"
                onClick={() => onSelectAppointment?.(appt)}
                style={{ cursor: onSelectAppointment ? 'pointer' : 'default' }}
              >
                <div
                  className={`doctor-date-badge ${
                    isToday ? 'doctor-date-badge--today' : 'doctor-date-badge--default'
                  }`}
                  aria-label={`${appt.month} ${appt.dayNum}, ${appt.dayName}`}
                >
                  <span className="doctor-date-badge__month">{appt.month}</span>
                  <span className="doctor-date-badge__day">{appt.dayNum}</span>
                  <span className="doctor-date-badge__weekday">{appt.dayName}</span>
                </div>

                <div className="doctor-appointment-details">
                  <div className="doctor-appointment-time-row">
                    <span className="doctor-appointment-time">{appt.time}</span>
                    {isToday && <span className="doctor-tag--today">Today</span>}
                  </div>
                  <div className="doctor-appointment-patient">
                    Patient: <span className="doctor-appointment-patient-name">{appt.patientName}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {displayAppointments.length === 0 && (
            <p className="doctor-empty-state">No upcoming appointments scheduled.</p>
          )}
        </div>
      )}
    </section>
  );
}
